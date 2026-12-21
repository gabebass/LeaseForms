import assert from "node:assert/strict";
import test from "node:test";
import {expenseChanges,expenseEvidence,fields,fromHint,names,preset} from "../standard/expenses.mjs";

test("all seven expense structures require verified attachment text",()=>{
  for(const [kind,quote] of Object.entries(names)){
    const hint={kind,quote,page:1};
    assert.deepEqual(expenseEvidence([hint],[quote]),[hint]);
    assert.deepEqual(expenseEvidence([hint],["unrelated"]),[]);
    assert.deepEqual(expenseEvidence([{...hint,page:0}],[quote]),[]);
  }
  assert.deepEqual(expenseEvidence([{kind:"gross",quote:"Gross",page:1}],["Modified Gross"]),[]);
  assert.deepEqual(expenseEvidence([{kind:"single",quote:"N",page:1}],["NNN"]),[]);
  assert.deepEqual(expenseEvidence([{kind:"gross",quote:"gross",page:1}],["gross sales"]),[]);
  assert.deepEqual(expenseEvidence([{kind:"nnn",quote:"NNN",page:1}],["not NNN"]),[]);
  assert.deepEqual(expenseEvidence([{kind:"gross",quote:"gross sales",page:1}],["gross sales"]),[]);
  assert.deepEqual(expenseEvidence([{kind:"nnn",quote:"NNN",page:2}],["","NNN"]),[{kind:"nnn",quote:"NNN",page:2}]);
});
test("fixed stops are private drafting requirements and never ordinary pass-throughs",()=>{
  assert.throws(()=>expenseChanges(preset("stop")));
  const plan=fromHint({kind:"stop",quote:"Annual expense stop of $8.50 per square foot"});
  assert.equal(plan.amount,"8.50");
  assert.equal(plan.unit,"USD / sq ft / year");
  assert.equal(fromHint({kind:"stop",quote:"Expense stop $100 per month"}).amount,"");
  const result=expenseChanges(plan);
  assert.deepEqual(result.values,{});
  assert.match(result.manual[0],/8.50/);
  assert.throws(()=>expenseChanges({...plan,amount:"-2"}));
});
test("modified gross allows individual decisions and mixed base years",()=>{
  assert.throws(()=>expenseChanges(preset("modified")));
  const mixed=expenseChanges({...preset("modified"),tax:"tenant",insurance:"base",insuranceYear:"2027"});
  assert.equal(mixed.values[fields.insuranceYear],"2027");
  assert.equal(mixed.values[fields.tax],"All Paid by Tenant");
  assert.equal(mixed.values[fields.cam],undefined);
  assert.equal(fromHint({kind:"base",quote:"2026 base year"}).taxYear,"2026");
  assert.equal(fromHint({kind:"base",quote:"2026 tax base year"}).insuranceYear,"");
  assert.throws(()=>expenseChanges({...preset("gross"),tax:"invalid"}));
});

const area="Suite 210 contains 5,000 rentable square feet.";
const stop="The annual expense stop is $8.50 per rentable square foot for real estate taxes and property insurance only.";
const base="The CAM base year is 2026.";
function extract(terms,quote=stop,kind="stop"){
  const pages=[quote,area,base,...terms.map(t=>t.quote)];
  const input={kind,quote,page:1,terms:terms.map((t,i)=>({page:i+4,...t}))};
  const verified=expenseEvidence([input],pages);
  assert.deepEqual(expenseEvidence(verified,pages),verified);
  return fromHint(verified[0]);
}
test("page-verified terms combine a category-specific stop and separate CAM base",()=>{
  const p=extract([{field:"area",quote:area,page:2},{field:"camYear",quote:base,page:3},
    ...["taxStop","insuranceStop","amount","camStop"].map(field=>({field,quote:stop,page:1}))]);
  assert.deepEqual([p.tax,p.insurance,p.cam,p.camYear,p.taxYear,p.insuranceYear,p.amount,p.unit,p.area,p.share],
    ["stop","stop","base","2026","","","8.50","USD / sq ft / year","5000","yes"]);
});
test("annual stop for CAM only and stand-alone CAM base never presume other categories",()=>{
  const quote="CAM expense stop of $40,000 annually";
  const p=extract(["amount","camStop"].map(field=>({field,quote})),quote);
  assert.deepEqual([p.tax,p.insurance,p.cam,p.amount,p.unit],["keep","keep","stop","40000","USD / year"]);
  const b=extract([{field:"camYear",quote:base}],base,"base");
  assert.deepEqual([b.tax,b.insurance,b.camYear,b.cam],["keep","keep","2026","base"]);
});
test("inconsistent figures and unverifiable evidence must be reviewed",()=>{
  for(const terms of [
    [{field:"area",quote:"Building area: 120,000 RSF"}],
    [{field:"area",quote:area,page:1}],
    [{field:"amount",quote:"Monthly expense stop $12"}],
    [{field:"amount",quote:stop},{field:"amount",quote:stop.replace("8.50","12")}],
    [{field:"camYear",quote:"Tax base year 2026"}],
    [{field:"camStop",quote:"Annual expense stop excludes CAM"}],
    [{field:"camYear",quote:base},{field:"camStop",quote:"Annual expense stop for CAM"}]
  ]){
    const p=extract(terms);
    assert.deepEqual([p.amount,p.area,p.camYear,p.cam],["","","","keep"]);
  }
});

test("rentable area labels and scope survive source verification",()=>{
  const quote="Premises rentable area: 6,125 SF";
  assert.equal(extract([{field:"area",quote}]).area,"6125");
  assert.equal(extract([{field:"area",quote:"5,000 square feet"}]).area,"");
  const hint={kind:"stop",quote:stop,page:1,terms:[{field:"area",quote:"50000 RSF",page:2}]};
  assert.equal(fromHint(expenseEvidence([hint],[stop,"Building area: 50000 RSF"])[0]).area,"");
});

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

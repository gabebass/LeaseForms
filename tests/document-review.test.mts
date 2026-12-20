import test from "node:test";
import assert from "node:assert/strict";
import {analyze,variations,checkReference} from "../standard/document-review.ts";
import {compileSource} from "../standard/hotdocs.mjs";

const rent="Base Rent. Tenant pays [Amount] each month on the first business day of the month.";
const standard="The landlord is responsible for all structural repairs to the exterior roof.";
const version={id:"rent@1",number:"1",status:"approved",variation:{
  fields:{Amount:{type:"text",options:[]},Method:{type:"multipleChoice",options:["Monthly","Annual"]}},
  defaults:{},visibility:{version:1,elections:["Method"],when:{Method:[{}],Amount:[{}]}},
  program:compileSource('«IF Method = "Monthly"»'+rent.replace("[Amount]","«Amount»")+'«ELSE»Annual rent is due at the beginning of every year.«END IF»')
}};
const refs=[{title:"Rent",slug:"rent",versions:[version]},{title:"Roof",slug:"roof",versions:[{id:"roof@3",number:"3",status:"approved",text:standard}]}];
function inspect(...text:string[]){
  return analyze({body:text.map((text,i)=>({location:"¶"+i,text})),name:"draft.docx",other:[],warnings:[]},refs as any,
    {versions:{rent:"rent@1",roof:"roof@3"},expected:["roof@3"]});
}
test("options, terms and deviations coexist without counting a filled field as an edit",()=>{
  const text=rent.replace("[Amount]","$4,200");
  const result=inspect(text,standard,"An additional negotiated restriction is included here.");
  assert.equal(result.findings.length,3);
  const [one,two,three]=result.findings;
  assert.equal(one.change,false);
  assert.equal(one.elections[0].value,"Monthly");
  assert.equal(one.terms[0].value,"$4,200");
  assert.equal(two.change,false);
  assert.equal(three.uncertain,true);
  const changed=inspect(text+" Plus an extra charge.").findings[0];
  assert.equal(changed.change,true);
  assert.equal(changed.terms[0].value,"$4,200");
  assert.equal(changed.elections[0].value,"Monthly");
});
test("split clauses, repeats and omissions stay visible",()=>{
  const r=inspect("The landlord is responsible for all","structural repairs to the exterior roof.",standard);
  assert.equal(r.findings[0].standard,standard);
  assert.equal(r.findings[0].location,"¶0 – ¶1");
  assert.equal(r.findings[1].uncertain,true);
  const empty=inspect("Tenant: Example LLC");
  assert.equal(empty.findings.length,2);
  assert.equal(empty.findings[0].terms[0].value,"Example LLC");
  assert.equal(empty.findings[1].location,"Not located");
});
test("ambiguous elections and inserted duties cannot silently become deal terms",()=>{
  const same=variations({...version,variation:{...version.variation,program:compileSource("Uniform wording regardless of election.")}} as any);
  assert.equal(same[0].choices.length,0);
  assert.ok(same[0].ambiguous);
  const changed=inspect(rent.replace("[Amount]","$300 and shall pay for repairs")).findings[0];
  assert.equal(changed.terms.length,0);
  assert.ok(changed.change||changed.uncertain);
});

test("reference scope, movement and absence do not replace the standard",()=>{
  const payment=rent.replace("[Amount]","$4,200");
  const initial=inspect(standard,payment);
  const reordered=inspect(payment,standard);
  checkReference(reordered,initial);
  assert.ok(reordered.findings.some(f=>f.notes.some(n=>n.includes("moved"))));
  const short=inspect(standard);
  checkReference(short,initial);
  assert.ok(short.findings.some(f=>f.id==="rent@1"&&!f.text&&f.change));
});
test("table pairs require an adjacent cell in the same row",()=>{
  const rows=[{location:"p1",row:1,cell:1,text:"Security deposit"},{location:"p2",row:1,cell:2,text:"$8500"}];
  const analyzeRows=()=>analyze({name:"sample",body:rows,other:[],warnings:[]},[],{expected:[],versions:{}});
  assert.equal(analyzeRows().findings[1].terms[0].value,"$8500");
  rows[1].row=2;
  assert.equal(analyzeRows().findings[1].terms.length,0);
});
test("a draft-only version cannot become the report baseline",()=>{
  const list=[{title:"One",slug:"one",versions:[{id:"one@1",status:"draft",text:standard}]}];
  const report=analyze({name:"draft",body:[{location:"p1",text:standard}],other:[],warnings:[]},list as any,{expected:[],versions:{one:"one@1"}});
  assert.equal(report.references.length,0);
  assert.ok(report.findings[0].uncertain);
});

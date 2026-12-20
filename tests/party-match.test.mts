import test from "node:test";
import assert from "node:assert/strict";
import {capture,applyProfile,suggestions,verifiedProperty} from "../standard/profiles.ts";
const name="Juniper One, L.L.C.";
const party={id:"1",field:"Lessor Name",value:name,status:"pending",quote:"Landlord: "+name,page:1,record:"temporary"};
const source={name:"offer.txt",pages:["Landlord: "+name+" at Market Square, 10 Main Street, a retail shopping center."]};
const property=[{kind:"type",text:"retail",page:1},{kind:"name",text:"Market Square",page:1},{kind:"address",text:"10 Main Street",page:1}];
const ledger={turns:[{id:"a",source,property,proposals:[party]}],events:[],decisions:{}};
function row(...keys:string[]){
  return {id:"profile",revision:"v1",profile:{...capture("Lessor"),name:"JUNIPER ONE LLC",books:keys.map(property=>({property,name:property+" terms",values:{},notes:""}))}};
}
test("source-backed property beats type and respects legal roles and suffixes",()=>{
  const p=row("Retail","Market Square","North Square");
  const other=structuredClone(p);other.profile.role="Lessee";
  const wrong=structuredClone(p);wrong.profile.name="Juniper One LP";
  const found=suggestions([wrong,other,p],{},ledger);
  assert.equal(found.length,1);
  assert.deepEqual(found[0].options.map(x=>x.index),[1]);
  assert.equal(found[0].proposal,"1");
  assert.equal(suggestions([row("10 Main St.")],{},ledger)[0].options[0].index,0);
  assert.equal(suggestions([row("Retail","Retail center")],{},ledger)[0].options.length,2);
  assert.equal(suggestions([row("Other Center")],{},ledger)[0].options.length,0);
});
test("no unsupported quotes, rejected parties, stale documents or wrong confirmed address",()=>{
  assert.deepEqual(verifiedProperty([{kind:"type",page:1,text:"office"},{kind:"name",page:2,text:"Market Square"}],source.pages),[]);
  const p=row("10 Main St");
  assert.equal(suggestions([p],{"Property Address":"22 Maple"},ledger)[0].options.length,0);
  const copy=structuredClone(ledger);
  copy.turns[0].proposals[0].status="rejected";
  assert.deepEqual(suggestions([p],{},copy),[]);
  copy.turns.push({id:"new",source,proposals:[],property:[]});
  assert.deepEqual(suggestions([p],{},copy),[]);
  assert.equal(suggestions([p],{Lessors:[{"Lessor Name":name}]},copy)[0].options.length,0);
});
test("confirming resolves the pending proposal and reuses existing party identity",()=>{
  const spec={clauses:[],equipment:[],groups:[{id:"people",parent:null,repeat:"Lessors",fields:[
    {id:"Lessors",type:"dialog",inclusion:"always"},{id:"Lessor Name",type:"text",inclusion:"always"}]}]};
  const saved=row("Market Square");
  const result=applyProfile(spec,{Lessors:[{"Lessor Name":name,_recordId:"abc"}]},ledger,saved,{party:true,book:0,fields:[],proposal:"1"},"account:tester");
  assert.equal(result.answers.Lessors.length,1);
  assert.equal(result.intake.turns[0].proposals[0].record,"abc");
  assert.equal(result.intake.events[0].actor,"account:tester");
  assert.equal(party.status,"pending");
  assert.deepEqual(suggestions([saved],result.answers,result.intake),[]);
});

import test from "node:test";
import assert from "node:assert/strict";
import {available,checkInput,decide,proposals,topic,candidates} from "../standard/intake.ts";
const field=(id,type="text",inclusion="always")=>({id,type,inclusion,options:[]});
const spec={clauses:[],equipment:[
  {id:"leaseforms.maintenance.feature-allocation@3",key:"feature-allocation",title:"Duties",text:"{feature}. {replacement}"},
  {id:"leaseforms.maintenance.direct-capital-recovery@3",key:"direct-capital-recovery",title:"Direct",text:"{feature} reimbursement."}],
  groups:[{id:"main",parent:null,fields:[field("Property Address"),field("Private","text","never")]},
    {id:"parties",parent:null,repeat:"Lessors",fields:[field("Lessors","dialog"),field("Lessor Name")]}]};
const empty=()=>({turns:[],events:[],decisions:{}});
const fact=(field,value,quote,page=0)=>({field,value,quote,page});
function accept(ledger,p,answers={},value){
  return decide(spec,answers,ledger,{id:p.id,action:"accepted",value},"test");
}

test("document and message flows agree, with independent replacement and recovery choices",()=>{
  const run=upload=>{
    const ledger=empty();
    const first="Tenant maintains HVAC.";
    const source=upload?{name:"LOI.pdf",pages:["Cover",first]}:undefined;
    const t=proposals(spec,{}, {message:upload?"":first,source},{plan:[{target:"HVAC replacement",question:"Who replaces the equipment?"}],facts:[
      fact("HVAC maintenance","Tenant",first,upload?2:0)]});
    ledger.turns.push(t);
    assert.deepEqual(ledger.decisions,{});
    accept(ledger,t.proposals[0]);
    assert.equal(topic(spec,{},ledger).field,"HVAC replacement");
    const msg="Landlord replaces it. Tenant reimburses over useful life.";
    const reply=proposals(spec,{}, {message:msg},{facts:[
      fact("HVAC replacement","Landlord","Landlord replaces it."),
      fact("HVAC reimbursement","Over useful life","Tenant reimburses over useful life.")]});
    ledger.turns.push(reply);
    accept(ledger,reply.proposals[0]);
    assert.equal(ledger.decisions["HVAC reimbursement"],undefined);
    accept(ledger,reply.proposals[1]);
    assert.equal(ledger.events.length,3);
    assert.equal(ledger.events[1].versions.length,2);
    return ledger.decisions;
  };
  assert.deepEqual(run(true),run(false));
  assert.deepEqual(candidates({...spec,equipment:[]},{},"HVAC maintenance"),[]);
});

test("evidence, disclosure, enum and field constraints",()=>{
  const input={consent:true,message:"Tenant maintains HVAC."};
  assert.ok(checkInput(input));
  assert.ok(!checkInput({...input,consent:false}));
  assert.ok(!checkInput({...input,source:{name:"a",pages:["t".repeat(60001)]}}));
  const t=proposals(spec,{},input,{facts:[
    fact("Private","x","Tenant"),fact("Invalid","x","HVAC"),
    fact("HVAC maintenance","Tenant","Invented"),fact("HVAC repair","Unknown","Tenant"),
    fact("HVAC maintenance","Tenant","Tenant",1)]});
  assert.equal(t.skipped,5);
  assert.deepEqual(t.proposals,[]);
});

test("rejection, explicit corrections and stable party occurrences",()=>{
  const ledger=empty(), a={"Property Address":"Old"};
  const turn=proposals(spec,a,{message:"New. Alice and Bob."},{facts:[
    fact("Property Address","New","New."),fact("Lessor Name","Alice","Alice"),fact("Lessor Name","Bob","Bob")]});
  ledger.turns.push(turn);
  const [address,alice,bob]=turn.proposals;
  assert.deepEqual(decide(spec,a,ledger,{id:address.id,action:"rejected"},"test"),a);
  assert.throws(()=>accept(ledger,address,a));
  const b=accept(ledger,alice,a,"Alice LLC");
  const c=accept(ledger,bob,b);
  assert.equal(c.Lessors[0]["Lessor Name"],"Alice LLC");
  assert.equal(c.Lessors[0]._recordId,b.Lessors[0]._recordId);
  assert.notEqual(c.Lessors[0]._recordId,c.Lessors[1]._recordId);
  assert.equal(c["Property Address"],"Old");
});

test("model order wins across topics and is rechecked after every decision",()=>{
  const ledger=empty();
  const model=structuredClone(spec);
  model.groups[0].fields.push(field("Insurance limit"),field("Renewal"));
  const plan=["Private","Unknown","Renewal","Insurance limit"].map(target=>({target,question:"Please address "+target+"?"}));
  ledger.turns.push(proposals(model,{}, {message:"Discuss renewal"},{facts:[],plan}));
  ledger.decisions["HVAC maintenance"]="Tenant";
  assert.equal(topic(model,{},ledger).field,"Renewal");
  assert.equal(topic(model,{Renewal:"Yes"},ledger).field,"Insurance limit");
  assert.equal(topic(model,{Renewal:"Yes","Insurance limit":"1M"},ledger),undefined);
  const options=available(model,{},ledger);
  assert.ok(!options.some(t=>t.field==="HVAC reimbursement"));
  ledger.decisions["HVAC replacement"]="Landlord";
  assert.ok(available(model,{},ledger).some(t=>t.field==="HVAC reimbursement"));
  assert.equal(topic(model,{},ledger).field,"Renewal");
});

test("pending and deferred answers stay out of the plan and moving on creates no facts",()=>{
  const ledger=empty();
  const plan=["Property Address","HVAC repair","HVAC replacement"].map(target=>({target,question:"Choose "+target+"?"}));
  const t=proposals(spec,{}, {message:"Here"},{plan,facts:[fact("Property Address","Here","Here")]});
  ledger.turns.push(t);
  assert.equal(topic(spec,{},ledger).field,"HVAC repair");
  decide(spec,{},ledger,{action:"deferred",id:t.proposals[0].id},"test");
  const request={next:true,consent:true,message:""};
  assert.ok(checkInput(request));
  const next=proposals(spec,{},request,{plan,facts:[fact("Property Address","Here","Here")]},ledger);
  assert.deepEqual(next.proposals,[]);
  ledger.turns.push(next);
  assert.equal(topic(spec,{},ledger).field,"HVAC replacement");
  assert.equal(available(spec,{},ledger).some(t=>t.field==="Property Address"),false);
});

test("one scoped question stays with the selected party after reordering",()=>{
  const model=structuredClone(spec);
  model.groups[1].fields.push({...field("Party type","multipleChoice"),options:["Individual","Entity"]});
  const a={_recordId:"a","Lessor Name":"Alex"},b={_recordId:"b","Lessor Name":"Juniper"};
  const answers={Lessors:[a,b]},ledger=empty();
  const selected=available(model,answers,ledger).find(t=>t.field==="Party type"&&t.scope.includes("Juniper"));
  const plan=[{target:selected.key,question:"Is Juniper an entity?"}];
  ledger.turns.push(proposals(model,answers,{message:"Help with parties"},{plan,facts:[]},ledger));
  assert.equal(topic(model,{Lessors:[b,a]},ledger).key,selected.key);
  assert.equal(topic(model,{Lessors:[a]},ledger),undefined);
  const turn=proposals(model,answers,{message:"Entity"},{facts:[fact(selected.key,"Entity","Entity")]},ledger);
  ledger.turns.push(turn);
  const result=decide(model,{Lessors:[b,a]},ledger,{action:"accepted",id:turn.proposals[0].id},"test");
  assert.equal(result.Lessors[0]["Party type"],"Entity");
  assert.equal(result.Lessors[1]["Party type"],undefined);
});

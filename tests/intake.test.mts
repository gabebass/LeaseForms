import test from "node:test";
import assert from "node:assert/strict";
import {checkInput,decide,proposals,topic,candidates} from "../standard/intake.ts";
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
    const t=proposals(spec,{}, {message:upload?"":first,source},{facts:[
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

import test from "node:test";
import assert from "node:assert/strict";
import {sharedSystemsStep,hvacResponsibilityBoundary} from "../standard/shared-systems.ts";

test("HVAC scope follows the service area of each component, independent of its location",()=>{
  const unit={servesLeasedPremises:true,servesOtherPremises:true,servesCommonAreas:false};
  assert.equal(hvacResponsibilityBoundary(unit),"shared");
  assert.equal(hvacResponsibilityBoundary({...unit,servesOtherPremises:false}),"exclusive");
  assert.equal(hvacResponsibilityBoundary({servesCommonAreas:true}),"shared");
  assert.equal(hvacResponsibilityBoundary({...unit,servesLeasedPremises:false,servesOtherPremises:false}),"outside");
  assert.equal(hvacResponsibilityBoundary({servesLeasedPremises:true,servesOtherPremises:false}),"clarify");
  assert.equal(hvacResponsibilityBoundary({}),"clarify");
});

const field=key=>({key,label:key});
const rule={anyOf:["multiplePremises","commonAreas","sharedInfrastructure"].map(field),
  confirm:field("confirmedSystems"),term:"leaseforms.term.shared-building-systems@1"};
const no={multiplePremises:false,commonAreas:false,sharedInfrastructure:false};

test("building count and tenant labels alone never trigger an allocation",()=>{
  const lease={multiTenant:false,buildings:[
    {buildingId:"a",multiTenant:false,spaces:[{extent:"whole-building"}]},
    {buildingId:"b",multiTenant:true,spaces:[{extent:"part-of-building"}]}
  ]};
  assert.equal(sharedSystemsStep(rule,lease),"clarify");
  assert.equal(sharedSystemsStep(rule,{...lease,...no,buildings:lease.buildings.slice(0,1)}),"skip");
  assert.equal(sharedSystemsStep(rule,{...lease,multiplePremises:true}),"inventory");
  assert.equal(sharedSystemsStep(rule,{...no,commonAreas:undefined}),"clarify");
  assert.equal(sharedSystemsStep(rule,{...no,confirmedSystems:true}),"conflict");
});

test("each signal warrants an inventory, only confirmed systems warrant elections",()=>{
  for(const key of Object.keys(no)){
    const property={...no,[key]:true};
    assert.equal(sharedSystemsStep(rule,property),"inventory");
    assert.equal(sharedSystemsStep(rule,{...property,confirmedSystems:false}),"skip");
    assert.equal(sharedSystemsStep(rule,{...property,confirmedSystems:true}),"allocate");
  }
});

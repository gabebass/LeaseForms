import assert from "node:assert/strict";
import test from "node:test";
import {applyProfile,capture,validate} from "../standard/profiles.ts";

const field=(id,type="text")=>({id,type,inclusion:"always",options:[]});
const spec={clauses:[],equipment:[{}],groups:[
  {id:"people",parent:null,repeat:"Lessees",fields:[field("Lessees","dialog"),field("Lessee Name"),field("Lessee City"),field("Lessee Healthcare Provider","trueFalse")]},
  {id:"terms",parent:null,fields:[field("Rent"),field("Include Healthcare Tenant Provisions","trueFalse")]}]};
const ledger={turns:[],events:[],decisions:{"HVAC repair":"Tenant"}};
const profile=capture("Lessee",{"Lessee Name":"Fictional","Lessee City":"Tulsa","Lessee Healthcare Provider":false,_recordId:"private"});
profile.books.push({name:"Office",property:"Building 2",notes:"Ask about renewals",values:{Rent:"500","HVAC repair":"Landlord"}});
const saved={id:"p",revision:"v",profile};

test("tenant facts, signatory scope and playbook choices are independent of the source",()=>{
  const first=applyProfile(spec,{Rent:"900"},ledger,saved,{party:true,book:0,fields:["HVAC repair"]});
  const row=first.answers.Lessees[0];
  assert.equal(row["Lessee Healthcare Provider"],false);
  assert.equal(first.answers["Include Healthcare Tenant Provisions"],undefined);
  assert.equal(first.answers.Rent,"900");
  assert.equal(first.intake.decisions["HVAC repair"],"Landlord");
  assert.equal(ledger.decisions["HVAC repair"],"Tenant");
  assert.equal(first.intake.sources[0].notes,"Ask about renewals");
  assert.notEqual(row._recordId,"private");
  row["Lessee City"]="Norman";
  const next=applyProfile(spec,first.answers,first.intake,saved,{party:true,book:0,fields:["Rent"]});
  assert.equal(next.answers.Lessees.length,1);
  assert.equal(next.answers.Lessees[0]["Lessee City"],"Norman");
  assert.equal(next.answers.Rent,"500");
  assert.equal(first.answers.Rent,"900");
});
test("reject duplicate books, unattached playbooks, foreign fields and ambiguous parties",()=>{
  assert.throws(()=>validate({...profile,books:[...profile.books,...profile.books]}));
  assert.throws(()=>applyProfile(spec,{},ledger,saved,{party:false,book:0,fields:[]}));
  assert.throws(()=>applyProfile(spec,{},ledger,saved,{party:true,book:0,fields:["Lessee Name"]}));
  const party={"Lessee Name":"Fictional"};
  assert.throws(()=>applyProfile(spec,{Lessees:[party,party]},ledger,saved,{party:true,book:0,fields:[]}));
});

test("expense shortcuts in playbooks require separate confirmation and reject conflicting selections",async()=>{
  const {preset,fields}=await import("../standard/expenses.mjs");
  const model=structuredClone(spec);
  model.groups[1].fields.push(field(fields.tax));
  const item=structuredClone(saved);
  const book=item.profile.books[0];
  book.expense={...preset("modified"),tax:"tenant"};
  book.values[fields.tax]="All Paid by Landlord";
  const choice={party:true,book:0,fields:[]};
  assert.equal(applyProfile(model,{},ledger,item,choice).answers[fields.tax],undefined);
  const applied=applyProfile(model,{},ledger,item,{...choice,expense:true});
  assert.equal(applied.answers[fields.tax],"All Paid by Tenant");
  assert.equal(applied.intake.expenseHistory[0].plan.kind,"modified");
  assert.throws(()=>applyProfile(model,{},ledger,item,{...choice,expense:true,fields:[fields.tax]}),/Conflicting/);
});

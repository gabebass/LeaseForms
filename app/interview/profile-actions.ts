"use server";
import {auth} from "@/auth";
import {backend,BackendError} from "@/standard/backend";
import {prepareInterview,type Answers} from "@/standard/interview.mjs";
import {applyProfile,validate,type Profile,type Saved,type Selection} from "@/standard/profiles";
import {topic,type Ledger} from "@/standard/intake";
import {resolveExpense,expenseEvidence,type Expense} from "@/standard/expenses.mjs";
import {remember} from "@/standard/history";

async function access(){
  const owner=(await auth())?.standardViewer?.id;
  if(!owner||!/^(account|google):/.test(owner))throw Error("Sign in required");
  return Object.assign(<T,>(operation:string,data:object={})=>backend<T>("/leases","POST",undefined,{...data,owner,operation}),{owner});
}

export async function listProfiles(){
  return (await access())<Saved[]>("profiles");
}
export async function storeProfile(id:string,revision:string|null,profile:Profile){
  validate(profile);
  return (await access())<Saved>("saveProfile",{id,revision,profile});
}
export async function removeProfile(id:string,revision:string){
  await (await access())("removeProfile",{id,revision});
}
export async function useProfileOnLease(lease:string,revision:string,id:string,version:string,choice:Selection){
  try{
    const request=await access();
    const saved=await request<Saved>("profile",{id});
    const draft=await request<{answers:Answers;revision:string;intake:Ledger;snapshot:unknown}>("open",{id:lease});
    if(version!==saved.revision||draft.revision!==revision)return {error:"Profile or lease changed. Reopen before applying."};
    const spec=prepareInterview(draft.snapshot);
    const {answers,intake}=applyProfile(spec,draft.answers,draft.intake,saved,choice,request.owner);
    remember(intake,topic(spec,answers,intake));
    if(Buffer.byteLength(JSON.stringify({answers,intake}))>900000)return {error:"Draft size limit reached."};
    const result=await request<{revision:string}>("save",{id:lease,revision,answers,intake});
    return {answers,intake,revision:result.revision};
  }catch(e){
    return {error:e instanceof BackendError&&e.status===409?"Profile or lease changed. Reopen before applying.":"Could not apply. Check your selection and reload the latest saved version."};
  }
}

export async function saveExpenses(id:string,revision:string,plan:Expense,turnId?:string){
  try{
    const request=await access();
    const draft=await request<{answers:Answers;revision:string;intake:Ledger;snapshot:unknown}>("open",{id});
    if(draft.revision!==revision)return {error:"Document changed. Reopen before applying."};
    const spec=prepareInterview(draft.snapshot),intake=draft.intake;
    let origin="Manual selection";
    if(turnId){
      const t=intake.turns.find(t=>t.id===turnId);
      const clue=t?.source&&expenseEvidence(t.expenses,t.source.pages).find(h=>h.kind===plan.kind);
      if(!clue||!t?.source)return {error:"Check the LOI source again."};
      origin=t.source.name+" / page "+clue.page+" / "+clue.quote+
        [...new Set((clue.terms??[]).filter(t=>t.quote!==clue.quote||t.page!==clue.page).map(t=>" / page "+t.page+" / "+t.quote))].join("");
    }
    const {answers,manual,values}=resolveExpense(spec,draft.answers,plan,intake.expenseHistory?.at(-1));
    (intake.expenseHistory??=[]).push({plan,values,manual,turn:turnId,origin,date:new Date().toISOString()});
    remember(intake,topic(spec,answers,intake));
    if(Buffer.byteLength(JSON.stringify({answers,intake}))>900000)return {error:"Draft size limit reached."};
    const result=await request<{revision:string}>("save",{id,revision,answers,intake});
    return {answers,intake,revision:result.revision};
  }catch{return {error:"Could not save. Check the current draft and reopen before trying again."};}
}

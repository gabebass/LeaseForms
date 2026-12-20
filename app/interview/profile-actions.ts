"use server";
import {auth} from "@/auth";
import {backend,BackendError} from "@/standard/backend";
import {prepareInterview,type Answers} from "@/standard/interview.mjs";
import {applyProfile,validate,type Profile,type Saved,type Selection} from "@/standard/profiles";
import {topic,type Ledger} from "@/standard/intake";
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

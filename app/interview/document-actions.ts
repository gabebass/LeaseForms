"use server";

import {auth} from "@/auth";
import {backend,BackendError} from "@/standard/backend";
import type {Original} from "@/standard/intake";

type Part={operation:"download";documentId:string;offset:number}|
  {operation:"upload";revision:string;documentId?:string;offset:number;bytes:string;size:number;sha256:string;name:string};

export async function transfer(id:string,part:Part):Promise<{original?:Original;bytes?:string;documentId?:string;error?:string}>{
  const owner=(await auth())?.standardViewer?.id;
  if(!owner||!/^(google|account):/.test(owner))return {error:"Sign in to access this lease."};
  if(part?.operation!=="download"&&part?.operation!=="upload")return {error:"Unknown file operation."};
  try{
    return await backend("/leases","POST",undefined,{...part,owner,id});
  }catch(e){
    if(e instanceof BackendError&&e.status===409)return {error:"This lease or upload changed. Reopen the lease to retry."};
    if(e instanceof BackendError&&e.status===429)return {error:"This lease has reached its file limit."};
    return {error:"Document transfer failed. Check your connection and retry."};
  }
}

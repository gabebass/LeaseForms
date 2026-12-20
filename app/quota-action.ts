"use server";

import {auth} from "@/auth";
import {backend} from "@/standard/backend";

export async function getQuota(){
  const owner=(await auth())?.standardViewer?.id;
  if(!owner)return null;
  return backend<{cap:number;remaining:number;resetAt:string}>("/leases","POST",undefined,{operation:"quota",owner});
}

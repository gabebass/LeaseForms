"use server";

import {explicitCache} from "@/standard/prompt-cache";
import {auth} from "@/auth";
import {backend,BackendError} from "@/standard/backend";
import {instructions,parseReview,schema,validBatch} from "@/standard/ai-review";

async function viewer(){
  const owner=(await auth())?.standardViewer?.id;
  return owner&&/^(account|google):/.test(owner)?owner:null;
}

export async function reviewDocuments(){
  const owner=await viewer();
  if(!owner)return null;
  const rows=await backend<{id:string;title:string}[]>("/leases","POST",undefined,{owner,operation:"list"});
  return rows.map(({id,title})=>({id,title}));
}

export async function reviewPassages(id:string,batch:Parameters<typeof validBatch>[0]){
  const owner=await viewer();
  if(!owner)return {error:"Sign in and reconnect your document."};
  if(typeof id!=="string"||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)||!validBatch(batch))
    return {error:"Check the document and passage selection."};
  if(!process.env.OPENAI_API_KEY)return {error:"AI review is unavailable."};
  const request=<T,>(operation:string,extra:object={})=>backend<T>("/leases","POST",undefined,{operation,owner,id,...extra});
  let reserved=false;
  try{
    const {revision}=await request<{revision:string}>("open");
    const {call,model}=await request<{call:string;model:string}>("reserveAI",{revision,task:"review"});
    if(!model||!call)return {error:"Could not reserve review usage."};
    reserved=true;
    let json,status="unknown",pending=false;
    try{
      const result=await fetch("https://api.openai.com/v1/responses",{
        method:"POST",headers:{Authorization:"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},
        cache:"no-store",redirect:"error",signal:AbortSignal.timeout(50000),
        body:JSON.stringify({model,...(model.startsWith("gpt-6")?{reasoning:{effort:"low"}}:{}),store:false,
          // One-off excerpts have no reusable prefix worth writing.
          ...(explicitCache(model)?{prompt_cache_options:{mode:"explicit"}}:{}),
          instructions,input:JSON.stringify(batch),max_output_tokens:5000,
          text:{format:{type:"json_schema",name:"lease_review",strict:true,schema}}})
      });
      json=await result.json();
      status=!result.ok?"failed":json.status==="completed"?"completed":json.status==="incomplete"?"incomplete":"failed";
    }finally{
      const receipt={call,status,model:json?.model??null,responseId:json?.id,usage:json?.usage,tier:json?.service_tier};
      const settle=()=>request("finishAI",receipt);
      try{await settle().catch(settle);}catch{pending=true;}
    }
    if(status!=="completed")throw Error();
    const output=json.output?.find((m:{type:string})=>m.type==="message")?.content?.find((c:{type:string})=>c.type==="output_text");
    return {results:parseReview(output.text,batch),model:json.model as string||model,pending,at:new Date().toISOString()};
  }catch(e){
    if(reserved)return {error:"Could not verify a complete AI response. Usage may apply. Check your transaction before retrying."};
    if(e instanceof BackendError){
      if(e.status===422)return {error:"No active Review model is available in AI Model Management."};
      if(e.status===409)return {error:"The selected document changed. Reopen it before reviewing."};
      if(e.status===429)return {error:"AI request limit reached. Check your balance and reset time above."};
    }
    return {error:"Unable to access this document. Reconnect and try again."};
  }
}

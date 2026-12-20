// Standard on-demand USD per million tokens, default 30-minute cache writes.
// https://developers.openai.com/api/docs/pricing  (2026-12-20)
// Integer nanodollars per token keep small requests exact until display.
const prices=new Map([
  ["gpt-6.2-sol",    [2000,100,2500,10000]],
  ["gpt-6.1-terra",  [1000, 50,1250, 5000]],
  ["gpt-6.3-astra",  [8000,400,10000,40000]],
  ["gpt-4.1-mini",   [400,100,400,1600]]
]);
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
export const validModel=m=>typeof m==="string"&&/^[a-zA-Z0-9_.:-]{1,160}$/.test(m);

export function meter(model,usage,tier){
  const input=usage?.input_tokens,output=usage?.output_tokens;
  const cached=usage?.input_tokens_details?.cached_tokens??0;
  const written=usage?.input_tokens_details?.cache_write_tokens??0;
  const reasoning=usage?.output_tokens_details?.reasoning_tokens??0;
  if(![input,output,cached,written,reasoning].every(valid)||cached+written>input||reasoning>output)
    return {cost:null};
  const counts={input,output,cached,written,reasoning};
  const name=model?.replace(/-\d{4}-\d{2}-\d{2}$/,"");
  const rates=prices.get(name);
  // Don't guess the price of unknown models, special service tiers or long contexts.
  if(!rates||input>272000||(tier&&!["default","standard","auto"].includes(tier)))
    return {...counts,cost:null};
  const [base,read,write,out]=rates;
  return {...counts,rates,priceDate:"2026-12-20",
    cost:(input-cached-written)*base+cached*read+written*write+output*out};
}

export async function finishAI(db,{owner,id,call,status,model,usage,tier,responseId}){
  if(!["completed","incomplete","failed","unknown"].includes(status)||
      (model!=null&&!validModel(model))||typeof call!=="string"||!/^[a-f0-9-]{36}$/.test(call))
    return {status:400,data:{error:"Invalid usage event"}};
  const safeId=typeof responseId==="string"&&/^resp_[\w-]{1,200}$/.test(responseId)?responseId:null;
  const metrics=meter(model,usage,tier);
  // Billing is independent of draft revisions. Replaying a receipt never adds another charge.
  const args=[id,call,owner];
  const where=" WHERE lease_id=$1 AND call_id=$2 AND EXISTS (SELECT 1 FROM lease_interviews WHERE id=$1 AND owner_id=$3)";
  await db.query("UPDATE lease_ai_usage SET status=$4,model=$5,metrics=$6,response_id=$7,finished_at=now()"+
    where+" AND finished_at IS NULL",[...args,status,model??null,JSON.stringify(metrics),safeId]);
  const result=await db.query("SELECT call_id AS id,task,requested,model,status,metrics,started_at AS started FROM lease_ai_usage"+where,args);
  return result.rows.length?{status:200,data:result.rows[0]}:{status:404,data:{error:"Usage unavailable"}};
}

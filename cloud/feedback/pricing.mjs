import {validModel} from "./usage.mjs";

const source="https://developers.openai.com/api/docs/pricing.md";
const header="| Model | Short context input | Short context output | Short context cached input | Short context 30m write | Short context 12h write | Long context input | Long context output | Long context cached input | Long context 30m write | Long context 12h write |";
export function rate(value){
  if(typeof value!=="string"||!/^\d{1,4}(?:\.\d{1,3})?$/.test(value))return null;
  const n=Math.round(Number(value)*1000);
  return n<=1000000?n:null;
}
export function parsePrices(text){
  const lines=text.replaceAll("\r","").split("\n").map(s=>s.trim()).filter(Boolean);
  const i=lines.indexOf("### Standard pricing data");
  if(i<0||!lines.slice(Math.max(i-12,0),i).includes("Prices per 1M tokens.")||
    !lines.slice(0,i).some(s=>s.includes("272,000 input tokens"))||lines[i+1]!==header||
    !lines[i+2]?.startsWith("| --- |"))throw Error("Unexpected pricing format");
  const prices=new Map();
  for(const line of lines.slice(i+3)){
    if(!line.startsWith("|")||line.startsWith("| Model |"))break;
    const [model,...cols]=line.slice(1,-1).split("|").map(x=>x.trim());
    if(model.endsWith(" (<272K context length)"))continue;
    if(!line.endsWith("|")||!validModel(model)||prices.has(model)||cols.length!==10)throw Error("Invalid row");
    const values=[0,2,3,1].map(j=>cols[j].startsWith("$")?rate(cols[j].slice(1)):null);
    if(values.some(n=>!n)||values[1]>values[0]||values[3]<values[0])throw Error("Invalid price");
    prices.set(model,values);
  }
  if(prices.size<3)throw Error("Incomplete data");
  return prices;
}
export async function published(){
  const res=await fetch(source,{redirect:"error",signal:AbortSignal.timeout(4000)});
  if(!res.ok||!res.headers.get("content-type")?.includes("text/markdown"))throw Error("Source unavailable");
  const text=await res.text();
  if(text.length>1000000)throw Error("Unexpected response size");
  return parsePrices(text);
}
export const catalog=`SELECT m.*,p.rates,p.id AS price_id FROM ai_models m
 JOIN LATERAL (SELECT * FROM ai_prices WHERE model=m.model ORDER BY effective DESC LIMIT 1) p ON true ORDER BY m.model`;

// The caller holds the settings row lock. Never overwrite history or change commercial prices.
export async function refresh(db,read=published){
  let prices;
  try{prices=await read();}catch{
    await db.query("UPDATE ai_settings SET checked=clock_timestamp(),problem='Could not validate OpenAI pricing. Existing rates retained.'");
    return;
  }
  for(const {model,rates,follow} of (await db.query(catalog)).rows){
    if(!follow)continue;
    const next=prices.get(model);
    if(!next||next.some((n,i)=>Math.abs(n-rates[i])*100>rates[i]*25)){
      await db.query("UPDATE ai_models SET warning=$2,pending=$3 WHERE model=$1",
        [model,next?"Change exceeds 25%. Review before applying.":"No matching published row. Rates retained.",next??null]);
      continue;
    }
    if(next.some((n,i)=>n!==rates[i]))
      await db.query("INSERT INTO ai_prices(model,rates,source) VALUES($1,$2,'OpenAI')",[model,next]);
    await db.query("UPDATE ai_models SET verified=clock_timestamp(),pending=NULL,warning=NULL WHERE model=$1",[model]);
  }
  await db.query("UPDATE ai_settings SET checked=clock_timestamp(),problem=NULL");
}

// On-demand daily check. Skip concurrent checks instead of queuing other interviews.
export async function checkDue(db){
  await db.query("BEGIN");
  try{
    const due=await db.query("SELECT 1 FROM ai_settings WHERE checked IS NULL OR checked<now()-interval '24 hours' FOR UPDATE SKIP LOCKED");
    if(due.rows.length){
      await refresh(db);
      await db.query("UPDATE ai_settings SET revision=revision+1");
    }
    await db.query("COMMIT");
  }catch(e){await db.query("ROLLBACK");throw e;}
}
import {createHash,randomBytes} from "node:crypto";
import {catalog,rate,refresh} from "./pricing.mjs";
import {validModel} from "./usage.mjs";

const digest=s=>createHash("sha256").update(s).digest("hex");
export async function recordRead(db,key,event){
  if(typeof key!=="string"||!/^[a-f0-9]{64}$/.test(key)||typeof event!=="string"||
    !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(event))return false;
  const {rows}=await db.query(`INSERT INTO commercial_mcp_reads(event,contract)
    SELECT $1,id FROM commercial_terms WHERE channel='mcp' AND ends IS NULL AND key_hash=$2
    ON CONFLICT(event) DO UPDATE SET event=excluded.event WHERE commercial_mcp_reads.contract=excluded.contract RETURNING event`,
    [event,digest(key)]);
  return !!rows.length;
}
const invalid={status:422,data:{error:"Invalid configuration"}};
const tasks=["intake","extraction","review","drafting"];
const money=s=>typeof s==="string"&&/^\d{1,6}(\.\d{1,6})?$/.test(s)?Math.round(Number(s)*1e9):null;
// Historical rates are nanodollars per token. Never apply today's price to a past request.
const cacheReport=`WITH receipts AS (
  SELECT to_char(started_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS day, task, COALESCE(model,requested) AS model,
    (metrics->>'input')::bigint AS input, (metrics->>'cached')::bigint AS reads,
    (metrics->>'written')::bigint AS writes, (metrics->'rates'->>0)::bigint AS base,
    (metrics->'rates'->>1)::bigint AS hit, (metrics->'rates'->>2)::bigint AS write_rate
  FROM lease_ai_usage WHERE finished_at IS NOT NULL
)
SELECT day,task,model,count(*) AS calls,count(input) AS measured,count(*) FILTER(WHERE reads>0) AS hits,
  sum(input) AS input,sum(reads) AS reads,sum(writes) AS writes,
  count(*) FILTER(WHERE base IS NOT NULL AND hit IS NOT NULL AND write_rate IS NOT NULL AND reads IS NOT NULL AND writes IS NOT NULL) AS priced,
  sum(reads*(base-hit)) FILTER(WHERE write_rate IS NOT NULL AND writes IS NOT NULL) AS discount,
  sum(writes*(write_rate-base)) FILTER(WHERE hit IS NOT NULL AND reads IS NOT NULL) AS premium
FROM receipts GROUP BY day,task,model ORDER BY day DESC,task,model`;

async function dashboard(db,key){
  const rows=async sql=>(await db.query(sql)).rows;
  const config=(await rows("SELECT * FROM ai_settings"))[0];
  return {status:200,data:{ai:{...config,key,
    cache:await rows(cacheReport),models:await rows(catalog),tasks:await rows("SELECT * FROM ai_tasks ORDER BY task"),
    history:await rows("SELECT * FROM ai_prices ORDER BY effective DESC"),
    log:await rows("SELECT at,operation,details FROM ai_admin_log ORDER BY id DESC LIMIT 30"),
    plans:await rows("SELECT * FROM commercial_plans ORDER BY id DESC"),
    customers:await rows("SELECT DISTINCT owner_id AS id,coalesce(username,owner_id) AS label FROM lease_interviews LEFT JOIN standard_accounts ON owner_id='account:'||standard_accounts.id::text ORDER BY label"),
    terms:await rows("SELECT customer,channel,plan,starts,ends FROM commercial_terms ORDER BY id DESC"),
    statements:await rows("SELECT * FROM commercial_statement ORDER BY month DESC,customer,channel,plan")
  }}};
}

// Called only inside the authenticated owner's admin transaction.
export async function aiAdmin(db,{op,revision,values:v={}},owner){
  if(op==="list")return dashboard(db);
  const lock=await db.query("UPDATE ai_settings SET revision=revision+1 WHERE revision=$1 RETURNING revision",[revision]);
  if(!lock.rows.length)return {status:409,data:{error:"Refresh required"}};
  let key;
  if(op==="check")await refresh(db);
  else if(op==="limits"){
    const valid=n=>typeof n==="string"&&/^(0|[1-9][0-9]{0,6})$/.test(n)&&Number(n)<=1000000;
    if(!valid(v.standard)||!valid(v.admin))return invalid;
    const plans=(await db.query("SELECT id FROM commercial_plans WHERE channel='web'")).rows;
    if(plans.some(({id})=>v["plan_"+id]!==""&&!valid(v["plan_"+id]))||Object.keys(v).length!==plans.length+2)return invalid;
    await db.query("UPDATE ai_settings SET default_hourly=$1, admin_hourly=$2",[v.standard,v.admin]);
    for(const {id} of plans)await db.query("UPDATE commercial_plans SET hourly=$1 WHERE id=$2",[v["plan_"+id]||null,id]);
  }else if(op==="assign"){
    for(const task of tasks){
      if(v[task]!==""&&(!validModel(v[task])||!(await db.query("SELECT 1 FROM ai_models WHERE model=$1 AND active",[v[task]])).rows.length))return invalid;
      await db.query("UPDATE ai_tasks SET model=$2 WHERE task=$1",[task,v[task]||null]);
    }
  }else if(op==="approve"){
    if(!validModel(v.model)||(await db.query("SELECT problem FROM ai_settings")).rows[0].problem)return invalid;
    const next=await db.query(`INSERT INTO ai_prices(model,rates,source)
      SELECT model,pending,'OpenAI (owner approved)' FROM ai_models
      WHERE model=$1 AND follow AND pending IS NOT NULL RETURNING id`,[v.model]);
    if(!next.rows.length)return invalid;
    await db.query("UPDATE ai_models SET verified=(SELECT checked FROM ai_settings),warning=NULL,pending=NULL WHERE model=$1",[v.model]);
  }else if(op==="model"){
    const {model}=v;
    const rates=["input","cached","write","output"].map(k=>rate(v[k]));
    if(!validModel(model)||rates.includes(null)||!rates[0]||!rates[3])return invalid;
    const active=v.active==="on",follow=v.follow==="on";
    if(!active&&(await db.query("SELECT 1 FROM ai_tasks WHERE model=$1",[model])).rows.length)return invalid;
    const prior=(await db.query("SELECT rates FROM ai_prices WHERE model=$1 ORDER BY effective DESC LIMIT 1",[model])).rows[0];
    if(!!prior!==(v.existing==="yes"))return invalid;
    const changed=!prior||rates.some((n,i)=>prior.rates[i]!==n);
    await db.query(`INSERT INTO ai_models(model,active,follow) VALUES ($1,$2,$3)
      ON CONFLICT(model) DO UPDATE SET active=$2,follow=$3,
      verified=CASE WHEN $4 THEN NULL ELSE ai_models.verified END,
      pending=CASE WHEN $4 OR NOT $3 THEN NULL ELSE ai_models.pending END,
      warning=CASE WHEN $4 OR NOT $3 THEN NULL ELSE ai_models.warning END`,[model,active,follow,changed]);
    if(changed)await db.query("INSERT INTO ai_prices(model,rates,source) VALUES($1,$2,'Owner')",[model,rates]);
  }else if(op==="plan"){
    const amounts=[money(v.monthly),money(v.lease),money(v.call),rate(v.tokens)];
    if(typeof v.name!=="string"||!v.name.trim()||v.name.length>80||!["web","mcp"].includes(v.channel)||
      amounts.includes(null)||(v.channel==="mcp"&&(amounts[1]||amounts[3])))return invalid;
    await db.query("INSERT INTO commercial_plans(name,channel,monthly,per_lease,per_call,per_token) VALUES($1,$2,$3,$4,$5,$6)",[v.name.trim(),v.channel,...amounts]);
  }else if(op==="enroll"){
    const {customer,channel,plan}=v;
    if(!["web","mcp"].includes(channel)||typeof customer!=="string"||!/^[-a-zA-Z0-9_:]{1,140}$/.test(customer))return invalid;
    if(channel==="web"&&!(await db.query("SELECT 1 FROM lease_interviews WHERE owner_id=$1 LIMIT 1",[customer])).rows.length)return invalid;
    if(plan!==""&&(!/^\d{1,9}$/.test(plan)||!(await db.query("SELECT 1 FROM commercial_plans WHERE id=$1 AND channel=$2",[plan,channel])).rows.length))return invalid;
    if(channel==="mcp"&&plan)key=randomBytes(32).toString("hex");
    const closed=await db.query(`WITH ended AS (UPDATE commercial_terms SET ends=statement_timestamp()
      WHERE customer=$1 AND channel=$2 AND ends IS NULL RETURNING id)
      SELECT count(*)::int n FROM ended`,[customer,channel]);
    if(!plan&&!closed.rows[0].n)return invalid;
    if(plan)await db.query("INSERT INTO commercial_terms(customer,channel,plan,key_hash) VALUES($1,$2,$3,$4)",[customer,channel,plan,key?digest(key):null]);
  }else return invalid;
  await db.query("INSERT INTO ai_admin_log(actor,operation,details) VALUES($1,$2,$3)",[owner,op,JSON.stringify(v)]);
  return dashboard(db,key);
}
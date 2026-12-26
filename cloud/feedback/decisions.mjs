import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {taxonomy} from "./taxonomy.mjs";

export const history=JSON.parse(readFileSync(new URL("./decision-history.json",import.meta.url),"utf8"));
const topics=new Set(["*",...taxonomy.flatMap(f=>f.topics.map(t=>f.id+"."+t.id))]);
const libraries=["Clauses","Transaction elements","Rules","Templates","Defined terms"];
const valid=(s,max)=>typeof s==="string"&&s.trim().length>0&&s.length<=max&&!s.includes("\0");
const list=(a,test)=>Array.isArray(a)&&a.length>0&&a.length<=150&&new Set(a).size===a.length&&a.every(test);
export function validEntry(e){
  return !!e && Object.keys(e).sort().join()==="date,detail,implementation,items,libraries,outcome,reason,source,title,topics" &&
    valid(e.title,160)&&valid(e.detail,3000)&&valid(e.source,700)&&
    (e.reason===""||valid(e.reason,1800))&&
    ["Approved","Omitted","Retired","Rejected","Policy","Negotiated only"].includes(e.outcome)&&
    ["Unverified","Pending","Partial","Implemented"].includes(e.implementation)&&
    (e.date===""||(valid(e.date,10)&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&Number.isFinite(Date.parse(e.date))&&new Date(e.date).toISOString().slice(0,10)===e.date))&&
    list(e.topics,t=>topics.has(t))&&(!e.topics.includes("*")||e.topics.length===1)&&
    list(e.libraries,l=>libraries.includes(l))&&list(e.items,i=>valid(i,240));
}

// Called inside schema initialization. Refuse to rewrite prior evidence on replay.
export async function seedDecisions(db){
  const rows=history.map(({id,supersedes=null,...entry})=>{
    if(!/^DEC-[A-Z0-9-]+$/.test(id)||!validEntry(entry))throw Error("Invalid register seed "+id);
    return {id,entry,supersedes};
  });
  const seen=new Set();
  for(const row of rows){
    if(seen.has(row.id)||row.supersedes!==null&&!seen.has(row.supersedes))throw Error("Invalid decision lineage "+row.id);
    seen.add(row.id);
  }
  await db.query(`INSERT INTO standard_owner_decisions(id,entry,supersedes)
    SELECT id,entry,supersedes FROM jsonb_to_recordset($1::jsonb) AS seed(id text,entry jsonb,supersedes text)
    ON CONFLICT(id) DO NOTHING`,[JSON.stringify(rows)]);
  const installed=new Map((await db.query("SELECT id,entry,supersedes FROM standard_owner_decisions WHERE recorded_by IS NULL")).rows.map(r=>[r.id,r]));
  for(const row of rows)if(!isDeepStrictEqual(installed.get(row.id),row))throw Error("Decision history mismatch "+row.id);
}

export async function listDecisions(db){
  const {rows}=await db.query(`SELECT id,entry,supersedes,recorded_at AS recorded,
    CASE WHEN recorded_by IS NULL THEN 'Documented history' ELSE 'Owner entry' END AS origin
    FROM standard_owner_decisions ORDER BY recorded_at DESC,id`);
  return rows.map(({entry,...meta})=>({...entry,...meta}));
}

// Owner grant checked by administer. Supersession never edits the original.
export async function recordDecision(db,entry,parent,owner){
  if(!owner||!validEntry(entry)||!entry.date||(parent!==null&&!valid(parent,150)))return 422;
  if(parent!==null){
    const previous=(await db.query("SELECT entry FROM standard_owner_decisions WHERE id=$1",[parent])).rows[0];
    if(!previous||isDeepStrictEqual(previous.entry,entry))return 409;
  }
  await db.query("SELECT pg_advisory_xact_lock(721673)");
  if((await db.query("SELECT 1 FROM standard_owner_decisions WHERE entry=$1 AND supersedes IS NOT DISTINCT FROM $2",
    [JSON.stringify(entry),parent])).rows.length)return 409;
  const result=await db.query(`INSERT INTO standard_owner_decisions(id,entry,supersedes,recorded_by)
    VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id`,
    ["DEC-"+randomUUID().toUpperCase(),JSON.stringify(entry),parent,owner]);
  return result.rows.length?200:409;
}

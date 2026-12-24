import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import {families, ruleSubject, familyAliases, topicsByFamily, taxonomy} from "./taxonomy.mjs";
import { digest } from "./clauses.mjs";

// Match the linker's json.dumps(sort_keys=True, separators=(',', ':')) including surrogate pairs.
export function ruleHash(value) {
  const canonical = item => Array.isArray(item) ? item.map(canonical)
    : item && typeof item === "object"
      ? Object.fromEntries(Object.keys(item).sort().map(k => [k, canonical(item[k])])) : item;
  return digest(JSON.stringify(canonical(value)).replace(/[^\x20-\x7e]/g,
    c => "\\u" + c.charCodeAt(0).toString(16).padStart(4,"0")));
}

const flags = new Set(["present","service","priority","filters","serviceClause","neglect",
  "poolMatches","restricted","exception","operatingTerms","receiptTrigger"]);
const choices = {
  maintain: ["tenant","landlord",null], payer: ["tenant","landlord",null],
  method: ["direct-amortized","expense-pool","none","bespoke"],
  poolKind: ["cam","operating-expenses",null],
  recoveryFamily: ["direct-capital-recovery","expense-pool-capital-recovery",""]
};
function validValue(key, value) {
  if (flags.has(key)) return typeof value === "boolean";
  if (Object.hasOwn(choices,key)) return choices[key].includes(value);
  if (key === "allocationCount" || key === "recoveryCount") return Number.isSafeInteger(value) && value >= 0;
  if (key === "pool") return value === null || (typeof value === "string" && /^[\w.-]{1,100}$/.test(value));
  return key === "recoveryId" && typeof value === "string" &&
    /^(direct|expense-pool)-capital-recovery@[1-9]\d*$/.test(value);
}
function conditions(obj, accepts) {
  return obj && typeof obj === "object" && !Array.isArray(obj) && Object.keys(obj).length > 0 &&
    Object.entries(obj).every(([k,v]) => Array.isArray(v)
      ? v.length > 0 && v.length <= 32 && v.every(item => accepts(k,item)) : accepts(k,v));
}
export function validRule(d, accepts=validValue) {
  return d && Object.keys(d).sort().join(",") === "message,require,severity,when" &&
    typeof d.message === "string" && d.message.trim().length > 0 && d.message.length <= 1200 &&
    !/[\u0000-\u001f]|\p{Cs}/u.test(d.message) && ["block","review"].includes(d.severity) &&
    conditions(d.when,accepts) && (d.require === null ? d.severity === "review" : conditions(d.require,accepts));
}

const select = `SELECT v.id,v.root AS "assemblyRoot",v.number,v.base_id AS "baseId",
  v.definition,v.sha256,v.published_at AS "publishedRevision",
  v.evidence,v.approver,v.revision FROM standard_rule_versions v`;
function verify(rows) {
  const roots = new Map();
  for (const row of rows) {
    const prior = roots.get(row.assemblyRoot);
    if (!validRule(row.definition) || row.sha256 !== ruleHash(row.definition) ||
        row.number !== (prior?.number ?? 0)+1 || row.baseId !== (prior?.id ?? null) ||
        (prior && new Date(row.publishedRevision) <= new Date(prior.publishedRevision)))
      throw Error("Invalid rule publication " + row.id);
    roots.set(row.assemblyRoot,row);
  }
  if (roots.size < 13) throw Error("Incomplete HVAC migration");
  return [...roots.values()];
}

export async function ruleSnapshot(db, currentOnly=false) {
  const {rows} = await db.query(select + " ORDER BY v.root,v.number");
  const current = verify(rows);
  return (currentOnly ? current : rows).map(({id,assemblyRoot,definition,sha256,publishedRevision}) =>
    ({id,assemblyRoot,definition,sha256,publishedRevision,status:"released"}));
}

async function registry(db) {
  const {rows} = await db.query(select + " ORDER BY v.root,v.number");
  verify(rows);
  const drafts = await db.query('SELECT root,base_id AS "baseId",revision,definition,saved_at AS "savedAt" FROM standard_rule_drafts ORDER BY root');
  const fields = {...choices, ...Object.fromEntries([...flags].map(key => [key,[true,false]])),
    allocationCount:"count", recoveryCount:"count", recoveryId:"version", pool:"pool"};
  const {families,elements}=await ruleSources(db);
  const library=await db.query("SELECT * FROM standard_library_rules ORDER BY root,number DESC");
  const versions=[], pending=[];
  for(const row of library.rows){
    const {root,number,definition,scope,bindings,revision,sha256}=row;
    if(ruleHash({scope,bindings,definition})!==sha256) throw Error("Invalid library rule digest");
    const id=root.split("@")[0]+"@"+number;
    if(!number) pending.push({root,revision,definition,savedAt:row.recorded_at,scope,bindings});
    else versions.push({id,assemblyRoot:root,number,definition,scope,bindings,sha256,
      baseId:number===1?null:root.split("@")[0]+"@"+(number-1),
      publishedRevision:row.recorded_at,evidence:"publication:"+revision,approver:row.actor});
  }
  const pilot={family:taxonomy.find(f=>f.id==="leaseforms.maintenance").name,topic:"HVAC"};
  const applicability=(await db.query(`SELECT id,scope,definition,evidence,recorded_at AS "publishedRevision"
    FROM standard_applicability_rules ORDER BY id`)).rows;
  const subjects=Object.fromEntries([...versions,...pending].map(r=>[r.root??r.assemblyRoot,ruleSubject(r.scope)]));
  return {status:200,data:{subjects,applicability,versions:[...rows.map(v=>({...v,scope:pilot})),...versions.reverse()],
    drafts:[...drafts.rows,...pending],fields,families,elements,topicsByFamily,familyAliases}};
}
const deny = status => ({status,data:{error:status}});

// Called only inside the authenticated owner transaction in administer().
export async function ruleAdmin(db, body, owner) {
  if (!["list","save","discard","approve"].includes(body.op)) return deny(400);
  await db.query("SELECT pg_advisory_xact_lock(721659)");
  if (body.op === "list") return registry(db);
  if(body.library===true) return editLibrary(db,body,owner);
  if (typeof body.baseId !== "string" || typeof body.baseHash !== "string") return deny(400);
  const root = body.baseId.split("@")[0]+"@1";
  const base = (await db.query(select+" WHERE root=$1 ORDER BY number DESC LIMIT 1",[root])).rows[0];
  if (!base || base.id !== body.baseId || base.sha256 !== body.baseHash ||
      ruleHash(base.definition) !== base.sha256) return deny(409);
  const draft = (await db.query("SELECT * FROM standard_rule_drafts WHERE root=$1 FOR UPDATE",[root])).rows[0];
  if ((draft?.revision ?? null) !== body.revision ||
      (draft && (draft.base_id !== base.id || draft.base_hash !== base.sha256))) return deny(409);
  if (body.op !== "save" && !draft) return deny(409);
  if (body.op !== "discard" && (!validRule(body.definition) ||
      isDeepStrictEqual(body.definition,base.definition))) return deny(422);
  if (body.op === "save") {
    await db.query(`INSERT INTO standard_rule_drafts(root,base_id,base_hash,revision,definition,editor)
      VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(root) DO UPDATE SET
      revision=excluded.revision,definition=excluded.definition,editor=excluded.editor,saved_at=clock_timestamp()`,
      [root,base.id,base.sha256,randomUUID(),JSON.stringify(body.definition),owner]);
  } else {
    if (body.op === "approve") {
      if (!isDeepStrictEqual(draft.definition,body.definition)) return deny(409);
      const number = base.number+1;
      await db.query(`INSERT INTO standard_rule_versions
        (id,root,number,base_id,definition,sha256,revision,approver,evidence,published_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,GREATEST(clock_timestamp(),$10::timestamptz+interval '1 millisecond'))`,
        [root.split("@")[0]+"@"+number,root,number,base.id,JSON.stringify(draft.definition),
         ruleHash(draft.definition),draft.revision,owner,"publication:"+draft.revision,base.publishedRevision]);
    }
    await db.query("DELETE FROM standard_rule_drafts WHERE root=$1",[root]);
  }
  return registry(db);
}

async function ruleSources(db){
  const elements={};
  if((await db.query("SELECT to_regclass('standard_grouped_fields') AS ready")).rows[0].ready){
    const result=await db.query(`SELECT field_id,field_type,field_revision,options FROM standard_grouped_fields
      WHERE layout_id=COALESCE((SELECT layout_id FROM standard_library_publications ORDER BY sequence_number DESC LIMIT 1),'lease@1')
      AND field_type <> 'dialog' ORDER BY field_id`);
    for(const f of result.rows) elements[f.field_id]={revision:f.field_revision,
      spec:f.field_type==="trueFalse"?[true,false]:f.field_type==="multipleChoice"?f.options:f.field_type};
  }
  return {families,elements};
}

function acceptsElement(elements,key,value){
  if(!Object.hasOwn(elements,key))return false;
  const {spec}=elements[key];
  if(Array.isArray(spec))return spec.includes(value);
  if(typeof value!=="string" || !value.trim() || value.length>500)return false;
  if(spec==="text")return true;
  const date=new Date(value);
  return spec==="date" && Number.isFinite(+date) && date.toISOString().slice(0,10)===value;
}

async function editLibrary(db,body,owner){
  const {op,root,revision,definition,scope}=body;
  if(typeof root!=="string" || !/^leaseforms\.rule\.library\.[a-f0-9-]{36}@1$/.test(root))return deny(400);
  const {rows}=await db.query("SELECT * FROM standard_library_rules WHERE root=$1 ORDER BY number DESC",[root]);
  const base=rows.find(r=>r.number>0), draft=rows.find(r=>!r.number);
  const n=base?.number??0;
  if(body.baseHash!==(base?.sha256??"") || revision!==(draft?.revision??null) ||
    (draft && draft.base_number!==n) || (op!=="save"&&!draft))return deny(409);
  if(op!=="discard"){
    const {families,elements}=await ruleSources(db);
    const clean=s=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=100&&!/[\x00-\x1f]/.test(s);
    if(!scope || Object.keys(scope).sort().join()!=="family,name,topic" ||
       (!families.includes(scope.family) && !(op==="approve" && scope.family===draft.scope.family &&
         families.includes(ruleSubject(scope).family)))||!clean(scope.name)||!clean(scope.topic)||
       !validRule(definition,(k,v)=>acceptsElement(elements,k,v)))return deny(422);
    // Previously saved scopes remain reviewable until deliberately reclassified.
    if(!topicsByFamily[scope.family]?.includes(scope.topic) &&
       ![draft,base].some(r=>r&&ruleSubject(r.scope).family===ruleSubject(scope).family&&r.scope.topic===scope.topic))return deny(422);
    const bindings=Object.fromEntries(Object.keys({...definition.when,...definition.require}).map(k=>[k,elements[k]]));
    const hash=ruleHash({scope,bindings,definition});
    if(base?.sha256===hash)return deny(422);
    if(op==="approve" && draft.sha256!==hash)return deny(409);
    const duplicate=await db.query(`SELECT scope FROM standard_library_rules r WHERE root<>$1
      AND (number=0 OR number=(SELECT max(number) FROM standard_library_rules WHERE root=r.root))
      AND lower(scope->>'topic')=lower($2) AND lower(scope->>'name')=lower($3)`,[root,scope.topic,scope.name]);
    if(duplicate.rows.some(row=>ruleSubject(row.scope).family===ruleSubject(scope).family))return deny(409);
    await db.query(`INSERT INTO standard_library_rules
      (root,number,base_number,scope,definition,bindings,sha256,revision,actor)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT(root,number) DO UPDATE SET scope=excluded.scope,definition=excluded.definition,
      bindings=excluded.bindings,sha256=excluded.sha256,revision=excluded.revision,actor=excluded.actor,
      recorded_at=clock_timestamp() WHERE standard_library_rules.number=0`,
      [root,op==="save"?0:n+1,n,JSON.stringify(scope),JSON.stringify(definition),JSON.stringify(bindings),
       hash,op==="save"?randomUUID():revision,owner]);
  }
  if(op!=="save")await db.query("DELETE FROM standard_library_rules WHERE root=$1 AND number=0",[root]);
  return registry(db);
}

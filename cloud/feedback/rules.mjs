import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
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
function conditions(obj) {
  return obj && typeof obj === "object" && !Array.isArray(obj) && Object.keys(obj).length > 0 &&
    Object.entries(obj).every(([k,v]) => Array.isArray(v)
      ? v.length > 0 && v.length <= 32 && v.every(item => validValue(k,item)) : validValue(k,v));
}
export function validRule(d) {
  return d && Object.keys(d).sort().join(",") === "message,require,severity,when" &&
    typeof d.message === "string" && d.message.trim().length > 0 && d.message.length <= 1200 &&
    !/[\u0000-\u001f]|\p{Cs}/u.test(d.message) && ["block","review"].includes(d.severity) &&
    conditions(d.when) && (d.require === null ? d.severity === "review" : conditions(d.require));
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
  return {status:200,data:{versions:rows,drafts:drafts.rows,fields}};
}
const deny = status => ({status,data:{error:status}});

// Called only inside the authenticated owner transaction in administer().
export async function ruleAdmin(db, body, owner) {
  if (!["list","save","discard","approve"].includes(body.op)) return deny(400);
  await db.query("SELECT pg_advisory_xact_lock(721659)");
  if (body.op === "list") return registry(db);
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

import {readFileSync} from "node:fs";
import {digest} from "./clauses.mjs";
import {history} from "./decisions.mjs";

export const read = name => readFileSync(new URL(name, import.meta.url),"utf8").replaceAll("\r\n","\n");
export const manifest = JSON.parse(read("release-manifest.json"));
export const companions = [
  {file:"Shared damage revisions",decision:"DEC-DAMAGE-V2",evidence:"owner-2026-12-24-shared-building-systems-tenant-damage-v2",versions:{
    "leaseforms.maintenance.shared-building-systems-tenant-damage@2":"9927902cb70136fa08cd1f686ee6a4ead0025b557f57d58eb3db6c9eed7c5dcd",
    "leaseforms.maintenance.shared-building-systems-tenant-damage-priority@2":"1faa0e2f00ba5db8b3cb99aeba77245cde76e618993a21950a8a5214361f409f"
  }},
  {file:"HVAC filter revision",decision:"DEC-HVAC-FILTER",evidence:"owner-2026-12-24-hvac-filters",versions:{
    "leaseforms.maintenance.hvac-filters@2":"5918b3f212db2dc972a39f67e2bed50583d8eb40c44b2c6a5af7892788d72746"
  }}
];
export const schemaKey="schema:"+digest(read("schema.sql"));
export const marker=r=>"library:"+r.file+":"+r.sha256;
const titles=new Map(history.map(d=>[d.id,d.title]));
const desired=[...manifest,...companions];
const ids=desired.flatMap(r=>Object.keys(r.versions));
export async function synchronization(db){
  const {rows}=await db.query(`SELECT v.id, v.wording, a.reviewer,a.evidence,a.text_sha256,
    p.base_id, p.approver IS NOT NULL AS published
    FROM standard_clause_versions v
    LEFT JOIN standard_clause_approvals a ON a.version_id=v.id
    LEFT JOIN standard_clause_publications p ON p.version_id=v.id
    WHERE v.id=ANY($1::text[])`,[ids]);
  const live=new Map(rows.map(r=>[r.id,r]));
  const ledger=new Map((await db.query("SELECT name,applied_at FROM standard_clause_migrations WHERE name LIKE 'library:%' OR name=$1",[schemaKey])).rows.map(r=>[r.name,r.applied_at]));
  const releases=desired.map(r=>{
    const versions=Object.entries(r.versions).map(([id,hash])=>{
      const row=live.get(id);
      const status=!row?"Missing":row.reviewer!=="owner"||row.evidence!==r.evidence||
        row.text_sha256!==hash||digest(row.wording)!==hash||
        (!r.sha256&&(!row.published||row.base_id!==id.replace(/@2$/,"@1")))?"Mismatch":"Verified";
      return {id,status};
    });
    const applied=r.sha256?ledger.get(marker(r)):null;
    const status=versions.some(v=>v.status==="Mismatch")?"Mismatch":
      versions.some(v=>v.status==="Missing")?"Missing":r.sha256&&!applied?"Untracked":"Verified";
    return {file:r.file,title:titles.get(r.decision),decision:r.decision,evidence:r.evidence,
      sql:!!r.sha256,applied,status,versions};
  });
  const schema=ledger.get(schemaKey)??null;
  return {checked:new Date().toISOString(),commit:process.env.LEASEFORMS_DEPLOYMENT||null,
    revision:process.env.K_REVISION||null,schema,releases,
    verified:!!schema&&releases.every(r=>r.status==="Verified")};
}

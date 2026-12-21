import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";

const approval=JSON.parse(readFileSync(new URL("./expense-approval.json",import.meta.url),"utf8"));
const hash=text=>createHash("sha256").update(text).digest("hex");

// Operator release only. Caller supplies one transaction and the approving owner.
export async function publishExpenses(db,owner){
  await db.query("LOCK TABLE standard_clause_versions, standard_clause_drafts IN SHARE ROW EXCLUSIVE MODE");
  if(!(await db.query("SELECT 1 FROM standard_clause_owner WHERE account_id=$1",[owner])).rows.length)
    throw Error("Owner required");
  const {versions,cam,evidence}=approval;
  const {rows:[base]}=await db.query("SELECT * FROM standard_clause_versions WHERE id=$1",[cam.parent]);
  if(hash(base.wording)!==cam.before)throw Error("CAM source changed");
  const records=[...versions,{...cam,text:base.wording.replace("three percent (5%)","five percent (5%)")}];
  const {rows}=await db.query(`SELECT id,wording,text_sha256 FROM standard_clause_versions
    LEFT JOIN standard_clause_approvals ON version_id=id WHERE id=ANY($1::text[])`,[records.map(r=>r.id)]);
  for(const r of records){
    const existing=rows.find(row=>row.id===r.id);
    if(hash(r.text)!==r.sha256 || rows.length && (existing?.wording!==r.text||existing.text_sha256!==r.sha256))
      throw Error("Incomplete or changed approval: "+r.id);
  }
  if(rows.length)return "already published";
  if((await db.query("SELECT 1 FROM standard_clause_drafts WHERE base_id=$1",[base.id])).rows.length)
    throw Error("Resolve pending CAM revision first");
  const path="leaseforms.expenses/library.json";
  await db.query("INSERT INTO standard_clause_libraries(path,metadata) VALUES ($1,$2)",[path,JSON.stringify({familyTitle:"Expense recovery"})]);
  const {rows:[{position}]}=await db.query("SELECT max(position)+1 AS position FROM standard_clause_versions WHERE library_path=$1",[base.library_path]);
  for(const [i,r] of records.entries()){
    const variantId=r.id.split("@")[0];
    const metadata=r.parent?{...base.metadata,variantId,parentVersionId:base.id,publishedRevision:new Date().toISOString(),sourceRefs:[]}
      :{variantId,title:r.title,sourceRefs:[]};
    delete metadata.source;
    await db.query(`INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
      VALUES ($1,$2,$3,$4,$5,$6)`,[r.id,r.parent?base.library_path:path,r.parent?position:i,
      r.parent?base.family_id:"leaseforms.expenses",r.text,JSON.stringify(metadata)]);
    await db.query("INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256) VALUES ($1,'owner',$2,$3)",
      [r.id,evidence,r.sha256]);
  }
  await db.query("INSERT INTO standard_clause_publications(version_id,base_id,revision,approver) VALUES ($1,$2,$3,$4)",
    [cam.id,base.id,randomUUID(),owner]);
  return records.map(r=>r.id);
}

import {digest} from "./clauses.mjs";
import {history,seedDecisions} from "./decisions.mjs";
import {publishHvacFilters,publishSharedDamage} from "./hvac-neglect-release.mjs";
import {manifest,marker,read,schemaKey,synchronization} from "./synchronization.mjs";

export function validatePlan(plan=manifest){
  const files=new Set(),ids=new Set();
  for(const entry of plan){
    const {file,sha256,decision,evidence,versions}=entry;
    const d=history.find(d=>d.id===decision);
    if(!/^[a-z0-9-]+-release\.sql$/.test(file)||files.has(file)||digest(read(file))!==sha256||
      d?.outcome!=="Approved"||!d.source.includes("/"+file+" ")||!d.source.endsWith(evidence)||
      !d.items.length||d.items.length!==Object.keys(versions).length||
      d.items.some(id=>ids.has(id)||!/^[a-f0-9]{64}$/.test(versions[id])))throw Error("Invalid release manifest: "+file);
    files.add(file);
    d.items.forEach(id=>ids.add(id));
  }
}

// The caller owns a single transaction. No filesystem discovery or implicit publication.
export async function deployLibrary(db){
  validatePlan();
  const run=sql=>db.exec?db.exec(sql):db.query(sql);
  await db.query("SELECT pg_advisory_xact_lock(721647)");
  const mark=name=>db.query("INSERT INTO standard_clause_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING",[name]);
  const applied=new Set((await db.query("SELECT name FROM standard_clause_migrations")).rows.map(r=>r.name));
  if(!applied.has(schemaKey)){
    await run(read("schema.sql"));
    await mark(schemaKey);
  }
  await seedDecisions(db);
  const {rows:owners}=await db.query("SELECT account_id FROM standard_clause_owner");
  if(owners.length!==1)throw Error("Expected the designated clause owner");
  const owner=owners[0].account_id;
  const superseded=new Map((await db.query("SELECT id,supersedes FROM standard_owner_decisions WHERE supersedes IS NOT NULL")).rows.map(d=>[d.supersedes,d.id]));
  const successors=new Map([["DEC-SHARED-BUILDING-SYSTEMS-TENANT-DAMAGE","DEC-DAMAGE-V2"],
    ["DEC-SHARED-BUILDING-SYSTEMS-TENANT-DAMAGE-PRIORITY","DEC-DAMAGE-PRIORITY-V2"]]);
  const before=await synchronization(db);
  if(before.releases.some(r=>r.status==="Mismatch"))throw Error("Production release mismatch");
  for(const key of applied){
    if(key.startsWith("library:")&&!manifest.some(r=>marker(r)===key))
      throw Error("Published manifest entry removed or changed: "+key);
  }
  const pending=manifest.filter(r=>!applied.has(marker(r)));
  if(pending.length||before.releases.some(r=>!r.sql&&r.status!=="Verified")){
    await db.query("LOCK TABLE standard_clause_versions, standard_clause_drafts IN SHARE ROW EXCLUSIVE MODE");
    for(const decision of ["DEC-DAMAGE-V2","DEC-DAMAGE-PRIORITY-V2","DEC-HVAC-FILTER"]){
      if(superseded.has(decision))throw Error("Reconcile superseded companion "+decision);
    }
    for(const r of pending){
      if(superseded.get(r.decision)!==successors.get(r.decision))throw Error("Review supersession "+r.decision);
      if(r.file==="hvac-responsibility-boundary-release.sql")await publishHvacFilters(db,owner);
      await run(read(r.file));
      await mark(marker(r));
    }
    await publishSharedDamage(db,owner);
    if(!pending.some(r=>r.file==="hvac-responsibility-boundary-release.sql"))
      await publishHvacFilters(db,owner);
  }
  const after=await synchronization(db);
  if(!after.verified)throw Error("Unverified releases "+after.releases.filter(r=>r.status!=="Verified").map(r=>r.file));
  return after;
}

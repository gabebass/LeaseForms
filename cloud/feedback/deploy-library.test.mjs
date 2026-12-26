import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {migrate} from "./migrate.mjs";
import {importR107} from "./import-r107.mjs";
import {rekey} from "./rekey.mjs";
import {read,manifest,synchronization} from "./synchronization.mjs";
import {deployLibrary,validatePlan} from "./deploy-library.mjs";
import {clauseResponse} from "./clauses.mjs";

test("production manifest is atomic, repeatable and verifies stored approvals",async t=>{
  validatePlan();
  assert.throws(()=>validatePlan([{...manifest[0],sha256:"changed"}]));
  assert.throws(()=>validatePlan([...manifest,manifest[0]]));
  const db=new PGlite();
  t.after(()=>db.close());
  await migrate(db);
  await importR107(db);
  await db.exec(read("schema.sql"));
  await rekey(db);
  const owner=randomUUID();
  await db.query("INSERT INTO standard_accounts VALUES ($1,'owner','Test','unused',false)",[owner]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)",[owner]);
  const before=await synchronization(db);
  assert.equal(before.verified,false);
  assert.ok(before.releases.every(r=>r.status==="Missing"));
  await assert.rejects(db.transaction(async tx=>{await deployLibrary(tx);throw Error("simulation");}),/simulation/);
  assert.equal((await synchronization(db)).schema,null);
  for(let i=0;i<2;i++){
    const live=await db.transaction(tx=>deployLibrary(tx));
    assert.ok(live.verified);
    assert.equal(live.releases.filter(r=>r.sql).length,manifest.length);
    assert.equal(live.releases.flatMap(r=>r.versions).length,manifest.reduce((n,r)=>n+Object.keys(r.versions).length,3));
  }
  await clauseResponse(db,"/catalog");
  await db.query("DELETE FROM standard_clause_migrations WHERE name LIKE 'library:breach-%'");
  assert.equal((await synchronization(db)).releases.find(r=>r.file==="breach-release.sql").status,"Untracked");
  await db.transaction(tx=>deployLibrary(tx));
  const changed={query:async(sql,args)=>{
    const result=await db.query(sql,args);
    if(sql.includes("v.wording"))result.rows[0].wording+="!";
    return result;
  }};
  assert.equal((await synchronization(changed)).verified,false);
});

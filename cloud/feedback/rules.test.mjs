import { migrate } from "./migrate.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { administer, editorSession } from "./admin.mjs";
import { ruleSnapshot, ruleHash, validRule } from "./rules.mjs";

const schema = readFileSync(new URL("./schema.sql",import.meta.url),"utf8");
const baseline = JSON.parse(readFileSync(new URL("../../tests/fixtures/hvac-rules-v1.json",import.meta.url)));
test("rule validation rejects invalid inputs and unsupported operators", () => {
  for (const {definition,sha256} of baseline) {
    assert.equal(validRule(definition),true);
    assert.equal(ruleHash(definition),sha256);
  }
  const base=baseline[0].definition;
  for(const when of [{},{present:1},{x:true},{present:[]},{method:"invalid"},{service:{eval:true}}])
    assert.ok(!validRule({...base,when}));
  for(const change of [{require:null},{message:" "},{severity:"ignore"},{operator:"custom"}])
    assert.ok(!validRule({...base,...change}));
});

test("SQL rule approvals preserve pins and reject unauthorized, stale and changed drafts",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await migrate(db);
  await db.exec(schema);
  const owner=randomUUID(),other=randomUUID();
  for (const id of [owner,other])
    await db.query("INSERT INTO standard_accounts VALUES ($1,$2,'Test','unused',true)", [id,id]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)",[owner]);
  const grant=await editorSession(db,owner);
  const call = data => db.transaction(tx=>administer(tx,{action:"rules",actor:"account:"+owner,grant,...data}));
  assert.equal((await call({op:"list",actor:"account:"+other})).status,403);
  assert.equal((await call({op:"list",grant:"bad"})).status,403);
  const original=await ruleSnapshot(db);
  assert.deepEqual(JSON.parse(JSON.stringify(original)),baseline.slice().sort((a,b)=>a.id<b.id?-1:1));
  const base=original[0];
  const definition={...base.definition,message:"Review the tenant’s HVAC allocation."};
  const save={op:"save",baseId:base.id,baseHash:base.sha256,revision:null,definition};
  assert.equal((await call({...save,definition:{...definition,when:{bad:true}}})).status,422);
  const saved=await call(save);
  assert.equal(saved.status,200);
  assert.deepEqual(await ruleSnapshot(db),original);
  const revision=saved.data.drafts[0].revision;
  assert.equal((await call(save)).status,409);
  const approve={...save,op:"approve",revision};
  assert.equal((await call({...approve,definition:{...definition,message:"Unseen"}})).status,409);
  assert.equal((await call({...approve,baseHash:"wrong"})).status,409);
  const updated=await call({...save,revision,definition:{...definition,severity:"review"}});
  assert.equal((await call(approve)).status,409);
  assert.equal((await call({...save,op:"discard",revision:updated.data.drafts[0].revision})).data.drafts.length,0);
  const current=(await call(save)).data.drafts[0];
  const published=await call({...approve,revision:current.revision});
  assert.equal(published.data.drafts.length,0);
  assert.equal(published.data.versions[1].approver,owner);
  assert.equal(published.data.versions[1].evidence,"publication:"+current.revision);
  assert.equal((await call(save)).status,409);
  await db.exec(schema);
  const versions=await ruleSnapshot(db);
  assert.equal(versions.length,14);
  assert.deepEqual(versions[0],base);
  assert.equal(versions[1].assemblyRoot,base.id);
  assert.equal(versions[1].sha256,ruleHash(definition));
  assert.equal((await ruleSnapshot(db,true))[0].id,versions[1].id);
  await assert.rejects(db.query("UPDATE standard_rule_versions SET definition='{}'"),/cannot be changed/);
  await db.query("DELETE FROM standard_clause_owner");
  assert.equal((await call({op:"list"})).status,403);
  for(const table of ["standard_rule_versions","standard_rule_drafts"]){
    const {rows}=await db.query("SELECT bool_and(has_table_privilege('postgres',$1::text,p)) AS ok FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p",[table]);
    assert.equal(rows[0].ok,true);
  }
});

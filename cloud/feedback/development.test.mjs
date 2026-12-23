import { migrate } from "./migrate.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { administer, editorSession } from "./admin.mjs";


const schema = readFileSync(new URL("./schema.sql",import.meta.url),"utf8");
test("owner tracking across the taxonomy is separate from published coverage",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await migrate(db);
  await (await import("./import-r107.mjs")).importR107(db);
  await db.exec(schema);
  await (await import("./rekey.mjs")).rekey(db);
  await (await import("./visibility.mjs")).migrateVisibility(db);
  await (await import("./fields.mjs")).migrateFields(db);
  await (await import("./field-groups.mjs")).migrateGroups(db);
  const owner=randomUUID();
  await db.query("INSERT INTO standard_accounts VALUES ($1,$2,'Test','unused',true)",[owner,owner]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)",[owner]);
  const grant=await editorSession(db,owner);
  const call=data=>db.transaction(tx=>administer(tx,{action:"development",actor:"account:"+owner,grant,...data}));

  assert.equal((await call({op:"list",grant:"bad"})).status,403);
  const data=(await call({op:"list"})).data;
  const topics=data.families.flatMap(f=>f.topics);
  assert.equal(data.families.length,22);
  assert.equal(topics.length,108);
  assert.equal(new Set(topics.map(t=>t.id)).size,topics.length);
  const {classification,elementTopics,ruleSubject,templateFamilies}=await import("./taxonomy.mjs");
  const moved={
    "security-deposit":"rent.deposit-terms",
    "miscellaneous.jury-trial-waiver":"defaults.jury-trial-waiver",
    "execution.execution-and-landlord-signatures":"parties.landlord-signatures",
    "execution.tenant-signatures":"parties.tenant-signatures",
    "execution.preparer-identification":"general.document-preparation",
    "miscellaneous.representation-and-conflict-waiver":"general.representation-and-conflicts",
    "miscellaneous.counterparts":"general.counterparts"
  };
  for(const [stem,key] of Object.entries(moved)){
    const id="leaseforms."+stem+"@1",topicId="leaseforms."+key;
    assert.equal(classification(id).topicId,topicId);
    assert.equal(elementTopics([id])[0].topicId,topicId);
    assert.ok(templateFamilies("lease").flatMap(f=>f.topics).some(t=>t.id===topicId));
    assert.ok(topics.find(t=>t.id===topicId).records[0].length);
  }
  assert.equal(ruleSubject({family:"Execution and Authority",topic:"Signatures"}).family,"Parties and Agreement");
  assert.equal(ruleSubject({family:"Execution",topic:"Counterparts"}).family,"General Provisions");
  assert.equal(ruleSubject({family:"Security Deposits",topic:"Deposit Terms"}).family,"Rent, Payments and Deposits");
  assert.equal(ruleSubject({family:"Dispute Resolution",topic:"Jury Trial Waiver"}).family,"Defaults, Remedies and Dispute Resolution");
  assert.ok(data.families.some(f=>f.id==="leaseforms.surrender"));
  const topic="leaseforms.maintenance.hvac";
  const hvac=topics.find(t=>t.id===topic);
  assert.equal(hvac.records[2].length,13);
  assert.ok(hvac.records[0].length&&hvac.records[3].length);
  assert.ok(topics.some(t=>t.records[1].length));
  assert.deepEqual(hvac.progress,Array(4).fill("Not reviewed"));
  const save={op:"save",topic,revision:0,progress:["Inventoried","Proposed","Owner review","Not applicable"],evidence:"Example exclusion",decision:"Check service"};
  assert.equal((await call({...save,topic:"unknown"})).status,422);
  assert.equal((await call({...save,evidence:""})).status,422);
  assert.equal((await call({...save,progress:Array(4).fill("Complete")})).status,422);
  assert.equal((await call(save)).status,200);
  assert.equal((await call(save)).status,409);
  assert.equal((await call({...save,revision:1,decision:"",progress:Array(4).fill("Complete")})).status,200);
  await db.exec(schema);
  const saved=(await call({op:"list"})).data.families.flatMap(f=>f.topics);
  assert.equal(saved.find(t=>t.id===topic).revision,2);
  assert.equal(saved.filter(t=>t.revision).length,1);
  for(const old of ["execution.signatures","security-deposit.deposit-terms"]){
    await db.query("INSERT INTO standard_topic_progress(topic,revision,stages,evidence,decision,editor) VALUES($1,2,$2,'Prior work','',$3)",
      ["leaseforms."+old,JSON.stringify(Array(4).fill("Complete")),owner]);
  }
  await db.exec(schema);
  await db.exec(schema);
  const after=(await call({op:"list"})).data.families.flatMap(f=>f.topics);
  assert.equal(after.find(t=>t.id==="leaseforms.rent.deposit-terms").progress[0],"Complete");
  for(const side of ["tenant","landlord"]){
    const record=after.find(t=>t.id==="leaseforms.parties."+side+"-signatures");
    assert.equal(record.progress[0],"Owner review");
    assert.ok(record.decision);
    assert.equal(record.evidence,"Prior work");
  }
  assert.equal((await db.query("SELECT bool_and(has_table_privilege('postgres','standard_topic_progress',p)) AS ok FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p")).rows[0].ok,true);
});

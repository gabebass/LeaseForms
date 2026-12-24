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
  const screens=(await call({op:"list"})).data.applicability;
  assert.equal(screens.length,1);
  assert.equal(screens[0].definition.term,"leaseforms.term.shared-building-systems@1");
  assert.deepEqual(screens[0].definition.anyOf.map(q=>q.key),["multiplePremises","commonAreas","sharedInfrastructure"]);
  assert.equal(screens[0].definition.confirm.key,"confirmedSystems");
  await assert.rejects(db.query("DELETE FROM standard_applicability_rules"),/cannot be changed/);
  assert.deepEqual(JSON.parse(JSON.stringify(original)),baseline.slice().sort((a,b)=>a.id<b.id?-1:1));
  const base=original[0];
  const definition={...base.definition,message:"Review the tenantÃ¢â‚¬â„¢s HVAC allocation."};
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
  for(const table of ["standard_rule_versions","standard_rule_drafts","standard_library_rules","standard_applicability_rules"]){
    const {rows}=await db.query("SELECT bool_and(has_table_privilege('postgres',$1::text,p)) AS ok FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p",[table]);
    assert.equal(rows[0].ok,true);
  }
});

test("transaction rules publish across topics without entering HVAC snapshots",async t=>{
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
  const call=data=>db.transaction(tx=>administer(tx,{action:"rules",actor:"account:"+owner,grant,...data}));
  const before=await ruleSnapshot(db);
  const {families,elements}= (await call({op:"list"})).data;
  assert.ok(families.includes("Maintenance, Repairs and Services")&&families.includes("Rent, Payments and Deposits"));
  assert.ok(families.includes("Utilities and Telecommunications"));
  assert.ok(!families.some(f=>/^(Building services|Janitorial services and pest control|Maintenance and Repairs)$/i.test(f)));
  const catalog=await (await import("./clauses.mjs")).clauseResponse(db,"/catalog");
  const rights="Options and Preferential Rights";
  const topics=["Renewal and Extension","Purchase","First Refusal"];
  assert.equal(families.filter(f=>f===rights).length,1);
  assert.ok(!families.some(f=>["Option to extend","Option to purchase","Right of first refusal"].includes(f)));
  assert.deepEqual((await call({op:"list"})).data.topicsByFamily[rights],topics);
  const grouped=catalog.filter(g=>g.family===rights);
  assert.equal(grouped.length,3);
  for(const [index,key] of ["extension","purchase-option","first-refusal"].entries()){
    const item=grouped.find(g=>g.versions.some(v=>v.id==="leaseforms."+key+"@1"));
    assert.equal(item.familyId,"leaseforms.options-and-preferential-rights");
    assert.deepEqual(item.topics,[topics[index]]);
  }
  const care=catalog.find(g=>g.versions.some(v=>v.id==="leaseforms.janitorial-pest@1"));
  assert.equal(care.family,"Maintenance, Repairs and Services");
  assert.equal(care.familyId,"leaseforms.maintenance");
  assert.deepEqual(care.topics,["Janitorial Services","Pest Control"]);
  assert.equal(catalog.filter(g=>g.family==="Utilities and Telecommunications").length,4);
  assert.equal(families.length,22);
  assert.deepEqual([...new Set(catalog.map(g=>g.family))].sort(),families);
  assert.deepEqual(catalog.filter(g=>!g.topicId).map(g=>g.slug),[]);
  const premium=catalog.find(g=>g.versions.some(v=>v.id==="leaseforms.property-insurance@1"));
  assert.equal(premium.family,"Insurance, Indemnity and Liability");
  assert.equal(premium.relatedTopics[0].topic,"Insurance Premiums");
  assert.equal(catalog.filter(g=>g.versions.some(v=>v.id.startsWith("leaseforms.miscellaneous."))).length,30);
  const key=Object.keys(elements).find(k=>elements[k].spec[0]===true);
  assert.ok(key);
  const scope={family:"Rent, Payments and Deposits",topic:"Base Rent",name:"Check election"};
  const definition={when:{[key]:true},require:null,severity:"review",message:"Confirm election."};
  const root="leaseforms.rule.library."+randomUUID()+"@1";
  const save={library:true,op:"save",root,revision:null,baseHash:"",scope,definition};
  assert.equal((await call({...save,grant:"bad"})).status,403);
  assert.equal((await call({...save,definition:{...definition,when:{present:true}}})).status,422);
  assert.equal((await call({...save,definition:{...definition,when:{[key]:"true"}}})).status,422);
  assert.equal((await call({...save,scope:{...scope,topic:"HVAC"}})).status,422);
  const draft=(await call(save)).data.drafts[0];
  assert.equal((await call(save)).status,409);
  const approve={...save,op:"approve",revision:draft.revision};
  assert.equal((await call({...approve,scope:{...scope,name:"Changed"}})).status,409);
  const published=(await call(approve)).data;
  assert.equal(published.drafts.length,0);
  const first=published.versions.at(-1);
  assert.deepEqual(first.scope,scope);
  assert.deepEqual(first.bindings[key],elements[key]);
  const another={...save,root:"leaseforms.rule.library."+randomUUID()+"@1"};
  assert.equal((await call(another)).status,409);
  const trial={...another,scope:{...scope,topic:"Proration"}};
  const saved=(await call(trial)).data.drafts[0];
  assert.equal((await call({...trial,op:"discard",revision:saved.revision})).data.drafts.length,0);
  const next={...save,baseHash:first.sha256,scope:{...scope,family:"Options and Preferential Rights",topic:"Renewal and Extension"}};
  const second=(await call(next)).data.drafts[0];
  assert.equal((await call({...next,op:"approve",revision:second.revision})).data.versions.at(-1).number,2);
  await db.exec(schema);
  assert.deepEqual(await ruleSnapshot(db),before);
  assert.equal((await call({op:"list"})).data.versions.length,15);
  await assert.rejects(db.query("DELETE FROM standard_library_rules"),/cannot be changed/);
});

import { leases } from "./leases.mjs";
import { migrateQuestions } from "./question-library.mjs";
import { interviewSnapshot } from "./interview.mjs";
import { prepareInterview, interviewView } from "../../standard/interview.mjs";
import { migrateGroups } from "./field-groups.mjs";
import { migrateFields } from "./fields.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { importR107 } from "./import-r107.mjs";
import { rekey } from "./rekey.mjs";
import { migrateVisibility } from "./visibility.mjs";
import { migrate } from "./migrate.mjs";
import { clauseResponse } from "./clauses.mjs";
import { administer, editorSession } from "./admin.mjs";

test("owner-only drafting, exact approval, audit, and pinned assembly", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db);
  await importR107(db);
  await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  await rekey(db);
  await migrateVisibility(db);
  await migrateFields(db);
  await migrateGroups(db);
  assert.equal((await migrateQuestions(db,true)).questions,127);
  assert.equal((await migrateQuestions(db)).resolved,210);
  assert.equal((await migrateQuestions(db)).created,false);
  const owner = randomUUID(), other = randomUUID();
  for (const id of [owner, other])
    await db.query("INSERT INTO standard_accounts VALUES ($1,$2,'Test','unused',true)", [id, id]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)", [owner]);
  assert.equal(await editorSession(db, other), undefined);
  const grant = await editorSession(db, owner);
  const call = data => db.transaction(tx => administer(tx, { grant, actor: "account:" + owner, ...data }));
  assert.equal((await call({action:"list", actor:"account:"+other})).status, 403);
  assert.equal((await call({action:"list", grant:"invalid"})).status, 403);
  const layoutSubjects=(await call({action:"fields"})).data.fields.versions;
  const cleaning=layoutSubjects.find(v=>v.id==="Party Responsible for Janitorial Services");
  assert.deepEqual(cleaning.subjects.map(s=>s.topic),["Janitorial Services","Pest Control"]);
  const original = await clauseResponse(db, "/catalog");
  const before = await clauseResponse(db, "/clauses");
  for (const group of original) {
    for (const v of group.versions) {
      const save = {action:"save", baseId:v.id, revision:null, original:v.text, text:v.text+" Revised."};
      assert.equal((await call({...save, text:"Invalid {unknown}"})).status,422);
      if (v.text.includes("\u00ab"))
        assert.equal((await call({...save, text:v.text.replace("\u00ab", "")})).status,422);
      const draft = await call(save);
      assert.equal(draft.status,200);
      assert.equal((await call(save)).status,409);
      const updated = await call({...save, revision:draft.data.revision, text:save.text+" Again."});
      const approve = {...save,action:"approve",revision:draft.data.revision};
      assert.equal((await call(approve)).status,409);
      assert.equal((await call({...approve, revision:updated.data.revision})).status,409);
      const request = {...approve,revision:updated.data.revision,text:updated.data.text};
      const published = await call(request);
      assert.equal(published.status,200);
      assert.equal((await call(request)).status,409);
      const catalog = await clauseResponse(db, "/catalog");
      const result = catalog.find(g => g.slug === group.slug).versions;
      const revision=result.find(r=>r.id===published.data.id);
      assert.equal(revision.status,"approved");
      assert.equal(revision.assemblyRoot,v.assemblyRoot);
      if(v.retired){
        assert.equal(revision.retired,true);
        assert.equal(revision.current,false);
        assert.equal(result[0].current,true);
        assert.ok(!result[0].retired);
      }else assert.equal(result[0].id,published.data.id);
      assert.equal(result[0].status,"approved");
      assert.equal(result.find(r => r.id===v.id).text,v.text);
    }
  }
  const key = "operating-expenses/operating-expense-library.json";
  const expenses = (await clauseResponse(db,"/clauses"))[key];
  assert.deepEqual(expenses.version, before[key].version);
  assert.equal(expenses.revisions[0].assemblyRoot, expenses.version.id);
  for (const group of await clauseResponse(db, "/catalog")) {
    for (const version of group.versions.filter(v => v.publishedAt)) {
      assert.ok(group.versions.some(v => !v.publishedAt && v.id === version.assemblyRoot));
    }
  }
  const state = await call({action:"list"});
  assert.equal(state.data.drafts.length,0);
  assert.equal(state.data.history.length,original.flatMap(g => g.versions).length);
  const base = original.find(g => g.slug === "leaseforms-preamble").versions[0];
  const questions = structuredClone(base.hotdocs.visibility);
  questions.prompts = { "Matter Number": { label: "File number", help: "Use the reference on the file." } };
  questions.when["Matter Number"] = [{ "Lessor Type": "Individual" }];
  const save = { action: "save", baseId: base.id, original: base.text, text: base.text, revision: null, questions };
  for (const invalid of [
    { ...questions, elections: [] },
    { ...questions, when: { ...questions.when, "Lessor Type": [{ "Lessor Marital Status": "Single" }] } },
    { ...questions, when: { ...questions.when, "Matter Number": [{ "Lessor Type": "Unknown" }] } },
    { ...questions, prompts: { unknown: { label: "New", help: "" } } },
  ]) assert.equal((await call({ ...save, questions: invalid })).status, 422);
  const draft = await call(save);
  assert.equal(draft.status, 200);
  assert.deepEqual((await call({ action: "list" })).data.drafts[0].questions, questions);
  const approve = { ...save, action: "approve", revision: draft.data.revision };
  assert.equal((await call({ ...approve, questions: base.hotdocs.visibility })).status, 409);
  assert.equal((await call({ ...approve, questions: null })).status, 409);
  const publication = await call(approve);
  assert.equal(publication.status, 200);
  const versions = (await clauseResponse(db, "/catalog")).find(g => g.slug === "leaseforms-preamble").versions;
  assert.equal(versions[0].text, base.text);
  assert.deepEqual(versions[0].hotdocs.visibility, questions);
  assert.deepEqual(versions.find(v => v.id === base.id).hotdocs, base.hotdocs);
  assert.equal((await call({ action: "questions", actor: "account:"+other })).status,403);
  const get = async id => (await call({action:"questions"})).data.library.find(q => q.id === id);
  const shared = await get("Matter Number");
  assert.ok(shared.uses.some(u=>u.override));
  const savePrompt = {action:"saveQuestion",id:shared.id,fieldRevision:1,revision:1,token:null,
    label:"Case number",help:"See the file."};
  assert.equal((await call({...savePrompt,label:" "})).status,422);
  assert.equal((await call(savePrompt)).status,200);
  assert.equal((await call(savePrompt)).status,409);
  const current = await get(shared.id);
  const approvePrompt = {...savePrompt, action:"approveQuestion", token:current.draft.token,uses:current.uses};
  const snapshots = async () => (await clauseResponse(db, "/catalog")).find(g => g.slug === "leaseforms-preamble").versions;
  assert.equal((await snapshots())[0].hotdocs.shared[shared.id].label,shared.id);
  assert.equal((await call({...approvePrompt, label:"Changed"})).status,409);
  assert.equal((await call({...approvePrompt, uses:[]})).status,409);
  assert.equal((await call(approvePrompt)).status,200);
  assert.equal((await call(approvePrompt)).status,409);
  assert.equal((await get(shared.id)).history.length,2);
  const latest = await snapshots();
  assert.equal(latest[0].hotdocs.visibility.prompts[shared.id].label,"File number");
  assert.equal(latest[0].hotdocs.shared["Lessor Information"].fieldId,"Lessors");
  assert.ok(latest.every(v=>v.hotdocs.shared[shared.id].label==="Case number"));
  await assert.rejects(db.query("UPDATE standard_question_versions SET label='Change'"),/revision/);
  assert.equal((await call({action:"fields",actor:"account:"+other})).status,403);
  const readFields = async () => (await call({action:"fields"})).data.fields;
  const originalFields = await readFields();
  const model = structuredClone(originalFields.published);
  const change = {action:"saveFields",token:null,model,base:originalFields.fingerprint};
  assert.equal((await call(change)).status,422);
  const prior = prepareInterview(await interviewSnapshot(db));
  const initials = model.fields.find(f=>f.id==="Attorney Initials");
  assert.equal(initials.elementKind,"fact");
  initials.elementKind="unknown";
  assert.equal((await call(change)).status,422);
  initials.elementKind="dealTerm";
  initials.inclusion="invalid";
  assert.equal((await call(change)).status,422);
  initials.inclusion="never";
  initials.answerSource="invalid";
  assert.equal((await call(change)).status,422);
  initials.answerSource="profile";
  model.fields.find(f=>f.id==="Date Signed").answerSource="ai";
  const transaction = model.groups.find(g=>g.id==="transaction");
  transaction.parent="transaction";
  assert.equal((await call(change)).status,422);
  transaction.parent=null;
  const entity = model.groups.find(g=>g.id==="landlords.entity");
  entity.expected="Impossible";
  assert.equal((await call(change)).status,422);
  entity.expected="Entity";
  model.fields.push({id:"File reference",elementKind:"fact",type:"text",options:[],inclusion:"always",answerSource:"calculated"});
  model.groups.push({id:"references",label:"References",parent:"transaction",repeatable:false,
    repeat:null,condition:"Preparer is Attorney",expected:true,fields:["File reference"]});
  const matter = model.fields.find(f=>f.id==="Matter Number");
  matter.type="multipleChoice";
  matter.options=["A","B"];
  transaction.label="File details";
  const saved = await call(change);
  assert.equal(saved.status,200);
  assert.equal((await call(change)).status,409);
  const token = saved.data.fields.draft.token;
  const approval = {...change,action:"approveFields",token};
  assert.equal((await interviewSnapshot(db)).layout,prior.layout);
  initials.inclusion="always";
  assert.equal((await call(approval)).status,409);
  initials.inclusion="never";
  assert.equal((await call({...approval,base:"stale"})).status,409);
  transaction.label="Different";
  assert.equal((await call(approval)).status,409);
  transaction.label="File details";
  const result = await call(approval);
  assert.equal(result.status,200);
  const updated = result.data.fields;
  assert.equal(updated.layout,"lease@2");
  assert.equal(updated.draft,null);
  assert.equal(updated.published.fields.find(f=>f.id===initials.id).inclusion,"never");
  assert.equal(updated.versions.find(f=>f.id===initials.id).revision,1);
  const spec = prepareInterview(await interviewSnapshot(db));
  const kindOf = s=>s.groups.flatMap(g=>g.fields).find(f=>f.id===initials.id).elementKind;
  assert.equal(kindOf(prior),"fact");
  assert.equal(kindOf(spec),"dealTerm");
  assert.equal(updated.history[0].kinds[initials.id],"dealTerm");
  const sourceOf = (s,id)=>s.groups.flatMap(g=>g.fields).find(f=>f.id===id)?.answerSource;
  assert.equal(sourceOf(prior,initials.id),undefined);
  assert.equal(sourceOf(spec,initials.id),"profile");
  assert.equal(sourceOf(spec,"Date Signed"),"ai");
  assert.equal(sourceOf(spec,"File reference"),"calculated");
  assert.equal(updated.history[0].sources[initials.id],"profile");
  const inputs = {"Attorney Initials":"AB","Preparer is Attorney":true,"File reference":"123"};
  assert.equal(interviewView(prior,{"Attorney Initials":"AB"}).answers["Attorney Initials"],"AB");
  assert.equal(interviewView(spec,inputs).answers["Attorney Initials"],undefined);
  assert.equal(interviewView(spec,inputs,{evidenced:true}).answers["Attorney Initials"],"AB");
  assert.equal(interviewView(spec,inputs).answers["File reference"],"123");
  assert.equal(interviewView(spec,{...inputs,"Preparer is Attorney":false}).answers["File reference"],undefined);
  const sharedFile = await get("File reference");
  const fileDraft = {action:"saveQuestion",id:sharedFile.id,fieldRevision:1,revision:1,token:null,
    label:"Client reference",help:"Use the file number."};
  await call(fileDraft);
  const fileToken = (await get(sharedFile.id)).draft.token;
  assert.equal((await call({...fileDraft,action:"approveQuestion",token:fileToken,uses:[]})).status,200);
  const refreshed = prepareInterview(await interviewSnapshot(db));
  const fileQuestion = interviewView(refreshed,inputs).sections.find(g=>g.id==="transaction")
    .instances[0].subgroups.find(g=>g.id==="references").instances[0].questions[0];
  assert.equal(fileQuestion.label,"Client reference");
  assert.equal(fileQuestion.help,fileDraft.help);
  assert.deepEqual(fileQuestion.uses,[]);
  assert.equal(updated.versions.find(f=>f.id===matter.id).label,"Case number");
  assert.equal(updated.versions.find(f=>f.id===matter.id).revision,2);
  assert.equal(updated.versions.find(f=>f.id===matter.id).uses.length,0);
  assert.deepEqual(await snapshots(),latest);
  assert.equal((await call(approval)).status,409);
  assert.equal((await db.query("SELECT * FROM standard_active_groups('lease@2',$1) WHERE group_id='references'",
    [JSON.stringify({"Preparer is Attorney":true})])).rows.length,1);
  assert.equal((await migrateGroups(db)).fields,127);
  const undo = structuredClone(updated.published);
  undo.groups[0].label="Private";
  assert.equal((await call({...change,base:updated.fingerprint,model:undo})).status,409);
  const {fingerprint:freshBase, published:freshModel} = await readFields();
  const next = await call({...change,base:freshBase,model:undo});
  assert.equal((await call({action:"discardFields",base:freshBase,token:next.data.fields.draft.token})).data.fields.draft,null);
  const automatic = structuredClone(freshModel);
  for (const f of automatic.fields) { delete f.inclusion; delete f.answerSource; }
  const revert = await call({...change,base:freshBase,model:automatic});
  const reset = await call({action:"approveFields",base:freshBase,model:automatic,token:revert.data.fields.draft.token});
  assert.equal(reset.status,200);
  assert.equal(reset.data.fields.layout,"lease@3");
  assert.equal(reset.data.fields.versions.length,updated.versions.length);
  const reverted = prepareInterview(await interviewSnapshot(db));
  assert.equal(sourceOf(reverted,initials.id),undefined);
  assert.equal(sourceOf(spec,initials.id),"profile");
  assert.equal(interviewView(reverted,inputs).answers["File reference"],undefined);
  assert.equal(interviewView(reverted,inputs).answers["Attorney Initials"],"AB");
  assert.equal(interviewView(spec,inputs).answers["File reference"],"123");
  // A published rule changes future snapshots, never an existing private lease.
  const privateLease = props => leases(db,{owner:"account:"+owner,...props});
  const firstLease = await privateLease({operation:"create",title:"Before rule update"});
  const openFirst = async () => (await privateLease({operation:"open",id:firstLease.data.id})).data.snapshot.rules;
  const beforeRules = await openFirst();
  assert.equal(beforeRules.length,13);
  const rule = beforeRules[0];
  const editRule = {action:"rules",baseId:rule.id,baseHash:rule.sha256,
    definition:{...rule.definition,message:"Confirm changed equipment terms."}};
  const pendingRule = await call({...editRule,op:"save",revision:null});
  assert.equal((await interviewSnapshot(db)).rules[0].id,rule.id);
  assert.equal((await call({...editRule,op:"approve",revision:pendingRule.data.drafts[0].revision})).status,200);
  const nextRules = (await interviewSnapshot(db)).rules;
  assert.equal(nextRules.length,beforeRules.length);
  assert.equal(nextRules[0].id,rule.id.replace("@1","@2"));
  assert.deepEqual(await openFirst(),beforeRules);
  await db.exec("DELETE FROM standard_clause_owner");
  assert.equal((await call({action:"list"})).status,403);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { importR107 } from "./import-r107.mjs";
import { rekey } from "./rekey.mjs";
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
  const owner = randomUUID(), other = randomUUID();
  for (const id of [owner, other])
    await db.query("INSERT INTO standard_accounts VALUES ($1,$2,'Test','unused',true)", [id, id]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)", [owner]);
  assert.equal(await editorSession(db, other), undefined);
  const grant = await editorSession(db, owner);
  const call = data => db.transaction(tx => administer(tx, { grant, actor: "account:" + owner, ...data }));
  assert.equal((await call({action:"list", actor:"account:"+other})).status, 403);
  assert.equal((await call({action:"list", grant:"invalid"})).status, 403);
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
      assert.equal(result[0].id,published.data.id);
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
  await db.exec("DELETE FROM standard_clause_owner");
  assert.equal((await call({action:"list"})).status,403);
});

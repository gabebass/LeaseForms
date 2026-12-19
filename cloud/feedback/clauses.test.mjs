import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "./migrate.mjs";
import { clauseResponse } from "./clauses.mjs";

test("migration preserves SQL edits and both readers reject stale approval", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  assert.equal(await migrate(db), true);
  const id = "r107.security-deposit@source-1";
  const web = async () => (await clauseResponse(db, "/catalog")).flatMap(g => g.versions).find(v => v.id === id);
  const assembly = async () => (await clauseResponse(db, "/clauses"))["security-deposit/library.json"].versions[0];
  assert.equal((await web()).status, "approved");
  assert.equal((await assembly()).status, "approved");
  await db.query("UPDATE standard_clause_versions SET wording=$1 WHERE id=$2", ["SQL test only", id]);
  assert.equal(await migrate(db), false);
  for (const version of [await web(), await assembly()]) {
    assert.equal(version.text, "SQL test only");
    assert.equal(version.status, "draft");
    assert.equal(version.approvalRef, undefined);
  }
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "./migrate.mjs";
import { clauseResponse } from "./clauses.mjs";
import { publishHvacNeglect, publishHvacDeadline } from "./hvac-neglect-release.mjs";

test("approved HVAC neglect revisions preserve the prior versions and apply credits", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db);
  await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const owner = randomUUID();
  await db.query("INSERT INTO standard_accounts VALUES ($1,'owner','Test','unused',false)", [owner]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)", [owner]);

  const before = await clauseResponse(db, "/catalog");
  const ids = await db.transaction(tx => publishHvacNeglect(tx, owner));
  assert.deepEqual(await db.transaction(tx => publishHvacNeglect(tx, owner)), ids);
  const after = await clauseResponse(db, "/catalog");
  for (const [slug, id, credit, balance] of [
    ["direct-reimbursement", ids[0], "$1,200", "$22,800"],
    ["operating-expense-recovery", ids[1], "$300", "$23,700"],
  ]) {
    const prior = before.find(group => group.slug === slug);
    const current = after.find(group => group.slug === slug);
    const [revision, ...history] = current.versions;
    assert.equal(revision.id, id);
    assert.equal(revision.status, "approved");
    assert.equal(revision.assemblyRoot, prior.versions[0].id);
    assert.deepEqual(history, prior.versions.map(version => ({ ...version, current: false })));
    assert.match(revision.preview, /credit against that amount all installments Tenant has already paid/);
    assert.ok(current.explanation.includes(credit));
    assert.ok(current.explanation.includes(balance));
    if (slug === "operating-expense-recovery")
      assert.match(revision.preview, /remove the cost from Operating Expenses/);
  }

  const deadlines = await db.transaction(tx => publishHvacDeadline(tx, owner));
  assert.deepEqual(deadlines, [
    "leaseforms.maintenance.direct-capital-recovery@5",
    "leaseforms.maintenance.expense-pool-capital-recovery@4",
  ]);
  const published = await clauseResponse(db, "/catalog");
  for (const [slug, id, balance] of [
    ["direct-reimbursement", deadlines[0], "$22,800"],
    ["operating-expense-recovery", deadlines[1], "$23,700"],
  ]) {
    const prior = after.find(group => group.slug === slug);
    const current = published.find(group => group.slug === slug);
    const [revision, ...history] = current.versions;
    assert.equal(revision.id, id);
    assert.equal(revision.status, "approved");
    assert.equal(revision.assemblyRoot, prior.versions[0].assemblyRoot);
    assert.deepEqual(history, prior.versions.map(version => ({ ...version, current: false })));
    assert.match(revision.preview, /within thirty \(30\) days after receiving a copy of the replacement invoice/);
    assert.match(revision.preview, /all installments Tenant has already paid for the same replacement/);
    assert.ok(current.explanation.includes(balance + " balance in this example is due July 1"));
  }
});

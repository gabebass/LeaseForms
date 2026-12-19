import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { catalog } from "../scripts/catalog.mjs";

test("new folders, single records, and numeric revisions are discovered", t => {
  const dir = mkdtempSync(join(tmpdir(), "leaseforms-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const folder = join(dir, "test-family");
  mkdirSync(folder);
  const record = n => ({ id: "test.option@" + n, familyId: "test", text: "Example {unknown}", status: "draft" });
  writeFileSync(join(folder, "one.json"), JSON.stringify({ version: record(2) }));
  writeFileSync(join(folder, "two.json"), JSON.stringify({ versions: [record(10), record(1)] }));
  const [group] = catalog(dir);
  assert.equal(group.family, "Test family");
  assert.deepEqual(group.versions.map(v => v.number), ["10", "2", "1"]);
  assert.equal(group.versions[0].previewBasis, "template");
  writeFileSync(join(folder, "duplicate.json"), JSON.stringify({ version: record(2) }));
  assert.throws(() => catalog(dir), /duplicate/);
});

test("legacy URLs and the deposit sample remain accessible", () => {
  const groups = catalog();
  for (const slug of ["direct-reimbursement", "operating-expense-recovery", "replacement-responsibility"]) {
    assert.ok(groups.some(g => g.slug === slug));
  }
  const deposit = groups.find(g => g.slug === "r107-security-deposit");
  assert.match(deposit.versions[0].preview, /Ten Thousand/);
});

test("tenant system headings use one UTF-8 middle dot", () => {
  const names = catalog().map(group => group.title);
  for (const kind of ["single", "multi"]) {
    assert.ok(names.includes("Tenant systems \u00b7 " + kind + "-tenant"));
  }
});

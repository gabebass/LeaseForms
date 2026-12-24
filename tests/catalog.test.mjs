import { buildCatalog } from "../cloud/feedback/catalog.mjs";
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

test("titles stay distinct across families and versions share one heading", () => {
  const make = (id, title) => ({ id, title, familyId: "example", text: "Example", status: "approved" });
  const groups = buildCatalog({
    "one/a.json": {versions:[make("a@1","Rent"),make("a@2","Rent"),make("b@1"," rent ")]},
    "two/a.json": {version:make("c@1","RENT")},
  }, {});
  assert.equal(groups.length,3);
  assert.equal(new Set(groups.map(g => g.title.trim().toLowerCase())).size,3);
  assert.equal(groups.find(g => g.slug === "a").versions.length,2);
});

test("fixed-month pool recovery stays historical even after a newer revision", () => {
  const base = "leaseforms.maintenance.expense-pool-capital-recovery@";
  const versions = [1,2,3,4,5].map(n => ({
    id:base+n, status:"approved", text:"Example", publishedRevision:String(n),
    assemblyRoot:base+(n===1 || n===5 ? 1 : 2)
  }));
  const pool = rows => buildCatalog({"maintenance/test.json":{versions:rows}}, {})[0].versions;
  assert.deepEqual(pool(versions).filter(v=>v.current).map(v=>v.number), ["4"]);
  assert.deepEqual(pool(versions).filter(v=>v.retired).map(v=>v.number), ["5","1"]);
  assert.equal(pool([versions[0]]).some(v=>v.current), false);
});

test("only direct recovery C can be current, including after a historical branch edit", () => {
  const base = "leaseforms.maintenance.direct-capital-recovery@";
  const versions = [1,2,3,4,5,6].map(n => ({
    id:base+n, status:"approved", text:"Example", publishedRevision:String(n),
    assemblyRoot:base+(n===6 ? 1 : Math.min(n,3))
  }));
  const [group] = buildCatalog({"maintenance/test.json":{versions}}, {});
  assert.deepEqual(group.versions.filter(v=>v.current).map(v=>v.number), ["5"]);
  assert.deepEqual(group.versions.filter(v=>!v.retired).map(v=>v.number), ["5","4","3"]);
  assert.equal(group.versions.length,6);
  assert.equal(buildCatalog({"maintenance/test.json":{versions:versions.slice(0,2)}}, {})[0].versions.some(v=>v.current),false);
});

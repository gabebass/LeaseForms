import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "./migrate.mjs";
import { importR107 } from "./import-r107.mjs";
import { clauseResponse } from "./clauses.mjs";
import { migrateVisibility } from "./visibility.mjs";
import { renderSource, visibleQuestions } from "../../standard/hotdocs.mjs";

test("additive import, balanced templates, previews and repeat safety", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db);
  const before = await clauseResponse(db, "/catalog");
  assert.equal(await importR107(db), true);
  assert.equal(await importR107(db), false);
  assert.equal((await migrateVisibility(db, true)).updated, 111);
  assert.equal((await migrateVisibility(db)).updated, 111);
  assert.equal((await migrateVisibility(db)).updated, 0);
  const catalog = await clauseResponse(db, "/catalog");
  assert.deepEqual(catalog.filter(g => !g.versions[0].hotdocs), before);
  assert.equal(catalog.length, before.length + 111);
  assert.equal(new Set(catalog.map(g => g.title.toLowerCase())).size, catalog.length);
  const preamble = catalog.find(g => g.versions[0].hotdocs?.fields["Lessor Gender"]).versions[0];
  const { fields, visibility } = preamble.hotdocs;
  assert.ok(!visibleQuestions(fields, visibility, {}).has("Lessor Marital Status"));
  assert.ok(visibleQuestions(fields, visibility, {}).has("Matter Number"));
  await db.query("UPDATE standard_clause_versions SET metadata=jsonb_set(metadata::jsonb, $1, '[]') WHERE id=$2",
    [["hotdocs", "visibility", "when", "Matter Number"], preamble.id]);
  assert.equal((await migrateVisibility(db)).updated, 0);
  const changed = (await clauseResponse(db, "/catalog")).flatMap(g => g.versions).find(v => v.id === preamble.id);
  assert.equal(changed.text, preamble.text);
  assert.ok(!visibleQuestions(fields, changed.hotdocs.visibility, {}).has("Matter Number"));
  const clauses = new Map();
  for (const g of catalog) {
    const v = g.versions[0];
    if (!v.hotdocs) continue;
    clauses.set(v.hotdocs.start, v.text);
    assert.equal(v.status, "approved");
    const answers = Object.fromEntries(Object.entries(v.hotdocs.fields).map(([k,f]) =>
      [k, f.type === "dialog" ? [{}] : f.type === "trueFalse" ? true : f.options[0] ?? "Example"]));
    assert.deepEqual(renderSource(v.text, answers, v.hotdocs.fields).issues.filter(i => i.startsWith("Check ")), [], g.title);
  }
  const render = (n, a) => renderSource(clauses.get(n), a);
  assert.match(render(33, {"Rent Type":"Fixed monthly for entire term", "Base Rent Amount":"$500"}).text, /\$500/);
  assert.equal(render(35, {"Rent Type":"Fixed monthly for entire term"}).text, "");
  assert.match(render(35, {"Rent Type":"Annual"}).issues.join(), /Annual/);
  assert.match(render(551, {"Lessor Information":[{"Lessor Type":"Entity","Lessor Name":"LLC",
    "Signer for Lessor Entity Information":[{"Signer for Lessor Entity":"Alice"},{"Signer for Lessor Entity":"Bob"}]},
    {"Lessor Type":"Individual","Lessor Name":"Charlie"}]}).text, /LLC.*Alice.*Bob.*Charlie/s);
});

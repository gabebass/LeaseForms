import { seedVisibility } from "../cloud/feedback/visibility.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readable, wordingParts } from "../standard/presentation.mjs";
import { previewVariation, renderProgram, compileSource, renderSource } from "../standard/hotdocs.mjs";

test("editor preserves all wording and review hides control syntax", () => {
  const rows = JSON.parse(readFileSync(new URL("../cloud/feedback/r107-seed.json", import.meta.url)));
  for (const { text, hotdocs } of rows) {
    assert.equal(wordingParts(text).join(""), text);
    assert.doesNotMatch(readable(text), /[«»]|HotDocs|END IF|END REPEAT/i);
    const program = JSON.parse(JSON.stringify(compileSource(text)));
    assert.deepEqual(renderProgram(program, {}, hotdocs.fields), renderSource(text, {}, hotdocs.fields));
  }
});

test("party changes hide inactive questions and prevent stale spouse wording", () => {
  const rows = JSON.parse(readFileSync(new URL("../cloud/feedback/r107-seed.json", import.meta.url)));
  const parties = rows.filter(row => row.hotdocs.fields["Lessor Marital Status"]);
  assert.ok(parties.length >= 2);
  for (const { text, hotdocs: { fields } } of parties) {
    const program = compileSource(text);
    const answers = { "Lessor Information": [{}], "Lessee Information": [{}], "Lessee Type": "Individual",
      "Lessor Type": "Individual", "Lessor Marital Status": "Married", "Include Spouse on Lease": true,
      "Lessor Spouse Name": "Example Spouse", "Signer for Lessor Entity Information": [{}] };
    const rules = seedVisibility(text, fields);
    const preview = changes => previewVariation(program, { ...answers, ...changes }, fields, rules);
    assert.match(preview({}).text, /Example Spouse/);
    assert.ok(!preview({ "Lessor Marital Status": "Single" }).visible.has("Include Spouse on Lease"));
    const entity = preview({ "Lessor Type": "Entity" });
    assert.doesNotMatch(entity.text, /Example Spouse/);
    for (const name of ["Lessor Marital Status", "Include Spouse on Lease", "Lessor Spouse Name", "Lessor Gender"])
      assert.ok(!entity.visible.has(name), name);
    if (fields["Lessor Entity Description"]) {
      assert.ok(entity.visible.has("Lessor Entity Description"));
      assert.ok(!entity.visible.has("Lessee Entity Description"));
      assert.ok(preview({ "Include Spouse on Lease": false }).visible.has("Lessor Gender"));
    } else {
      assert.ok(entity.visible.has("Signer for Lessor Entity"));
    }
  }
});

test("an omitted improvement allowance keeps its switch and hides its amount", () => {
  const rows = JSON.parse(readFileSync(new URL("../cloud/feedback/r107-seed.json", import.meta.url)));
  const { text, hotdocs } = rows.find(row => row.hotdocs.fields["Amount of Lessee Improvement Allowance"]);
  const toggle = "Include Lessee Improvement Allowance";
  const result = previewVariation(compileSource(text), { [toggle]: false }, hotdocs.fields, seedVisibility(text, hotdocs.fields));
  assert.deepEqual([...result.visible], [toggle]);
});

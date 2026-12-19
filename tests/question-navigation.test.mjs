import test from "node:test";
import assert from "node:assert/strict";
import { questionNavigation } from "../app/admin/questions/navigation.mjs";

const groups = [
  { id: "parties", label: "Landlords", parent: null, fields: ["Type", "Name"] },
  { id: "people", label: "Individual", parent: "parties", fields: [] },
  { id: "spouse", label: "Spouse", parent: "people", fields: ["Partner"] },
  { id: "empty", label: "Reserved", parent: null, fields: [] },
];
const rows = ["Name", "Partner", "Type", "Type", "Other"].map((id,i) => ({
  id, fieldRevision: i === 2 ? 2 : 1, history: [{ label: id + " question" }],
  draft: i === 1 ? { label: "Proposed" } : null,
  uses: i === 0 ? [{ id: "leaseforms.preamble@1" }] : [],
}));
const ids = result => result.matches.map(m => m.question.id);

test("published field order, historical revisions and fields outside the layout", () => {
  const result = questionNavigation(rows, groups, "", false);
  assert.deepEqual(ids(result), ["Type", "Type", "Name", "Partner", "Other"]);
  assert.deepEqual(result.alphabetical.map(q => q.id), ["Name", "Other", "Partner", "Type", "Type"]);
  assert.deepEqual(result.alphabetical.slice(-2).map(q => q.fieldRevision), [2,1]);
  assert.equal(result.roots[0].count, 4);
  assert.equal(result.roots[1].label, "Outside current layout");
  assert.equal(questionNavigation(rows, [], "", false).alphabetical.length, rows.length);
});

test("search follows nested group names, text, drafts and clause references", () => {
  for (const term of ["individual", "spouse", "Proposed", "Partner question"]) {
    const result = questionNavigation(rows, groups, term, false);
    assert.deepEqual(ids(result), ["Partner"]);
    assert.deepEqual(result.matches[0].path.map(g => g.id), ["parties","people","spouse"]);
  }
  assert.deepEqual(ids(questionNavigation(rows, groups, "PREAMBLE", false)), ["Name"]);
  const drafts = questionNavigation(rows, groups, "landlords", true);
  assert.deepEqual(ids(drafts), ["Partner"]);
  assert.equal(drafts.roots[0].drafts, 1);
  assert.equal(drafts.roots[0].nested[0].drafts, 1);
  assert.equal(questionNavigation(rows, groups, "missing", false).roots.length, 0);
});

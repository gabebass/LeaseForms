import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readable, wordingParts } from "../standard/presentation.mjs";
import { renderProgram, compileSource, renderSource } from "../standard/hotdocs.mjs";

test("editor preserves all wording and review hides control syntax", () => {
  const rows = JSON.parse(readFileSync(new URL("../cloud/feedback/r107-seed.json", import.meta.url)));
  for (const { text, hotdocs } of rows) {
    assert.equal(wordingParts(text).join(""), text);
    assert.doesNotMatch(readable(text), /[«»]|HotDocs|END IF|END REPEAT/i);
    const program = JSON.parse(JSON.stringify(compileSource(text)));
    assert.deepEqual(renderProgram(program, {}, hotdocs.fields), renderSource(text, {}, hotdocs.fields));
  }
});

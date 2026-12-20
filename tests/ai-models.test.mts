import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("the server uses the model returned by SQL, ignoring deployment overrides",()=>{
  const code=readFileSync("app/interview/chat-actions.ts","utf8");
  assert.doesNotMatch(code,/OPENAI_\w+_MODEL|gpt-\d+\.\d+-/);
  assert.match(code,/reserveAI/);
});

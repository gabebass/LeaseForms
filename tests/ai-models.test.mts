import test from "node:test";
import assert from "node:assert/strict";
import {modelFor} from "../standard/ai-models.ts";

test("tasks are configured independently",()=>{
  for(const name of ["INTAKE","EXTRACTION","REVIEW","DRAFTING"])delete process.env["OPENAI_"+name+"_MODEL"];
  assert.equal(modelFor("intake"),"gpt-6.2-sol");
  assert.equal(modelFor("extraction"),"gpt-6.1-terra");
  process.env.OPENAI_REVIEW_MODEL=" custom ";
  assert.equal(modelFor("review"),"custom");
  assert.equal(modelFor("drafting"),"gpt-6.3-astra");
});

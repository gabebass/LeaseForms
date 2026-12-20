import test from "node:test";
import assert from "node:assert/strict";
import {intakeAvailability,modelFor} from "../standard/ai-models.ts";

test("tasks are configured independently",()=>{
  for(const name of ["INTERVIEW","EXTRACTION","REVIEW","DRAFTING"])delete process.env["OPENAI_"+name+"_MODEL"];
  process.env.OPENAI_INTAKE_MODEL="gpt-4.1-mini";
  process.env.OPENAI_API_KEY="test";
  for(const task of ["intake","extraction","review","drafting"] as const)
    assert.equal(modelFor(task),undefined);
  process.env.OPENAI_INTERVIEW_MODEL=" custom-chat ";
  process.env.OPENAI_EXTRACTION_MODEL="  ";
  assert.equal(modelFor("intake"),"custom-chat");
  assert.deepEqual(intakeAvailability(),{interview:true,extraction:false});
  process.env.OPENAI_EXTRACTION_MODEL="custom-doc";
  process.env.OPENAI_REVIEW_MODEL="custom-review";
  process.env.OPENAI_DRAFTING_MODEL="custom-draft";
  assert.equal(modelFor("extraction"),"custom-doc");
  assert.equal(modelFor("review"),"custom-review");
  assert.equal(modelFor("drafting"),"custom-draft");
  delete process.env.OPENAI_INTERVIEW_MODEL;
  assert.deepEqual(intakeAvailability(),{interview:false,extraction:true});
  delete process.env.OPENAI_API_KEY;
  assert.deepEqual(intakeAvailability(),{interview:false,extraction:false});
});

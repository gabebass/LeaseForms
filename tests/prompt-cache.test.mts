import test from "node:test";
import assert from "node:assert/strict";
import {explicitCache,intakePrompt} from "../standard/prompt-cache.ts";

test("only the shared reference is marked for caching",()=>{
  const a=intakePrompt("gpt-6.2-sol","instructions","fields","first private reply");
  const b=intakePrompt("gpt-6.2-sol","instructions","fields","second private reply");
  assert.deepEqual(a.input.slice(0,2),b.input.slice(0,2));
  assert.equal(a.prompt_cache_options?.mode,"explicit");
  assert.deepEqual(a.input.map(x=>x.role),["developer","user","user"]);
  assert.deepEqual(a.input.map(x=>"prompt_cache_breakpoint" in x.content[0]),[false,true,false]);
  assert.ok(!JSON.stringify(a.input.slice(0,2)).includes("private"));
});
test("older and unknown models retain default caching",()=>{
  for(const m of ["gpt-4.1-mini","gpt-5.5","other"]){
    assert.equal(explicitCache(m),false);
    assert.ok(!JSON.stringify(intakePrompt(m,"rules","reference","message")).includes("prompt_cache"));
  }
  for(const m of ["gpt-5.6","gpt-6.1-terra","gpt-6.3-astra"])assert.ok(explicitCache(m));
});

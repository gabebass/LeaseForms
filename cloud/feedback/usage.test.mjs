import test from "node:test";
import assert from "node:assert/strict";
import {meter} from "./usage.mjs";

const usage={input_tokens:1000,input_tokens_details:{cached_tokens:200,cache_write_tokens:100},
  output_tokens:100,output_tokens_details:{reasoning_tokens:80}};
test("prices cache writes and reads once, reasoning included in output",()=>{
  assert.equal(meter("gpt-6.2-sol-2026-12-01",usage).cost,2670000);
  assert.equal(meter("gpt-6.1-terra",usage).cost,1335000);
  assert.equal(meter("gpt-6.3-astra",usage).cost,10680000);
});
test("missing, inconsistent and off-rate usage is unpriced",()=>{
  assert.equal(meter("unknown",usage).input,1000);
  assert.equal(meter("unknown",usage).cost,null);
  assert.equal(meter("gpt-6.2-sol",usage,"priority").cost,null);
  for(const value of [null,{...usage,input_tokens:299},{...usage,output_tokens:5},{...usage,input_tokens:300000}])
    assert.equal(meter("gpt-6.2-sol",value).cost,null);
});

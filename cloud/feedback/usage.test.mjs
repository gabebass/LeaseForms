import test from "node:test";
import assert from "node:assert/strict";
import {meter} from "./usage.mjs";

const price={model:"gpt-6.2-sol",rates:[2000,100,2500,10000]};
const usage={input_tokens:1000,input_tokens_details:{cached_tokens:200,cache_write_tokens:100},
  output_tokens:100,output_tokens_details:{reasoning_tokens:80}};
test("prices cache writes and reads once, reasoning included in output",()=>{
  assert.equal(meter("gpt-6.2-sol-2026-12-01",usage,"default",price).cost,2670000);
  assert.equal(meter("gpt-6.1-terra",usage,null,{model:"gpt-6.1-terra",rates:[1000,50,1250,5000]}).cost,1335000);
  assert.equal(meter("gpt-6.3-astra",usage,null,{model:"gpt-6.3-astra",rates:[8000,400,10000,40000]}).cost,10680000);
});
test("missing, inconsistent and off-rate usage is unpriced",()=>{
  assert.equal(meter("unknown",usage).input,1000);
  assert.equal(meter("unknown",usage).cost,null);
  assert.equal(meter("gpt-6.2-sol",usage,"priority",price).cost,null);
  for(const value of [null,{...usage,input_tokens:299},{...usage,output_tokens:5},{...usage,input_tokens:300000}])
    assert.equal(meter("gpt-6.2-sol",value,null,price).cost,null);
});

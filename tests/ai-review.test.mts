import {test} from "node:test";
import assert from "node:assert/strict";
import {validBatch,parseReview,excerpt} from "../standard/ai-review.ts";

const p={draft:"Pay $5 monthly.",baseline:"Pay $5 yearly.",terms:["Rent = $5"],elections:[],uncertain:true};
const r={index:0,quote:"monthly",category:"modified-standard",explanation:"The frequency differs.",check:"Which period applies?"};
const response=(...results:unknown[])=>JSON.stringify({results});

test("review input allows only bounded comparison text",()=>{
  assert.ok(validBatch([p]));
  for(const invalid of [[],Array(9).fill(p),[{...p,draft:" "}],[{...p,draft:"x".repeat(24000)}],
    [{...p,model:"override"}],[{...p,terms:[false]}]])assert.ok(!validBatch(invalid));
  const data=excerpt({text:p.draft,standard:p.baseline,location:"private",notes:["internal"],terms:[{name:"Rent",value:"$5"}],
    elections:[],change:true,uncertain:true,title:"private"});
  assert.deepEqual(data,p);
});
test("suggestions link to their exact draft evidence and index",()=>{
  const q={...p,draft:"Pay annually."};
  const second={...r,index:1,quote:"annually"};
  assert.deepEqual(parseReview(response(second,r),[p,q]),[r,second]);
  assert.throws(()=>parseReview(response(r,r),[p,q]));
  assert.throws(()=>parseReview(response(r),[p,q]));
  assert.throws(()=>parseReview(response(r,second),[q,p]));
});
test("reject ungrounded or malformed suggestions",()=>{
  for(const patch of [{category:"approved"},{category:"standard-election"},{quote:"yearly"},{quote:" "},{check:""},{explanation:"a".repeat(901)}])
    assert.throws(()=>parseReview(response({...r,...patch}),[p]));
  assert.throws(()=>parseReview(response(r),[{...p,baseline:""}]));
  assert.throws(()=>parseReview("refused",[p]));
});

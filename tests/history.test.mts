import test from "node:test";
import assert from "node:assert/strict";
import {historyFor,questions,remember} from "../standard/history.ts";

function sample(){
  const turns=Array.from({length:9},(_,i)=>({message:"Message "+i,response:"Summary "+i,proposals:[],
    plan:[{key:"Secret",question:"Unused suggestion"}],date:new Date(0).toISOString()}));
  turns[0].source={name:"terms.pdf",pages:["Front","Freight access via the Indigo gate"]};
  turns[0].proposals=[{field:"Term",value:"3",final:"5",status:"accepted",quote:"3 years",page:1}];
  turns[1].replyTo={field:"Use",question:"What use?"};
  return {turns,draft:{message:"unsent note"},events:[],decisions:{}};
}

test("complete context includes the first document, older turns and reviewed values only",()=>{
  const ledger=sample();
  const h=historyFor(ledger,"gate",50000);
  assert.equal(h.partial,false);
  assert.equal(h.turnCount,9);
  assert.equal(h.entries.filter(e=>e.kind==="user").length,9);
  assert.equal(h.entries.find(e=>e.page===2).file,"terms.pdf");
  assert.match(h.entries.find(e=>e.kind==="accepted").text,/confirmedAtReview/);
  assert.ok(!JSON.stringify(h).includes("Unused suggestion"));
  assert.ok(!JSON.stringify(h).includes("unsent note"));
  assert.ok(h.entries.some(e=>e.kind==="question"&&e.text.includes("What use?")));
});

test("bounded recall preserves a relevant older page and does not truncate storage",()=>{
  const ledger=sample(),before=JSON.stringify(ledger);
  const h=historyFor(ledger,"Freight Indigo gate",450);
  assert.ok(h.partial);
  assert.ok(JSON.stringify(h).length<=450);
  assert.ok(h.entries.some(e=>e.file==="terms.pdf"&&e.page===2));
  assert.equal(JSON.stringify(ledger),before);
});

test("record actual prompts once, with user-facing purpose and scoped identity",()=>{
  const ledger=sample();
  const q={key:"Use",field:"Use",question:"What use?",purpose:"This determines the use restriction."};
  assert.ok(remember(ledger,q));
  assert.equal(remember(ledger,q),false);
  assert.ok(remember(ledger,{...q,key:"Use @ 2"}));
  const list=questions(ledger.turns.at(-1));
  assert.equal(list.length,2);
  assert.equal(list[0].purpose,q.purpose);
});

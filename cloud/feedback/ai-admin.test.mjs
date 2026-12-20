import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {administer,editorSession} from "./admin.mjs";
import {leases} from "./leases.mjs";
import {refresh,parsePrices} from "./pricing.mjs";
import {recordRead} from "./ai-admin.mjs";
import {migrate} from "./migrate.mjs";

test("rate parser checks units and columns",()=>{
  const table=["272,000 input tokens","Prices per 1M tokens.","### Standard pricing data","",
    "| Model | Short context input | Short context output | Short context cached input | Short context 30m write | Short context 12h write | Long context input | Long context output | Long context cached input | Long context 30m write | Long context 12h write |",
    "| --- | --- |",...["a","b","c"].map(m=>"| "+m+" | $1 | $5 | $0.05 | $1.25 | $2 | $2 | $8 | $0.10 | $2 | $5 |")].join("\n");
  assert.deepEqual(parsePrices(table).get("a"),[1000,50,1250,5000]);
  for(const bad of [table.replace("1M","1K"),table.replace("30m","24h"),table.replace("$1 ","$0 "),table.replace("| b ","| a ")])
    assert.throws(()=>parsePrices(bad));
});

test("SQL assignments, rate history, commercial plans and MCP events",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await migrate(db);
  const schema=readFileSync("cloud/feedback/schema.sql","utf8");
  await db.exec(schema);
  const uid=randomUUID(),owner="account:"+uid;
  await db.query("INSERT INTO standard_accounts VALUES ($1,'owner','Owner','unused',false)",[uid]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)",[uid]);
  const grant=await editorSession(db,uid);
  const run=(operation,props={})=>leases(db,{owner,operation,...props},async()=>({}));
  const create=()=>run("create",{title:"Fiction"});
  await create();
  assert.equal((await administer(db,{action:"ai",op:"list"})).status,403);
  let revision=1;
  const admin=async(op,values={},expected=200)=>{
    const result=await db.transaction(async tx=>{
      const r=await administer(tx,{action:"ai",actor:owner,grant,revision,op,values});
      if(r.status!==200)await tx.rollback();
      return r;
    });
    assert.equal(result.status,expected,op);
    if(result.status===200){revision=result.data.ai.revision;return result.data.ai;}
  };
  const sol="gpt-6.2-sol",terra="gpt-6.1-terra";
  const tasks={intake:terra,extraction:sol,review:"",drafting:""};
  await admin("assign",tasks);
  await admin("assign",{...tasks,intake:"missing"},422);
  await db.exec(schema);
  const plan={name:"Web",channel:"web",monthly:"10",lease:"2",call:"0.5",tokens:"10"};
  const web=(await admin("plan",plan)).plans[0];
  await admin("enroll",{channel:"web",customer:owner,plan:String(web.id)});
  const {id}=(await create()).data;
  const draft=(await run("open",{id})).data;
  const reserve=async()=> (await run("reserveAI",{id,revision:draft.revision,task:"intake"})).data;
  const r=await reserve();
  assert.equal(r.model,terra);
  const change=async input=>refresh(db,async()=>new Map([[terra,[input,50,1250,5000]]]));
  await change(1100);
  const finish=call=>run("finishAI",{id,call,model:terra,status:"completed",usage:{input_tokens:1000,output_tokens:0}});
  assert.equal((await finish(r.call)).data.metrics.cost,1000000);
  const second=await reserve();
  await change(2200);
  assert.equal((await finish(second.call)).data.metrics.cost,1100000);
  assert.equal((await finish(r.call)).data.metrics.cost,1000000);
  const state=await admin("list");
  assert.equal(state.models.find(m=>m.model===terra).pending[0],2200);
  await admin("approve",{model:terra});
  assert.equal((await finish(second.call)).data.metrics.cost,1100000);
  assert.equal((await admin("list")).models.find(m=>m.model===terra).rates[0],2200);
  await refresh(db,async()=>{throw Error("offline");});
  assert.ok((await admin("list")).problem);
  const report=state.statements.find(x=>x.plan===web.id);
  assert.equal(Number(report.charge),13020000000);
  assert.equal(Number(report.cost),2100000);
  await admin("enroll",{channel:"web",customer:owner,plan:""});
  await create();
  const partner=(await admin("plan",{...plan,name:"MCP",channel:"mcp",tokens:"0",lease:"0"})).plans[0];
  const enrollment={channel:"mcp",customer:"partner",plan:String(partner.id)};
  const {key}=await admin("enroll",enrollment);
  const event=randomUUID();
  assert.equal(await recordRead(db,key,event),true);
  assert.equal(await recordRead(db,key,event),true);
  const final=await admin("enroll",{...enrollment,plan:""});
  assert.equal(await recordRead(db,key,randomUUID()),false);
  assert.equal(Number(final.statements.find(x=>x.channel==="mcp").charge),10500000000);
  assert.deepEqual(final.statements.find(x=>x.plan===web.id),report);
  assert.ok(!JSON.stringify(final).includes(key));

  const limits={standard:"4",admin:"2",["plan_"+web.id]:"1"};
  await admin("limits",{...limits,admin:"1.5"},422);
  await admin("limits",{...limits,standard:"-1"},422);
  await admin("limits",{...limits,["plan_"+partner.id]:"5"},422);
  await admin("limits",limits);
  await db.exec(schema);
  const quota=async()=> (await run("quota")).data;
  assert.equal((await quota()).cap,2);
  assert.equal((await quota()).remaining,0);
  assert.equal(new Date((await quota()).resetAt).getUTCMinutes(),0);
  assert.equal((await run("reserveAI",{id,revision:draft.revision})).status,429);
  await admin("enroll",{channel:"web",customer:owner,plan:String(web.id)});
  assert.equal((await quota()).cap,2);
  await admin("limits",{...limits,admin:"0"});
  await db.exec("UPDATE lease_interviews SET ai_hour=now()-interval '2 hours'");
  assert.equal((await run("reserveAI",{id,revision:draft.revision})).status,429);
  await admin("limits",{...limits,admin:"5"});
  assert.equal((await quota()).remaining,5);
  await db.exec("DELETE FROM standard_editor_sessions; DELETE FROM standard_clause_owner");
  assert.equal((await quota()).remaining,1);
  assert.ok((await reserve()).call);
  assert.equal((await quota()).remaining,0);
  assert.equal((await run("reserveAI",{id,revision:draft.revision})).status,429);
  await db.exec("UPDATE commercial_terms SET ends=clock_timestamp() WHERE ends IS NULL");
  assert.equal((await quota()).remaining,3);
  assert.equal((await run("reserveAI",{id,revision:randomUUID()})).status,409);
});

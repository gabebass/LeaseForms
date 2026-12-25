import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { review,readLibrary } from "./library-review.mjs";
import { digest } from "./clauses.mjs";
import { ruleHash } from "./rules.mjs";

const clause = (id,metadata={},wording=id) => ({id,kind:"wording",metadata,wording,
  reviewer:"owner",evidence:"fixture",text_sha256:digest(wording)});
const codes = (rows,options) => review(rows,options).findings.map(f=>f.code);
const run = (...args) => JSON.parse(execFileSync(process.execPath,
  [fileURLToPath(new URL("./review-cli.mjs",import.meta.url)),...args],{encoding:"utf8"}));

test("isolated release SQL traces shared duties and timing across libraries",()=>{
  const r=run("--sample","leaseforms.term.shared-building-systems@1|computation-of-time");
  assert.deepEqual(r.findings,[]);
  assert.ok(r.dependencies.includes("leaseforms.term.business-day@1"));
  assert.ok(r.dependents.includes("leaseforms.maintenance.shared-building-systems-repair@1"));
  assert.ok(r.matches.some(m=>m.kind==="applicability"));
  assert.ok(r.counts.native && r.counts.template && r.counts.classification);
  const scope = run("--sample","shared-building-systems|leaseforms.term.").matches
    .filter(row=>row.kind==="wording" && /shared-building-systems|^leaseforms\.term\.(maintenance|repair|replacement)@/.test(row.id));
  const selected = scope.map(row=>row.id);
  assert.equal(selected.length,9);
  assert.deepEqual(codes(scope,{selected}),[]);
  const repair = "leaseforms.maintenance.shared-building-systems-repair@1";
  assert.deepEqual(review(scope,{selected:selected.filter(id=>id!==repair)}).findings,
    [{code:"unresolved-clause",ids:["leaseforms.maintenance.shared-building-systems-responsibility-boundary@1",repair]}]);
});
test("read-only transaction rolls back when coverage is missing",async()=>{
  const calls=[];
  await assert.rejects(readLibrary({async query(sql){
    calls.push(sql);
    if (sql.includes("SELECT")) throw Error("missing table");
  }}),/missing table/);
  assert.match(calls[0],/READ ONLY/);
  assert.equal(calls.at(-1),"ROLLBACK");
});
test("partial reads report absent optional tables without hiding query failures",async()=>{
  const calls=[];
  const db={async query(sql,args){
    calls.push(sql);
    if (args) return {rows:[{relation:null}]};
    return {rows:[]};
  }};
  const result=await readLibrary(db,{allowPartial:true});
  assert.deepEqual(result.missing,["standard_term_drafts","standard_applicability_rules"]);
  assert.equal(result.counts.native,0);
  assert.equal(result.counts.termDraft,undefined);
  assert.equal(calls.at(-1),"ROLLBACK");
});
test("matching text cannot substitute the opposite Maintenance lead-in",()=>{
  const prefix="leaseforms.maintenance.";
  const child=clause(prefix+"structure-tenant@1",{requiresSlots:["tenant-intro"]});
  const tenant=clause(prefix+"tenant-intro@1"), landlord=clause(prefix+"landlord-intro@1");
  const rows=[child,tenant,landlord];
  assert.deepEqual(codes(rows,{selected:[child.id,tenant.id]}),[]);
  assert.deepEqual(codes(rows,{selected:[child.id,landlord.id]}),["unresolved-clause"]);
});
test("a changed signed body, duplicate body and missing historical pin are detected",()=>{
  const a=clause("a@2",{requiresClause:"b@1"},"same");
  assert.deepEqual(codes([{...a,wording:"changed"},clause("b@2",{},"changed")]),
    ["invalid-approval","unresolved-clause","possible-duplicate"]);
  assert.deepEqual(codes([a,clause("b@1"),clause("b@2")]),[]);
});
test("term drafts cannot resolve approved references and cycles include their path",()=>{
  const a=clause("a@1",{requiresTerm:"leaseforms.term.x",requiresClause:"b@1"});
  const b=clause("b@1",{requiresClause:"a@1"});
  assert.deepEqual(review([a,b,{kind:"termDraft",id:"draft:leaseforms.term.x@1"}]).findings,
    [{code:"unresolved-term",ids:["a@1","leaseforms.term.x"]},{code:"cycle",ids:["a@1","b@1","a@1"]}]);
});
test("alternatives coexist until selected and scheduled facts are checked",()=>{
  const rows=[clause("fixed",{election:"method",value:"fixed",requiresElements:["flag"],requiresClause:"limit"}),
    clause("percent",{election:"method",value:"percent"}),clause("limit"),
    {kind:"element",id:"flag@1",field_type:"trueFalse"},{kind:"element",id:"method@1"}];
  assert.deepEqual(codes(rows),[]);
  assert.deepEqual(codes(rows,{selected:["fixed","percent"]}),
    ["unresolved-clause","missing-parameter","incompatible-election"]);
  assert.deepEqual(codes(rows,{selected:["fixed","limit"],facts:{flag:false}}),[]);
  assert.deepEqual(codes(rows,{selected:["fixed","limit"],facts:{flag:"false"}}),["invalid-parameter"]);
});
test("review proposed changes independently and retain original ids",()=>{
  const old=clause("duty@1");
  const next={kind:"wording",id:"duty@2",wording:"new",metadata:{conflictsWith:"duty@1"}};
  assert.deepEqual(codes([old],{proposals:[next],selected:[old.id,next.id]}),["declared-conflict"]);
  assert.deepEqual(codes([old],{proposals:[next],selected:[old.id]}),["unreviewed-proposal"]);
  assert.deepEqual(codes([old],{proposals:[old]}),["duplicate-id"]);
});
test("rule conjunctions distinguish incomplete, inapplicable and contradictory cases",()=>{
  const rows=["tenant","landlord"].map(id=>{
    const definition={when:{present:true},require:{payer:id},severity:"block",message:"fixture"};
    return {kind:"native",id,definition,sha256:ruleHash(definition)};
  });
  const selected=rows.map(r=>r.id);
  assert.deepEqual(codes(rows,{selected}),["unknown-trigger","unknown-trigger"]);
  assert.deepEqual(codes(rows,{selected,facts:{present:false}}),[]);
  assert.deepEqual(codes(rows,{selected,facts:{present:true,payer:"tenant"}}),["incompatible-rules","rule-violation"]);
  assert.deepEqual(codes([{...rows[0],sha256:"bad"}]),["invalid-native-rule"]);
});

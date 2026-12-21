import {annualCharges} from "../../standard/expense-clauses.mjs";
import {preset,fields,resolveExpense} from "../../standard/expenses.mjs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {migrate} from "./migrate.mjs";
import {importR107} from "./import-r107.mjs";
import {rekey} from "./rekey.mjs";
import {migrateVisibility} from "./visibility.mjs";
import {migrateFields} from "./fields.mjs";
import {migrateGroups} from "./field-groups.mjs";
import {migrateQuestions} from "./question-library.mjs";
import {interviewSnapshot} from "./interview.mjs";
import {publishExpenses} from "./expense-release.mjs";
import {prepareInterview,renderInterviewClause} from "../../standard/interview.mjs";

test("Owner release pins native expense clauses and corrects only new CAM snapshots",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await migrate(db);
  await db.exec(readFileSync(new URL("./schema.sql",import.meta.url),"utf8"));
  for(const step of [importR107,rekey,migrateVisibility,migrateFields,migrateGroups,migrateQuestions])await step(db);
  const id=randomUUID();
  await db.query("INSERT INTO standard_accounts VALUES ($1,'owner','Test','unused',false)",[id]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)",[id]);
  const prior=await interviewSnapshot(db);
  await db.transaction(tx=>publishExpenses(tx,id));
  assert.equal(await db.transaction(tx=>publishExpenses(tx,id)),"already published");
  const snapshot=await interviewSnapshot(db);
  const spec=prepareInterview(snapshot);
  assert.match(prior.clauses.find(c=>c.id==="leaseforms.common-areas@1").text,/three percent/);
  assert.match(snapshot.clauses.find(c=>c.id==="leaseforms.common-areas@2").text,/five percent/);
  assert.equal(spec.expenseClauses.length,3);
  const p={...preset("stop"),area:"5000",amount:"8",share:"yes"};
  assert.throws(()=>resolveExpense(spec,{},{...p,area:""}),/rentable/);
  assert.throws(()=>resolveExpense(spec,{},{...p,share:"no"}),/share/);
  assert.throws(()=>resolveExpense(spec,{},{...p,cam:"base"}),/base year/);
  for(const cam of ["stop","base"]){
    const {answers,manual,preview}=resolveExpense(spec,{},{...p,cam,camYear:"2026"});
    assert.deepEqual(manual,[]);
    assert.equal(answers[fields.share],true);
    const text=preview.clauses.map(c=>renderInterviewClause(c,answers).text).join("\n");
    assert.match(text,/5,000 rentable square feet/);
    assert.match(text,/Use of Common Area/);
    assert.match(text,/If any special assessment/);
    assert.match(text,/Common Area Maintenance shall not include/);
    assert.doesNotMatch(text,/As Additional Rent, Tenant|All such premiums|All such payments|Right to Audit Common Area/);
    assert.equal(text.match(/C\. Administration/g)?.length,1);
    assert.equal(text.includes("B. Additional Rent"),cam==="base");
    assert.equal(text.includes("Common Area Maintenance, Real Estate Taxes and Property Insurance"),cam==="stop");
  }
});
test("Annual netting and proration",()=>{
  const example={allocated:[22000,18000,6000],stop:8*5000,days:365,yearDays:365,
    services:[{current:230000,base:200000,share:.1}]};
  assert.deepEqual(annualCharges(example),{fixed:6000,cam:3000});
  assert.equal(annualCharges({...example,days:90}).fixed,1479.45);
  assert.equal(annualCharges({...example,services:[{current:190000,base:200000,share:.1}]}).cam,0);
});

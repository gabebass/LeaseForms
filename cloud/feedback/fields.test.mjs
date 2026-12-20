import {preset,resolveExpense,fields as costFields} from "../../standard/expenses.mjs";
import { interviewSnapshot } from "./interview.mjs";
import { migrateQuestions } from "./question-library.mjs";
import { prepareInterview,interviewView,renderInterviewClause } from "../../standard/interview.mjs";
import { migrateGroups } from "./field-groups.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "./migrate.mjs";
import { importR107 } from "./import-r107.mjs";
import { rekey } from "./rekey.mjs";
import { migrateVisibility } from "./visibility.mjs";
import { migrateFields } from "./fields.mjs";
import { clauseResponse } from "./clauses.mjs";

test("shared fields preserve reader snapshots, ordering, type safety and revision pins", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db);
  await importR107(db);
  await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  await rekey(db);
  await migrateVisibility(db);
  const before = await Promise.all(["/catalog","/clauses"].map(path => clauseResponse(db,path)));
  assert.equal((await migrateFields(db,true)).definitions,127);
  assert.equal((await db.query("SELECT to_regclass('standard_clause_fields') AS tbl")).rows[0].tbl,null);
  const stats = await migrateFields(db);
  assert.equal(stats.bindings,210);
  assert.equal(stats.versions,56);
  assert.equal((await migrateFields(db)).created,false);
  assert.deepEqual(await Promise.all(["/catalog","/clauses"].map(path => clauseResponse(db,path))),before);
  assert.equal((await migrateGroups(db,true)).created,true);
  assert.equal((await migrateGroups(db)).fields,127);
  assert.equal((await migrateGroups(db)).created,false);
  assert.deepEqual(await Promise.all(["/catalog","/clauses"].map(path => clauseResponse(db,path))),before);
  const ids = await db.query("SELECT field_id FROM standard_field_definitions WHERE field_type='dialog' ORDER BY field_id");
  assert.deepEqual(ids.rows.map(r=>r.field_id).sort(),["Guarantors","Lessees","Lessors","Signers for Lessee Entity","Signers for Lessor Entity"]);
  assert.equal((await db.query("SELECT * FROM standard_field_groups WHERE label ILIKE '%information%'")).rows.length,0);
  await migrateQuestions(db);
  const spec=prepareInterview(await interviewSnapshot(db));
  assert.deepEqual(spec.warnings,[]);
  assert.equal(spec.groups.length,37);
  const expenseText=answers=>spec.clauses.filter(c=>c.title.startsWith("Additional rent"))
    .map(c=>renderInterviewClause(c,answers).text).join(" ");
  for(const [kind,taxes,insurance,cam] of [["gross",false,false,false],["nnn",true,true,true],
    ["single",true,false,false],["double",true,true,false]]){
    const result=resolveExpense(spec,{},preset(kind));
    const wording=expenseText(result.answers);
    assert.equal(wording.includes("Real Estate Taxes."),taxes,kind);
    assert.equal(wording.includes("Property Insurance."),insurance,kind);
    assert.equal(wording.includes("Common Area Maintenance."),cam,kind);
  }
  const base=resolveExpense(spec,{}, {...preset("base"),taxYear:"2026",insuranceYear:"2027",camYear:"2028"});
  assert.match(expenseText(base.answers),/2026/);
  assert.match(expenseText(base.answers),/2027/);
  assert.match(base.manual[0],/2028/);
  assert.throws(()=>resolveExpense(spec,base.answers,preset("gross")),/discard/);
  const fixed=resolveExpense(spec,{}, {...preset("stop"),amount:"7.50"});
  assert.deepEqual(fixed.answers,{});
  const modified=resolveExpense(spec,{}, {...preset("modified"),insurance:"tenant"});
  assert.equal(modified.answers[costFields.tax],undefined);
  assert.match(expenseText(modified.answers),/Property Insurance/);
  const raw={Lessors:[{"Lessor Type":"Entity","Lessor Name":"Atlas","Lessor Marital Status":"Married",
    "Include Spouse on Lease":true,"Lessor Spouse Name":"Inactive","Signers for Lessor Entity":[
      {"Signer for Lessor Entity":"Taylor"},{"Signer for Lessor Entity":"Casey"}]},
    {"Lessor Name":"Avery","Lessor Type":"Individual","Lessor Marital Status":"Married",
     "Include Spouse on Lease":true,"Lessor Spouse Name":"Alex"}],
    Lessees:[{"Lessee Name":"Orchard"}],"Include Guaranty Agreement":true,Guarantors:[{"Guarantor Name":"Lee"}],
    "Property has Common Area Maintenance":false,"Party Responsible for Common Area Maintenance":"Tenant"};
  const {sections,answers}=interviewView(spec,raw);
  assert.equal(answers.Lessors[0]["Lessor Spouse Name"],undefined);
  assert.equal(answers.Lessors[1]["Lessor Spouse Name"],"Alex");
  assert.equal(answers["Party Responsible for Common Area Maintenance"],undefined);
  const landlord=sections.find(g=>g.id==="landlords");
  const names=landlord.instances[0].questions.filter(q=>q.id==="Lessor Name");
  assert.equal(names.length,1);
  assert.ok(names[0].uses.length>=4);
  const preview=title=>renderInterviewClause(spec.clauses.find(c=>c.title===title),answers).text;
  for (const title of ["Agreement and parties","Notice to landlord","Execution and landlord signatures","Guaranty agreement"]) {
    assert.match(preview(title),/Atlas/i);
    assert.match(preview(title),/Avery/i);
    assert.doesNotMatch(preview(title),/Inactive/);
  }
  assert.match(preview("Execution and landlord signatures"),/Taylor[\s\S]*Casey/);
  assert.match(preview("Guaranty agreement"),/Lee/i);
  assert.equal(interviewView(spec,{...raw,"Include Guaranty Agreement":false}).answers.Guarantors,undefined);
  assert.throws(()=>interviewView(spec,{"Lessor Name":"Wrong scope"}),/misplaced/);
  assert.throws(()=>interviewView(spec,{Lessors:[{"Lessor Type":"Bogus"}]}),/Invalid/);
  const active = async answers => (await db.query("SELECT * FROM standard_active_groups('lease@1',$1)", [JSON.stringify(answers)])).rows;
  const initial = await active({});
  assert.ok(initial.some(g => g.group_id==="landlords" && g.needs_rows));
  assert.ok(!initial.some(g => g.group_id.startsWith("landlords.") || g.group_id==="guarantors"));
  const rows = await active({"Lessors":[
    {"Lessor Type":"Individual","Lessor Marital Status":"Married"},
    {"Lessor Type":"Entity","Lessor Marital Status":"Married","Signers for Lessor Entity":[{},{}]}],
    "Lessees":[{"Lessee Type":"Individual"}],"Include Guaranty Agreement":true});
  const paths = id => rows.filter(g => g.group_id===id).map(g => g.occurrence.map(Number));
  assert.deepEqual(paths("landlords.spouse"),[[1]]);
  assert.deepEqual(paths("landlords.signers"),[[2,1],[2,2]]);
  assert.deepEqual(paths("tenants.signers"),[]);
  assert.deepEqual(paths("guarantors"),[[]]);
  await assert.rejects(db.query("UPDATE standard_field_groups SET label='Changed'"),/revision/);
  const count = await db.query("SELECT count(*) FROM standard_clause_fields WHERE field_id='Lessor Type'");
  assert.equal(Number(count.rows[0].count),2);
  await assert.rejects(db.query("DELETE FROM standard_field_definitions WHERE field_id='Lessor Type'"),/revision/);
  await assert.rejects(db.query("SELECT standard_resolve_fields($1)", ['{"unknown":1}']),/Unknown/);
  await db.query(`INSERT INTO standard_field_definitions VALUES ('Lessor Type',2,'multipleChoice','["Example"]')`);
  await db.query(`INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
    SELECT 'test@2',library_path,100,family_id,wording,'{"hotdocs":{"fieldRefs":{"Lessor Type":2}}}'
    FROM standard_clause_versions WHERE id='leaseforms.preamble@1'`);
  const result = await db.query(`SELECT id,metadata #> '{hotdocs,fields,Lessor Type,options}' AS options
    FROM standard_clause_versions WHERE id IN ('leaseforms.preamble@1','test@2') ORDER BY id`);
  assert.deepEqual(result.rows.map(row=>row.options),[["Individual","Entity"],["Example"]]);
  assert.equal((await migrateFields(db)).bindings,211);
});

import { migrate } from "./migrate.mjs";
import { snapshot } from "./clauses.mjs";
import { publishHvacFilters } from "./hvac-neglect-release.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { administer, editorSession } from "./admin.mjs";


const schema = readFileSync(new URL("./schema.sql",import.meta.url),"utf8");
test("owner tracking across the taxonomy is separate from published coverage",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await migrate(db);
  await (await import("./import-r107.mjs")).importR107(db);
  await db.exec(schema);
  await (await import("./rekey.mjs")).rekey(db);
  await (await import("./visibility.mjs")).migrateVisibility(db);
  await (await import("./fields.mjs")).migrateFields(db);
  await (await import("./field-groups.mjs")).migrateGroups(db);
  const owner=randomUUID();
  await db.query("INSERT INTO standard_accounts VALUES ($1,$2,'Test','unused',true)",[owner,owner]);
  await db.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)",[owner]);
  const grant=await editorSession(db,owner);
  const call=data=>db.transaction(tx=>administer(tx,{action:"development",actor:"account:"+owner,grant,...data}));

  assert.equal((await call({op:"list",grant:"bad"})).status,403);
  const data=(await call({op:"list"})).data;
  const topics=data.families.flatMap(f=>f.topics);
  assert.equal(data.families.length,22);
  assert.equal(topics.length,108);
  assert.equal(topics.flatMap(t=>t.progress).length,540);
  const terms=payload=>call({action:"terms",op:"list",...payload});
  assert.equal((await terms({grant:"bad"})).status,403);
  const drafts=(await terms()).data;
  assert.deepEqual([...new Set(drafts.map(d=>d.name))],["Building","Leased Premises","Maintenance","Property","Repair","Replacement","Shared Building Systems"]);
  assert.match(drafts.find(d=>d.name==="Leased Premises").text,/part or all of one or more Buildings/);
  assert.ok(topics.find(t=>t.id==="leaseforms.maintenance.building-systems").records[2]
    .some(r=>r.name==="Shared Building Systems applicability"));
  const shared=drafts.filter(d=>d.id==="leaseforms.term.shared-building-systems");
  assert.deepEqual(shared.map(t=>t.revision),[2,1]);
  assert.doesNotMatch(shared[1].text,/Common Areas/);
  assert.match(shared[0].text,/serve two or more individual premises or any part of the Common Areas, regardless of their physical location/);
  assert.match(shared[0].text,/branch or component serving only a single premises and no part of the Common Areas is excluded/);
  assert.ok(shared[0].topics.includes("leaseforms.premises.common-areas"));
  assert.ok(shared[0].topics.includes("leaseforms.maintenance.building-systems"));
  assert.ok(shared[0].topics.includes("leaseforms.expenses.capital-expenditures"));
  for(const id of shared[0].topics){
    assert.ok(topics.find(t=>t.id===id)?.records[4].some(r=>r.href==="/admin/terms#"+shared[0].id));
  }
  const replacements=drafts.filter(d=>d.id==="leaseforms.term.replacement");
  assert.deepEqual(replacements.map(d=>d.revision),[4,3,2,1]);
  assert.match(replacements[0].text,/at least comparable in quality, capacity and functionality/);
  assert.match(replacements[0].text,/original specifications when new/);
  assert.match(replacements[0].text,/refurbished or reconditioned item qualifies if it meets these requirements, unless an applicable provision of this Lease requires a new item/);
  assert.doesNotMatch(replacements[1].text,/refurbished/);
  assert.doesNotMatch(replacements[2].text,/original specifications/);
  assert.match(replacements[3].text,/substantially the same function/);
  assert.equal((await terms({op:"save",id:replacements[0].id,revision:4,text:"Owner revision"})).status,200);
  const repairs=drafts.filter(d=>d.id==="leaseforms.term.repair");
  assert.deepEqual(repairs.map(d=>d.revision),[3,2,1]);
  assert.match(repairs[0].text,/at least comparable in quality, capacity and functionality/);
  assert.match(repairs[0].text,/component’s original specifications when new/);
  assert.match(repairs[0].text,/refurbished or reconditioned component qualifies if it meets these requirements/);
  assert.match(repairs[0].text,/Neither the cost of the work nor its cost relative to Replacement/);
  const {id,revision}=repairs[0];
  const edit={op:"save",id,revision,text:"Private repair test"};
  assert.equal((await terms({...edit,text:" "})).status,422);
  assert.equal((await terms({...edit,id:"unknown"})).status,409);
  assert.equal((await terms(edit)).status,200);
  assert.equal((await terms(edit)).status,409);
  await db.exec(schema);
  assert.deepEqual((await terms()).data.filter(t=>t.id===id).map(t=>t.text),[edit.text,...repairs.map(t=>t.text)]);
  assert.equal((await terms()).data.find(t=>t.id===replacements[0].id).text,"Owner revision");
  const release=readFileSync(new URL("./replacement-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(release.replace("must use a new item","may use a new item")),/Approved wording mismatch/);
  const path="maintenance/replacement-standard.json";
  assert.equal((await snapshot(db)).libraries[path],undefined);
  await db.exec(release);
  await db.exec(release);
  const approved=(await snapshot(db)).libraries[path].versions;
  assert.equal(approved.length,2);
  assert.equal(approved[0].text,replacements[0].text);
  assert.ok(approved[1].optional);
  assert.match(approved[1].text,/^Each Replacement of \{coveredItems\}/);
  assert.ok(approved.every(v=>v.status==="approved"&&v.reviewerId==="owner"&&
    v.approvalRef==="owner-2026-12-23-replacement-and-new-items"));
  const repairRelease=readFileSync(new URL("./repair-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(repairRelease.replace("must be new","may be new")),/Approved wording mismatch/);
  const repairPath="maintenance/repair-standard.json";
  assert.equal((await snapshot(db)).libraries[repairPath],undefined);
  await db.exec(repairRelease);
  await db.exec(repairRelease);
  const signed=(await snapshot(db)).libraries[repairPath].versions;
  assert.equal(signed.length,2);
  assert.equal(signed[0].text,repairs[0].text);
  assert.equal(signed[1].text,"Each component replaced in connection with the Repair of {coveredItems} must be new and satisfy all requirements in the definition of Repair. Refurbished or reconditioned components do not qualify.");
  assert.ok(signed[1].optional);
  assert.ok(signed.every(v=>v.status==="approved"&&v.reviewerId==="owner"&&
    v.approvalRef==="owner-2026-12-23-repair-and-new-components"));
  const maintenanceRelease=readFileSync(new URL("./maintenance-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(maintenanceRelease.replace("shall perform","may perform")),/Approved wording mismatch/);
  const maintenancePath="maintenance/maintenance-standard.json";
  assert.equal((await snapshot(db)).libraries[maintenancePath],undefined);
  await db.exec(maintenanceRelease);
  await db.exec(maintenanceRelease);
  const maintenance=(await snapshot(db)).libraries[maintenancePath].versions;
  assert.equal((await db.query("SELECT count(*)::int AS n FROM standard_clause_versions WHERE wording=$1",[shared[0].text])).rows[0].n,0);
  const sharedRelease=readFileSync(new URL("./shared-building-systems-release.sql",import.meta.url),"utf8");
  const dutyRelease=readFileSync(new URL("./shared-building-systems-maintenance-release.sql",import.meta.url),"utf8");
  const repairDutyRelease=readFileSync(new URL("./shared-building-systems-repair-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(repairDutyRelease),/Release both approved definitions/);
  const replacementDutyRelease=readFileSync(new URL("./shared-building-systems-replacement-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(replacementDutyRelease),/Release both approved definitions/);
  const paymentRelease=readFileSync(new URL("./shared-building-systems-initial-payment-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(paymentRelease),/Release all four approved definitions/);
  await assert.rejects(db.exec(dutyRelease),/Release both approved definitions/);
  await assert.rejects(db.exec(sharedRelease.replace("or any part","and any part")),/does not match sign-off/);
  await db.exec(sharedRelease);
  await db.exec(sharedRelease);
  const systems=(await snapshot(db)).libraries["maintenance/shared-building-systems.json"].versions;
  assert.equal(systems.length,1);
  assert.equal(systems[0].text,shared[0].text);
  assert.equal(systems[0].status,"approved");
  assert.equal(systems[0].reviewerId,"owner");
  assert.equal(systems[0].approvalRef,"owner-2026-12-23-shared-building-systems");
  await assert.rejects(db.exec(dutyRelease.replace("Landlord shall","Tenant shall")),/Approved wording mismatch/);
  await db.exec(dutyRelease);
  await db.exec(dutyRelease);
  const duties=(await snapshot(db)).libraries["maintenance/shared-building-systems-maintenance.json"].versions;
  assert.equal(duties.length,1);
  assert.equal(duties[0].text,"Landlord shall perform or cause to be performed all Maintenance of the Shared Building Systems.");
  assert.equal(duties[0].maintain,"landlord");
  assert.equal(duties[0].status,"approved");
  assert.equal(duties[0].reviewerId,"owner");
  assert.equal(duties[0].approvalRef,"owner-2026-12-23-shared-building-systems-maintenance");
  await assert.rejects(db.exec(repairDutyRelease.replace("Landlord shall","Tenant shall")),/Approved wording mismatch/);
  await db.exec(repairDutyRelease);
  await db.exec(repairDutyRelease);
  const repairDuties=(await snapshot(db)).libraries["maintenance/shared-building-systems-repair.json"].versions;
  assert.equal(repairDuties.length,1);
  assert.equal(repairDuties[0].text,"Landlord shall perform or cause to be performed all Repair of the Shared Building Systems.");
  assert.equal(repairDuties[0].repair,"landlord");
  assert.deepEqual(repairDuties[0].requiresTerms,["leaseforms.term.repair","leaseforms.term.shared-building-systems"]);
  assert.equal(repairDuties[0].status,"approved");
  assert.equal(repairDuties[0].reviewerId,"owner");
  assert.equal(repairDuties[0].approvalRef,"owner-2026-12-23-shared-building-systems-repair");
  await assert.rejects(db.exec(replacementDutyRelease.replace("Landlord shall","Tenant shall")),/Approved wording mismatch/);
  await db.exec(replacementDutyRelease);
  await db.exec(replacementDutyRelease);
  const replacementDuties=(await snapshot(db)).libraries["maintenance/shared-building-systems-replacement.json"].versions;
  assert.equal(replacementDuties.length,1);
  const [duty]=replacementDuties;
  assert.equal(duty.text,"Landlord shall perform or cause to be performed all Replacement of the Shared Building Systems.");
  assert.equal(duty.replace,"landlord");
  assert.deepEqual(duty.requiresTerms,["leaseforms.term.replacement","leaseforms.term.shared-building-systems"]);
  assert.equal(duty.status,"approved");
  assert.equal(duty.reviewerId,"owner");
  assert.equal(duty.approvalRef,"owner-2026-12-24-shared-building-systems-replacement");
  assert.equal(duty.invoicePayer,undefined);
  assert.equal(duty.recovery,undefined);
  await assert.rejects(db.exec(paymentRelease.replace("only to the extent","to the extent")),/Approved wording mismatch/);
  const damageRelease=readFileSync(new URL("./shared-building-systems-tenant-damage-release.sql",import.meta.url),"utf8");
  const priorityRelease=readFileSync(new URL("./shared-building-systems-tenant-damage-priority-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(damageRelease),/Initial Payment before tenant damage/);
  await db.exec(paymentRelease);
  await db.exec(paymentRelease);
  const payments=(await snapshot(db)).libraries["maintenance/shared-building-systems-initial-payment.json"].versions;
  assert.equal(payments.length,1);
  const [payment]=payments;
  assert.equal(payment.text,"Landlord shall pay all amounts due to contractors, suppliers and other service providers for the Maintenance, Repair and Replacement of the Shared Building Systems. Tenant shall reimburse Landlord only to the extent expressly provided in this Lease.");
  assert.equal(payment.invoicePayer,"landlord");
  assert.equal(payment.recovery,undefined);
  assert.equal(payment.status,"approved");
  assert.equal(payment.reviewerId,"owner");
  assert.equal(payment.approvalRef,"owner-2026-12-24-shared-building-systems-initial-payment");
  for(const phrase of ["only to the extent","thirty (30) days","copies of the applicable invoices",
    "evidence of Landlord’s payment","an itemized statement"]){
    await assert.rejects(db.exec(damageRelease.replace(phrase,"changed")),/Approved wording mismatch/);
  }
  await assert.rejects(db.exec(priorityRelease),/before its priority clause/);
  await db.exec(damageRelease);
  await db.exec(damageRelease);
  const damageRows=(await snapshot(db)).libraries["maintenance/shared-building-systems-tenant-damage.json"].versions;
  assert.equal(damageRows.length,1);
  const [damage]=damageRows;
  assert.equal(damage.approvedTextSha256,"59b3d195e452f7e75ad5aa99357886dcccb326c435966bad37e0c67d6dd7875f");
  assert.equal(damage.status,"approved");
  assert.equal(damage.reviewerId,"owner");
  assert.equal(damage.approvalRef,"owner-2026-12-24-shared-building-systems-tenant-damage");
  await assert.rejects(db.exec(priorityRelease.replace("All other costs","Some other costs")),/Approved wording mismatch/);
  await db.exec(priorityRelease);
  await db.exec(priorityRelease);
  const priorityRows=(await snapshot(db)).libraries["maintenance/shared-building-systems-tenant-damage-priority.json"].versions;
  assert.equal(priorityRows.length,1);
  const [priority]=priorityRows;
  assert.equal(priority.text,"No limitation on ordinary expense recovery under this Lease limits Tenant’s reimbursement obligation under the Tenant-Caused Damage to Shared Building Systems provision. This exception applies even if the expense is included in Base Rent, excluded from recovery or subject to a cap, proportionate share or amortization requirement. All other costs remain subject to the ordinary expense recovery provisions of this Lease.");
  assert.equal(priority.status,"approved");
  assert.equal(priority.requiresClause,damage.id);
  assert.equal(priority.reviewerId,"owner");
  assert.equal(priority.approvalRef,"owner-2026-12-24-shared-building-systems-tenant-damage-priority");
  assert.equal(damage.requiresClause,payment.id);
  assert.equal(damage.text.split("\n\n")[2],"Tenant shall pay the amount due within thirty (30) days after receiving copies of the applicable invoices, evidence of Landlord’s payment and an itemized statement identifying the conduct giving rise to Tenant’s responsibility and showing the calculation of the amount due.");
  assert.equal(maintenance.length,2);
  assert.equal(maintenance[0].text,drafts.find(t=>t.name==="Maintenance"&&t.revision===2).text);
  assert.equal(maintenance[1].text,"This provision applies to {coveredItems}. For each covered item, the party responsible for Maintenance shall perform or cause to be performed all Maintenance recommended by the manufacturer in accordance with the manufacturer’s recommended methods and service intervals.");
  assert.ok(maintenance[1].optional);
  assert.ok(maintenance.every(v=>v.status==="approved"&&v.reviewerId==="owner"&&
    v.approvalRef==="owner-2026-12-23-maintenance-and-manufacturer-recommendations"));
  assert.equal((await db.query("SELECT count(*)::int AS n FROM standard_clause_versions WHERE wording=$1",[edit.text])).rows[0].n,0);
  assert.ok((await db.query("SELECT bool_and(has_table_privilege('postgres','standard_term_drafts',p)) AS ok FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p")).rows[0].ok);
  assert.equal(new Set(topics.map(t=>t.id)).size,topics.length);
  const {classification,elementTopics,ruleSubject,templateFamilies}=await import("./taxonomy.mjs");
  assert.equal(classification(repairDuties[0].id).topicId,"leaseforms.maintenance.building-systems");
  assert.equal(classification(duty.id).topicId,"leaseforms.maintenance.building-systems");
  assert.equal(classification(payment.id).topicId,"leaseforms.maintenance.building-systems");
  assert.equal(classification(damage.id).topicId,"leaseforms.maintenance.building-systems");
  assert.equal(classification(priority.id).topicId,"leaseforms.maintenance.building-systems");
  const boundaryRelease=readFileSync(new URL("./hvac-responsibility-boundary-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(boundaryRelease),/boundary prerequisites/);
  await db.transaction(tx=>publishHvacFilters(tx,owner));
  await assert.rejects(db.exec(boundaryRelease.replace("exclusively ","")),/Approved wording mismatch/);
  await db.exec(boundaryRelease);
  await db.exec(boundaryRelease);
  const boundaries=(await snapshot(db)).libraries["maintenance/hvac-responsibility-boundary.json"].versions;
  assert.equal(boundaries.length,1);
  const [boundary]=boundaries;
  assert.equal(boundary.text,"Tenant’s obligations concerning HVAC filters and HVAC Service Agreements shall apply only to HVAC systems, equipment and components serving exclusively the Leased Premises. Landlord shall remain responsible for the Maintenance of all HVAC systems, equipment and components constituting Shared Building Systems, regardless of their physical location.");
  assert.equal(boundary.status,"approved");
  assert.equal(boundary.reviewerId,"owner");
  assert.equal(boundary.approvalRef,"owner-2026-12-24-hvac-responsibility-boundary");
  assert.equal(classification(boundary.id).topicId,"leaseforms.maintenance.hvac");
  const moved={
    "security-deposit":"rent.deposit-terms",
    "miscellaneous.jury-trial-waiver":"defaults.jury-trial-waiver",
    "execution.execution-and-landlord-signatures":"parties.landlord-signatures",
    "execution.tenant-signatures":"parties.tenant-signatures",
    "execution.preparer-identification":"general.document-preparation",
    "miscellaneous.representation-and-conflict-waiver":"general.representation-and-conflicts",
    "miscellaneous.counterparts":"general.counterparts"
  };
  for(const [stem,key] of Object.entries(moved)){
    const id="leaseforms."+stem+"@1",topicId="leaseforms."+key;
    assert.equal(classification(id).topicId,topicId);
    assert.equal(elementTopics([id])[0].topicId,topicId);
    assert.ok(templateFamilies("lease").flatMap(f=>f.topics).some(t=>t.id===topicId));
    assert.ok(topics.find(t=>t.id===topicId).records[0].length);
  }
  assert.equal(ruleSubject({family:"Execution and Authority",topic:"Signatures"}).family,"Parties and Agreement");
  assert.equal(ruleSubject({family:"Execution",topic:"Counterparts"}).family,"General Provisions");
  assert.equal(ruleSubject({family:"Security Deposits",topic:"Deposit Terms"}).family,"Rent, Payments and Deposits");
  assert.equal(ruleSubject({family:"Dispute Resolution",topic:"Jury Trial Waiver"}).family,"Defaults, Remedies and Dispute Resolution");
  assert.ok(data.families.some(f=>f.id==="leaseforms.surrender"));
  const topic="leaseforms.maintenance.hvac";
  const hvac=topics.find(t=>t.id===topic);
  assert.equal(hvac.records[2].length,13);
  assert.equal(hvac.records[4].length,4);
  const create={op:"create",topic,name:"Test Duty",text:"Private example"};
  assert.equal((await terms({...create,topic:"missing"})).status,422);
  assert.equal((await terms({...create,grant:"bad"})).status,403);
  assert.equal((await terms(create)).status,200);
  assert.equal((await terms({...create,name:" test duty "})).status,409);
  assert.ok((await call({op:"list"})).data.families.flatMap(f=>f.topics)
    .find(t=>t.id===topic).records[4].some(r=>r.href==="/admin/terms#leaseforms.term.test-duty"));
  assert.ok(hvac.records[4].every(t=>t.href.startsWith("/admin/terms#")));
  assert.ok(hvac.records[0].length&&hvac.records[3].length);
  assert.ok(topics.some(t=>t.records[1].length));
  assert.deepEqual(hvac.progress,Array(5).fill("Not reviewed"));
  const save={op:"save",topic,revision:0,progress:["Inventoried","Proposed","Owner review","Not applicable","Proposed"],evidence:"Example exclusion",decision:"Check service"};
  assert.equal((await call({...save,topic:"unknown"})).status,422);
  assert.equal((await call({...save,progress:save.progress.slice(0,4)})).status,422);
  assert.equal((await call({...save,evidence:""})).status,422);
  assert.equal((await call({...save,progress:Array(5).fill("Complete")})).status,422);
  assert.equal((await call(save)).status,200);
  assert.equal((await call(save)).status,409);
  assert.equal((await call({...save,revision:1,decision:"",progress:Array(5).fill("Complete")})).status,200);
  await db.exec(schema);
  const saved=(await call({op:"list"})).data.families.flatMap(f=>f.topics);
  assert.equal(saved.find(t=>t.id===topic).revision,2);
  assert.equal(saved.filter(t=>t.revision).length,1);
  for(const old of ["execution.signatures","security-deposit.deposit-terms"]){
    await db.query("INSERT INTO standard_topic_progress(topic,revision,stages,evidence,decision,editor) VALUES($1,2,$2,'Prior work','',$3)",
      ["leaseforms."+old,JSON.stringify(Array(4).fill("Complete")),owner]);
  }
  await db.exec(schema);
  await db.exec(schema);
  const after=(await call({op:"list"})).data.families.flatMap(f=>f.topics);
  assert.equal(after.find(t=>t.id==="leaseforms.rent.deposit-terms").progress[0],"Complete");
  assert.deepEqual(after.find(t=>t.id==="leaseforms.rent.deposit-terms").progress,
    ["Complete","Complete","Complete","Complete","Not reviewed"]);
  for(const side of ["tenant","landlord"]){
    const record=after.find(t=>t.id==="leaseforms.parties."+side+"-signatures");
    assert.equal(record.progress[0],"Owner review");
    assert.ok(record.decision);
    assert.equal(record.evidence,"Prior work");
  }
  assert.equal((await db.query("SELECT bool_and(has_table_privilege('postgres','standard_topic_progress',p)) AS ok FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p")).rows[0].ok,true);
});

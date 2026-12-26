import {seedDecisions,history} from "./decisions.mjs";
import { migrate } from "./migrate.mjs";
import { readLibrary, review } from "./library-review.mjs";
import { snapshot } from "./clauses.mjs";
import { publishHvacFilters, publishSharedDamage } from "./hvac-neglect-release.mjs";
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
  await seedDecisions(db);
  await seedDecisions(db);
  const data=(await call({op:"list"})).data;
  assert.equal(data.decisions.length,history.length);
  {
    const waiver=data.decisions.find(d=>d.id==="DEC-CONSEQUENTIAL");
    assert.equal(waiver.outcome,"Omitted");
    const {id,supersedes,origin,recorded,...entry}=waiver;
    const record={op:"record",entry:{...entry,date:"2026-12-26",detail:"Synthetic decision for testing."},supersedes:id};
    assert.equal((await call({...record,grant:"bad"})).status,403);
    assert.equal((await call({...record,entry:{...record.entry,topics:["invalid"]}})).status,422);
    const recordedResult=await call(record);
    assert.equal(recordedResult.data.decisions[0].supersedes,id);
    assert.equal((await call(record)).status,409);
    assert.equal((await call({op:"list"})).data.decisions.length,history.length+1);
    await assert.rejects(db.query("DELETE FROM standard_owner_decisions"),/cannot be changed/);
    await assert.rejects(db.query("UPDATE standard_owner_decisions SET entry='{}'"),/cannot be changed/);
  }
  const topics=data.families.flatMap(f=>f.topics);
  assert.equal((await db.query("SELECT bool_and(has_table_privilege('postgres','standard_owner_decisions',p)) AS ok FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p")).rows[0].ok,true);
  assert.equal(data.families.length,22);
  assert.equal(topics.length,108);
  assert.equal(topics.flatMap(t=>t.progress).length,540);
  const terms=payload=>call({action:"terms",op:"list",...payload});
  assert.equal((await terms({grant:"bad"})).status,403);
  const drafts=(await terms()).data;
  assert.deepEqual([...new Set(drafts.map(d=>d.name))],["Additional Rent","Breach","Building","Business Day","Calendar Day","Event of Default","Leased Premises","Maintenance","Property","Rent","Repair","Replacement","Shared Building Systems"]);
  for(const id of ["leaseforms.term.breach","leaseforms.term.event-of-default"]){
    assert.deepEqual(drafts.filter(d=>d.id===id).map(d=>d.revision),[1]);
    for(const topicId of ["leaseforms.defaults.tenant-default","leaseforms.defaults.landlord-default","leaseforms.defaults.remedies"]){
      assert.ok(topics.find(t=>t.id===topicId).records[4].some(r=>r.href==="/admin/terms#"+id));
    }
    assert.equal((await db.query("SELECT id FROM standard_clause_versions WHERE id LIKE $1",[id+"@%"])).rows.length,0);
  }
  assert.ok(topics.find(t=>t.id==="leaseforms.general.force-majeure").records[4]
    .some(r=>r.href==="/admin/terms#leaseforms.term.breach"));
  const calendarDraft=drafts.find(d=>d.id==="leaseforms.term.calendar-day");
  assert.equal(calendarDraft.text,"“Calendar Day” means any day of the calendar year, including Saturdays, Sundays and legal holidays.");
  for(const topicId of ["leaseforms.general.deadlines","leaseforms.rent.late-charges","leaseforms.rent.payment-and-acceptance","leaseforms.notices.delivery"]){
    assert.ok(topics.find(t=>t.id===topicId).records[4].some(r=>r.href.endsWith("#"+calendarDraft.id)));
  }
  const businessDraft=drafts.find(d=>d.id==="leaseforms.term.business-day");
  assert.equal(businessDraft.text,"“Business Day” means any day other than a Saturday, Sunday or legal holiday on which national banking institutions are generally closed for business in the state in which the Leased Premises are located.");
  for(const topicId of [
    "leaseforms.general.deadlines",
    "leaseforms.rent.late-charges",
    "leaseforms.rent.returned-payments",
    "leaseforms.options-and-preferential-rights.renewal-and-extension",
    "leaseforms.options-and-preferential-rights.first-refusal",
    "leaseforms.financing.estoppel-certificates",
    "leaseforms.financing.financing-documentation"
  ]){
    assert.ok(topics.find(t=>t.id===topicId).records[4].some(r=>r.href.endsWith("#"+businessDraft.id)));
  }
  const rentDraft=drafts.find(d=>d.id==="leaseforms.term.rent");
  assert.equal(rentDraft.text,"“Rent” means Base Rent and Additional Rent, collectively.");
  for(const topicId of ["leaseforms.rent.base-rent","leaseforms.rent.additional-rent","leaseforms.rent.payment-and-acceptance"]){
    assert.ok(topics.find(t=>t.id===topicId).records[4].some(r=>r.href.endsWith("#"+rentDraft.id)));
  }
  const additionalDraft=drafts.find(d=>d.id==="leaseforms.term.additional-rent");
  assert.equal(additionalDraft.text,"“Additional Rent” means all amounts, other than Base Rent, that Tenant is obligated to pay to Landlord under this Lease, whether or not expressly designated as Additional Rent, except to the extent expressly excluded from Additional Rent under this Lease.");
  assert.ok(additionalDraft.topics.includes("leaseforms.rent.additional-rent"));
  assert.ok(topics.find(t=>t.id==="leaseforms.rent.additional-rent").records[4].some(r=>r.name.startsWith("Additional Rent")));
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
  // This procedure can be published independently of any one liability provision.
  const tenantReimbursementRelease=readFileSync(new URL("./tenant-damage-reimbursement-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.transaction(tx=>publishSharedDamage(tx,owner)),/tenant-damage-reimbursement@1/);
  await assert.rejects(db.exec(tenantReimbursementRelease.replace("actually paid","incurred")),/Approved wording mismatch/);
  await db.exec(tenantReimbursementRelease);
  await db.exec(tenantReimbursementRelease);
  const procedures=(await snapshot(db)).libraries["maintenance/tenant-damage-reimbursement.json"].versions;
  assert.equal(procedures.length,1);
  const [tenantReimbursement]=procedures;
  assert.equal(tenantReimbursement.text,"Except as otherwise expressly provided in this Lease, whenever Tenant is responsible under this Lease for damage or expenses for which Landlord has paid, Tenant shall reimburse Landlord for the reasonable and necessary costs actually paid by Landlord to the extent attributable to Tenant’s responsibility.\n\nLandlord shall deduct insurance proceeds, warranty payments, rebates and other credits or reimbursements attributable to the same costs and shall credit Tenant for any amounts previously paid by Tenant. Landlord shall make any corresponding adjustments necessary to prevent duplicate recovery.\n\nLandlord shall provide Tenant with copies of applicable invoices, evidence of Landlord’s payment and an itemized statement identifying the basis for Tenant’s responsibility and showing the calculation of the amount due.\n\nTenant shall reimburse Landlord within thirty (30) days after receiving such documentation.");
  assert.equal(tenantReimbursement.status,"approved");
  assert.equal(tenantReimbursement.reviewerId,"owner");
  assert.equal(tenantReimbursement.approvalRef,"owner-2026-12-24-tenant-damage-reimbursement");
  const noticeRelease=readFileSync(new URL("./landlord-work-notice-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(noticeRelease),/landlord work notice definitions/);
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
  const sharedBoundaryRelease=readFileSync(new URL("./shared-building-systems-responsibility-boundary-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(sharedBoundaryRelease),/shared systems boundary prerequisites/);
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
  const exclusionRelease=readFileSync(new URL("./building-systems-exclusion-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(exclusionRelease),/shared responsibility boundary/);
  await assert.rejects(db.exec(sharedBoundaryRelease.replace("no obligation","an obligation")),/Approved wording mismatch/);
  await db.exec(sharedBoundaryRelease);
  await db.exec(sharedBoundaryRelease);
  const sharedBoundaries=(await snapshot(db)).libraries["maintenance/shared-building-systems-responsibility-boundary.json"].versions;
  assert.equal(sharedBoundaries.length,1);
  const [sharedBoundary]=sharedBoundaries;
  assert.equal(sharedBoundary.text,"Notwithstanding any contrary provision of this Lease, Tenant shall have no obligation to perform or arrange for the Maintenance, Repair or Replacement of Shared Building Systems. Landlord’s responsibility for such work shall remain unaffected by the location of any Shared Building System or by any general or specific allocation of maintenance, repair or replacement responsibilities to Tenant.\n\nNothing in this provision shall relieve Tenant of any obligation expressly imposed under this Lease to reimburse Landlord for expenses relating to Shared Building Systems.");
  assert.equal(sharedBoundary.status,"approved");
  assert.equal(sharedBoundary.reviewerId,"owner");
  assert.equal(sharedBoundary.approvalRef,"owner-2026-12-24-shared-building-systems-responsibility-boundary");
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
  await assert.rejects(db.transaction(tx=>publishSharedDamage(tx,owner)),/tenant-damage-priority@1/);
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
  const additionalRelease=readFileSync(new URL("./additional-rent-release.sql",import.meta.url),"utf8");
  const rentRelease=readFileSync(new URL("./rent-release.sql",import.meta.url),"utf8");
  const offsetsRelease=readFileSync(new URL("./deductions-and-offsets-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(offsetsRelease),/approved Rent definition first/);
  const methodsRelease=readFileSync(new URL("./payment-methods-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(methodsRelease),/approved Rent definition first/);
  const rentTimingRelease=readFileSync(new URL("./payment-of-rent-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(rentTimingRelease),/Additional Rent definition first/);
  const rentExclusionsRelease=readFileSync(new URL("./additional-rent-exclusions-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(rentExclusionsRelease),/Additional Rent definition first/);
  await assert.rejects(db.exec(rentRelease),/Additional Rent definition first/);
  await assert.rejects(db.exec(additionalRelease.replace("other than Base Rent","including Base Rent")),/does not match sign-off/);
  await db.exec(additionalRelease);
  await db.exec(additionalRelease);
  const additionalVersions=(await snapshot(db)).libraries["rent/additional-rent.json"].versions;
  assert.equal(additionalVersions.length,1);
  const [additional]=additionalVersions;
  assert.equal(additional.text,additionalDraft.text);
  assert.equal(additional.termId,additionalDraft.id);
  assert.equal(additional.sourceDraft,1);
  assert.equal(additional.status,"approved");
  assert.equal(additional.reviewerId,"owner");
  assert.equal(additional.approvalRef,"owner-2026-12-24-additional-rent");
  assert.equal(classification(additional.id).topicId,"leaseforms.rent.additional-rent");
  await assert.rejects(db.exec(rentTimingRelease),/approved Rent definition first/);
  await assert.rejects(db.exec(rentRelease.replace("and Additional Rent","or Additional Rent")),/does not match sign-off/);
  await db.exec(rentRelease);
  await db.exec(rentRelease);
  const rentVersions=(await snapshot(db)).libraries["rent/rent.json"].versions;
  assert.equal(rentVersions.length,1);
  const [rentTerm]=rentVersions;
  assert.equal(rentTerm.text,rentDraft.text);
  assert.equal(rentTerm.termId,rentDraft.id);
  assert.equal(rentTerm.status,"approved");
  assert.equal(rentTerm.reviewerId,"owner");
  assert.equal(rentTerm.approvalRef,"owner-2026-12-24-rent");
  assert.deepEqual(rentTerm.requiresTerms,[additional.termId]);
  assert.equal(classification(rentTerm.id).topicId,"leaseforms.rent.base-rent");
  await assert.rejects(db.exec(rentExclusionsRelease.replace("shall not alter","shall alter")),/Approved wording mismatch/);
  await db.exec(rentExclusionsRelease);
  await db.exec(rentExclusionsRelease);
  const rentExclusions=(await snapshot(db)).libraries["rent/additional-rent-exclusions.json"].versions;
  assert.equal(rentExclusions.length,1);
  const [rentExclusion]=rentExclusions;
  assert.equal(rentExclusion.text,"Additional Rent shall not include any security deposit, any amount required to replenish a security deposit or any other refundable deposit or amount held by Landlord as security for Tenant’s performance of its obligations under this Lease.\n\nThe application of any such amount to the payment of an obligation under this Lease shall not alter the classification of the underlying obligation.");
  assert.equal(rentExclusion.status,"approved");
  assert.equal(rentExclusion.reviewerId,"owner");
  assert.equal(rentExclusion.approvalRef,"owner-2026-12-24-additional-rent-exclusions");
  assert.deepEqual(rentExclusion.requiresTerms,[additional.termId]);
  assert.equal(classification(rentExclusion.id).topicId,"leaseforms.rent.additional-rent");
  await assert.rejects(db.exec(rentTimingRelease.replace("thirty (30)","ten (10)")),/Approved wording mismatch/);
  await db.exec(rentTimingRelease);
  await db.exec(rentTimingRelease);
  const timingVersions=(await snapshot(db)).libraries["rent/payment-of-rent.json"].versions;
  assert.equal(timingVersions.length,1);
  const [rentTiming]=timingVersions;
  assert.equal(rentTiming.text,"Tenant shall pay Base Rent in accordance with the payment schedule set forth in this Lease.\n\nTenant shall pay Additional Rent when due under the applicable provisions of this Lease. If no payment deadline is expressly provided, Tenant shall pay such Additional Rent within thirty (30) days after receiving a written statement from Landlord identifying the amount due and the basis for the charge, together with reasonable supporting documentation.");
  assert.equal(rentTiming.status,"approved");
  assert.equal(rentTiming.reviewerId,"owner");
  assert.equal(rentTiming.approvalRef,"owner-2026-12-24-payment-of-rent");
  assert.deepEqual(rentTiming.requiresTerms,[rentTerm.termId,additional.termId]);
  assert.equal(classification(rentTiming.id).topicId,"leaseforms.rent.payment-and-acceptance");
  const instructionsRelease=readFileSync(new URL("./payment-instruction-changes-release.sql",import.meta.url),"utf8");
  const receiptRelease=readFileSync(new URL("./receipt-of-payment-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(receiptRelease),/Payment Methods provision first/);
  await assert.rejects(db.exec(instructionsRelease),/Payment Methods provision first/);
  await assert.rejects(db.exec(methodsRelease.replace("Tenant may elect","Landlord may elect")),/Approved wording mismatch/);
  await db.exec(methodsRelease);
  await db.exec(methodsRelease);
  const methodVersions=(await snapshot(db)).libraries["rent/payment-methods.json"].versions;
  assert.equal(methodVersions.length,1);
  const [methods]=methodVersions;
  assert.equal(methods.text,"Tenant shall pay Rent using one or more of the payment methods designated in the Payment Schedule and in accordance with the applicable payment instructions provided by Landlord.\n\nIf more than one payment method is designated, Tenant may elect among the designated methods, subject to any contrary provision of this Lease.\n\nLandlord shall provide Tenant with the information reasonably necessary to make payments using each designated payment method.");
  assert.equal(methods.status,"approved");
  assert.equal(methods.reviewerId,"owner");
  assert.equal(methods.approvalRef,"owner-2026-12-24-payment-methods");
  assert.deepEqual(methods.requiresTerms,[rentTerm.termId]);
  assert.equal(methods.requiresSchedule,"leaseforms.rent.payment-schedule");
  assert.equal(classification(methods.id).topicId,"leaseforms.rent.payment-and-acceptance");
  await assert.rejects(db.exec(offsetsRelease.replace("or otherwise required by applicable law","")),/Approved wording mismatch/);
  await db.exec(offsetsRelease);
  await db.exec(offsetsRelease);
  const offsetVersions=(await snapshot(db)).libraries["rent/deductions-and-offsets.json"].versions;
  assert.equal(offsetVersions.length,1);
  const [offsets]=offsetVersions;
  assert.equal(offsets.text,"Except as expressly provided in this Lease, authorized in writing by Landlord or otherwise required by applicable law, Tenant shall pay Rent without deduction, offset or withholding.\n\nTenant’s obligation to pay Rent shall be independent of any claim Tenant may have against Landlord. Nothing in this provision shall limit Tenant’s right to pursue any claim or remedy otherwise available to Tenant.");
  assert.equal(offsets.status,"approved");
  assert.equal(offsets.reviewerId,"owner");
  assert.equal(offsets.approvalRef,"owner-2026-12-24-deductions-and-offsets");
  assert.deepEqual(offsets.requiresTerms,[rentTerm.termId]);
  assert.equal(classification(offsets.id).topicId,"leaseforms.rent.payment-and-acceptance");
  await assert.rejects(db.exec(instructionsRelease.replace("ten (10)","five (5)")),/Approved wording mismatch/);
  await db.exec(instructionsRelease);
  await db.exec(instructionsRelease);
  const instructions=(await snapshot(db)).libraries["rent/payment-instruction-changes.json"].versions;
  assert.equal(instructions.length,1);
  const [instructionChanges]=instructions;
  assert.equal(instructionChanges.text,"Landlord may change the payment address, account information or other payment instructions applicable to any designated payment method by providing Tenant with at least ten (10) days’ prior written notice in accordance with the notice provisions of this Lease.\n\nTenant shall be entitled to independently verify any change in payment instructions using previously established contact information for Landlord. Landlord shall reasonably cooperate with such verification.\n\nTenant shall not be in default for making payment in accordance with previously effective payment instructions before the effective date of the change or while awaiting verification of the revised instructions, provided Tenant has promptly requested and diligently pursued such verification.\n\nNo change in payment instructions shall add, eliminate or require a change in any designated payment method without the written agreement of Landlord and Tenant, except as otherwise expressly provided in this Lease.");
  assert.equal(instructionChanges.status,"approved");
  assert.equal(instructionChanges.reviewerId,"owner");
  assert.equal(instructionChanges.approvalRef,"owner-2026-12-24-payment-instruction-changes");
  assert.equal(instructionChanges.requiresClause,methods.id);
  assert.equal(instructionChanges.noticeProvision,"leaseforms.notices.notice-delivery");
  assert.equal(classification(instructionChanges.id).topicId,"leaseforms.rent.payment-and-acceptance");
  const dishonorRelease=readFileSync(new URL("./replacement-of-dishonored-payments-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(dishonorRelease),/Receipt of Payment provision first/);
  const repeatedRelease=readFileSync(new URL("./repeated-dishonored-payments-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(repeatedRelease),/Receipt of Payment provision first/);
  await assert.rejects(db.exec(receiptRelease.replace("confirms acceptance","confirms initiation")),/Approved wording mismatch/);
  await db.exec(receiptRelease);
  await db.exec(receiptRelease);
  const receipts=(await snapshot(db)).libraries["rent/receipt-of-payment.json"].versions;
  assert.equal(receipts.length,1);
  const [receipt]=receipts;
  assert.equal(receipt.text,"Except as otherwise expressly provided in this Lease, payment shall be deemed received as follows:\n\n| Payment method | Date of receipt |\n|---|---|\n| Cash | When delivered to Landlord or its authorized representative. |\n| Check or certified funds | When delivered to Landlord or its authorized representative, subject to collection. |\n| ACH or wire transfer | When funds are credited to Landlord’s designated account. |\n| Electronic payment portal | When the designated portal confirms acceptance of the payment, subject to successful processing. |\n| Other authorized method | As specified in the Payment Schedule. |\n\nThe mailing or initiation of a payment shall not, by itself, constitute receipt of payment.\n\nAny payment subsequently dishonored, rejected, reversed or otherwise not successfully collected shall be deemed not to have been received, except to the extent such failure results from Landlord’s acts or omissions.");
  assert.equal(receipt.status,"approved");
  assert.equal(receipt.reviewerId,"owner");
  assert.equal(receipt.approvalRef,"owner-2026-12-24-receipt-of-payment");
  assert.equal(receipt.requiresClause,methods.id);
  assert.equal(receipt.requiresSchedule,methods.requiresSchedule);
  assert.deepEqual(receipt.operativeTable.rowMethods,[["cash"],["check","certified-funds"],["ach","wire"],["portal"],["other"]]);
  assert.equal(classification(receipt.id).topicId,"leaseforms.rent.payment-and-acceptance");
  await assert.rejects(db.exec(dishonorRelease.replace("business days","days")),/Approved wording mismatch/);
  await db.exec(dishonorRelease);
  await db.exec(dishonorRelease);
  const dishonorVersions=(await snapshot(db)).libraries["rent/replacement-of-dishonored-payments.json"].versions;
  assert.equal(dishonorVersions.length,1);
  const [dishonor]=dishonorVersions;
  assert.equal(dishonor.text,"If any payment made by Tenant is dishonored, rejected, reversed or otherwise not successfully collected, Tenant shall replace the payment with certified or immediately available funds within three (3) business days after receiving notice from Landlord of the unsuccessful payment.\n\nLandlord shall not resubmit or redeposit the unsuccessful payment without Tenant’s consent.\n\nTenant’s obligation to replace an unsuccessful payment shall not apply to the extent the payment failure results from Landlord’s acts or omissions. Tenant shall reasonably cooperate with Landlord in correcting any such payment failure.\n\nReplacement of an unsuccessful payment shall not extend the original payment deadline or relieve Tenant of any otherwise applicable obligation under this Lease.");
  assert.equal(dishonor.status,"approved");
  assert.equal(dishonor.reviewerId,"owner");
  assert.equal(dishonor.approvalRef,"owner-2026-12-24-replacement-of-dishonored-payments");
  assert.equal(dishonor.requiresClause,receipt.id);
  assert.equal(dishonor.noticeProvision,"leaseforms.notices.notice-delivery");
  assert.equal(classification(dishonor.id).topicId,"leaseforms.rent.returned-payments");
  for(const phrase of ["two (2)","may, upon written notice","a single unsuccessful payment","shall be disregarded","Upon expiration"]){
    await assert.rejects(db.exec(repeatedRelease.replace(phrase,"changed")),/Approved wording mismatch/);
  }
  await db.exec(repeatedRelease);
  await db.exec(repeatedRelease);
  const repeatVersions=(await snapshot(db)).libraries["rent/repeated-dishonored-payments.json"].versions;
  assert.equal(repeatVersions.length,1);
  const [repeatRule]=repeatVersions;
  assert.equal(repeatRule.text,"If two (2) or more payments made by Tenant are dishonored, rejected, reversed or otherwise not successfully collected within any consecutive twelve (12) month period, Landlord may, upon written notice to Tenant, require that all subsequent payments of Rent be made in certified or immediately available funds for a period of twelve (12) months following such notice.\n\nMultiple unsuccessful attempts to collect the same payment shall constitute a single unsuccessful payment for purposes of this provision. Any unsuccessful payment attributable to Landlord’s acts or omissions shall be disregarded.\n\nUpon expiration of the restriction, Tenant may resume using any payment method otherwise permitted under this Lease.");
  assert.equal(repeatRule.status,"approved");
  assert.equal(repeatRule.reviewerId,"owner");
  assert.equal(repeatRule.approvalRef,"owner-2026-12-24-repeated-dishonored-payments");
  assert.equal(repeatRule.requiresClause,receipt.id);
  assert.equal(repeatRule.noticeProvision,"leaseforms.notices.notice-delivery");
  assert.equal(classification(repeatRule.id).topicId,"leaseforms.rent.returned-payments");
  const lateFeeRelease=readFileSync(new URL("./late-fee-calculation-release.sql",import.meta.url),"utf8");
  const lateFeePath="rent/late-fee-calculation.json";
  const lateFeeTexts=[
    "Tenant shall not be obligated to pay a late fee for the late payment of Base Rent.",
    "Tenant shall pay Landlord a late fee in the amount specified in the Payment Schedule for each delinquent installment of Base Rent.",
    "Tenant shall pay Landlord a late fee equal to the percentage specified in the Payment Schedule of the unpaid balance of each delinquent installment of Base Rent.",
    "Tenant shall pay Landlord a late fee for each delinquent installment of Base Rent equal to the greater of (i) the fixed amount specified in the Payment Schedule or (ii) the percentage specified in the Payment Schedule of the unpaid balance of such installment.",
    "Tenant shall pay Landlord a late fee for each delinquent installment of Base Rent equal to the lesser of (i) the fixed amount specified in the Payment Schedule or (ii) the percentage specified in the Payment Schedule of the unpaid balance of such installment.",
    "Any percentage-based calculation of a late fee shall be based on the unpaid balance of the applicable installment of Base Rent at the time the late fee first becomes applicable, after giving effect to all payments and credits properly applied to such installment.\n\nNo more than one late fee shall be assessed against any installment of Base Rent, regardless of the length of time such installment remains unpaid.\n\nIn no event shall any late fee exceed the maximum amount permitted by applicable law."
  ];
  for(const wording of lateFeeTexts){
    await assert.rejects(db.exec(lateFeeRelease.replace(wording.split("\n")[0],"changed")),/Approved wording mismatch/);
    assert.equal((await snapshot(db)).libraries[lateFeePath],undefined);
  }
  await db.exec(lateFeeRelease);
  await db.exec(lateFeeRelease);
  const lateFeeRows=(await snapshot(db)).libraries[lateFeePath].versions;
  assert.deepEqual(lateFeeRows.map(row=>row.text),lateFeeTexts);
  for(const row of lateFeeRows){
    assert.equal(row.status,"approved");
    assert.equal(row.reviewerId,"owner");
    assert.equal(row.approvalRef,"owner-2026-12-24-late-fee-calculation");
    assert.equal(classification(row.id).topicId,"leaseforms.rent.late-charges");
    assert.equal(row.default,undefined);
  }
  const feeOptions=lateFeeRows.filter(row=>row.election==="rent.lateFee.method");
  assert.deepEqual(feeOptions.map(row=>row.value),["none","fixed","percentage","greater-of","lesser-of"]);
  const feeLimits=lateFeeRows[5];
  assert.deepEqual(feeLimits.appliesTo,feeOptions.slice(1).map(row=>row.id));
  assert.equal(feeOptions[0].requiresClause,undefined);
  for(const row of feeOptions.slice(1)){
    assert.equal(row.requiresClause,feeLimits.id);
    assert.equal(row.requiresSchedule,methods.requiresSchedule);
  }
  const feeAmount="rent.lateFee.amount",feePercentage="rent.lateFee.percentage";
  assert.deepEqual(feeOptions.map(row=>row.requiresElements),[
    undefined,[feeAmount],[feePercentage],[feeAmount,feePercentage],[feeAmount,feePercentage]
  ]);
  const graceRelease=readFileSync(new URL("./late-fee-timing-release.sql",import.meta.url),"utf8");
  const gracePath="rent/late-fee-timing.json";
  const graceTexts=[
    "A late fee shall become applicable if any portion of an installment of Base Rent remains unpaid at the end of the day on which the installment is due.",
    "A late fee shall become applicable if any portion of an installment of Base Rent remains unpaid at the end of the grace period specified in the Payment Schedule, measured in calendar days beginning on the day following the date the installment is due.",
    "A late fee shall become applicable if any portion of an installment of Base Rent remains unpaid at the end of the grace period specified in the Payment Schedule, measured in business days beginning on the first business day following the date the installment is due.",
    "The grace period applies solely to the assessment of late fees and shall not extend the payment due date, postpone the accrual of interest or otherwise modify the provisions of this Lease governing default or cure."
  ];
  for(const text of graceTexts){
    await assert.rejects(db.exec(graceRelease.replace(text,"changed")),/Approved wording mismatch/);
    assert.equal((await snapshot(db)).libraries[gracePath],undefined);
  }
  await db.exec(graceRelease);
  await db.exec(graceRelease);
  const graceRows=(await snapshot(db)).libraries[gracePath].versions;
  assert.deepEqual(graceRows.map(row=>row.text),graceTexts);
  for(const row of graceRows){
    assert.equal(row.status,"approved");
    assert.equal(row.reviewerId,"owner");
    assert.equal(row.approvalRef,"owner-2026-12-24-late-fee-timing");
    assert.equal(row.default,undefined);
    assert.equal(classification(row.id).topicId,"leaseforms.rent.late-charges");
  }
  const graceOptions=graceRows.filter(row=>row.election==="rent.lateFee.gracePeriod");
  assert.deepEqual(graceOptions.map(row=>row.value),["none","calendar-days","business-days"]);
  for(const row of graceOptions) assert.deepEqual(row.appliesTo,feeOptions.slice(1).map(f=>f.id));
  const [immediate,calendarDays,businessDays,graceEffect]=graceRows;
  assert.equal(immediate.requiresClause,undefined);
  assert.equal(immediate.requiresElements,undefined);
  assert.deepEqual(graceEffect.appliesTo,[calendarDays.id,businessDays.id]);
  for(const row of [calendarDays,businessDays]){
    assert.equal(row.requiresClause,graceEffect.id);
    assert.equal(row.requiresSchedule,methods.requiresSchedule);
    assert.deepEqual(row.requiresElements,["rent.lateFee.graceDays"]);
  }
  const computationRelease=readFileSync(new URL("./computation-of-time-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(computationRelease),/both day definitions and References to Days/);
  const businessRelease=readFileSync(new URL("./business-day-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(businessRelease.replace("generally closed","closed")),/does not match sign-off/);
  await db.exec(businessRelease);
  await db.exec(businessRelease);
  const dayVersions=(await snapshot(db)).libraries["general/business-day.json"].versions;
  assert.equal(dayVersions.length,1);
  const [businessTerm]=dayVersions;
  assert.equal(businessTerm.text,businessDraft.text);
  assert.equal(businessTerm.termId,businessDraft.id);
  assert.equal(businessTerm.sourceDraft,1);
  assert.equal(businessTerm.status,"approved");
  assert.equal(businessTerm.reviewerId,"owner");
  assert.equal(businessTerm.approvalRef,"owner-2026-12-24-business-day");
  assert.equal(classification(businessTerm.id).topicId,"leaseforms.general.deadlines");
  assert.deepEqual(businessDays.requiresTerms,[businessTerm.termId]);
  const calendarRelease=readFileSync(new URL("./calendar-day-release.sql",import.meta.url),"utf8");
  const referencesRelease=readFileSync(new URL("./references-to-days-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(referencesRelease),/Calendar Day definition first/);
  await assert.rejects(db.exec(calendarRelease.replace("including Saturdays","excluding Saturdays")),/does not match sign-off/);
  await assert.rejects(db.exec(referencesRelease.replace("expressly provided","provided")),/Approved wording mismatch/);
  for(const releaseText of [calendarRelease,referencesRelease]){
    await assert.rejects(db.exec(computationRelease),/both day definitions and References to Days/);
    await db.exec(releaseText);
    await db.exec(releaseText);
  }
  const dayRecords=(await snapshot(db)).libraries;
  const breachRelease=readFileSync(new URL("./breach-release.sql",import.meta.url),"utf8");
  const liabilityRelease=readFileSync(new URL("./landlord-liability-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(liabilityRelease),/Release approved Breach and Rent/);
  const eventRelease=readFileSync(new URL("./event-of-default-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(eventRelease),/Release approved Breach draft 1 first/);
  await assert.rejects(db.exec(breachRelease.replace("any obligation","any material obligation")),/does not match sign-off/);
  await db.exec(breachRelease);
  await db.exec(breachRelease);
  const afterBreach=(await snapshot(db)).libraries;
  const breachVersions=afterBreach["defaults/breach.json"].versions;
  assert.equal(breachVersions.length,1);
  const [breach]=breachVersions;
  assert.equal(breach.id,"leaseforms.term.breach@1");
  assert.equal(breach.text,drafts.find(d=>d.id==="leaseforms.term.breach").text);
  assert.equal(breach.status,"approved");
  assert.equal(breach.reviewerId,"owner");
  assert.equal(breach.approvalRef,"owner-2026-12-25-breach");
  assert.equal(classification(breach.id).topicId,"leaseforms.defaults.remedies");
  assert.deepEqual(new Set(classification(breach.id).relatedTopics.map(t=>t.topicId)),
    new Set(["leaseforms.defaults.tenant-default","leaseforms.defaults.landlord-default","leaseforms.general.force-majeure","leaseforms.insurance.limitations-of-liability"]));
  assert.equal((await db.query("SELECT id FROM standard_clause_versions WHERE id LIKE 'leaseforms.term.event-of-default@%'")).rows.length,0);
  await assert.rejects(db.exec(eventRelease.replace("a Breach","a material Breach")),/does not match sign-off/);
  await db.exec(eventRelease);
  await db.exec(eventRelease);
  const eventVersions=(await snapshot(db)).libraries["defaults/event-of-default.json"].versions;
  assert.equal(eventVersions.length,1);
  const [defaultTerm]=eventVersions;
  assert.equal(defaultTerm.id,"leaseforms.term.event-of-default@1");
  assert.equal(defaultTerm.text,drafts.find(d=>d.id==="leaseforms.term.event-of-default").text);
  assert.equal(defaultTerm.requiresTerm,breach.id);
  assert.equal(defaultTerm.status,"approved");
  assert.equal(defaultTerm.reviewerId,"owner");
  assert.equal(defaultTerm.approvalRef,"owner-2026-12-25-event-of-default");
  assert.deepEqual(classification(defaultTerm.id).topics,["Remedies","Tenant Default","Landlord Default"]);
  const termRows=(await readLibrary(db)).rows;
  assert.deepEqual(review(termRows,{selected:[defaultTerm.id,breach.id]}).findings,[]);
  assert.deepEqual(review(termRows,{selected:[defaultTerm.id]}).findings,
    [{code:"unresolved-term",ids:[defaultTerm.id,breach.id]}]);
  await assert.rejects(db.exec(liabilityRelease.replace("negligence","gross negligence")),/Approved wording mismatch/);
  await db.exec(liabilityRelease);
  await db.exec(liabilityRelease);
  const liabilityVersions=(await snapshot(db)).libraries["insurance/landlord-liability.json"].versions;
  assert.equal(liabilityVersions.length,1);
  const [liability]=liabilityVersions;
  assert.equal(liability.status,"approved");
  assert.equal(liability.reviewerId,"owner");
  assert.equal(liability.approvalRef,"owner-2026-12-25-landlord-liability");
  assert.equal(classification(liability.id).topicId,"leaseforms.insurance.limitations-of-liability");
  const liabilityReview=readFileSync(new URL("../../docs/crelease/landlord-liability-review.md",import.meta.url),"utf8").replaceAll("\r\n","\n");
  assert.ok(liabilityReview.includes("> **"+liability.title+".** "+liability.text.replaceAll("\n\n","\n>\n> ")));
  const legacyId="leaseforms.landlord-liability@1";
  const currentRows=(await readLibrary(db)).rows;
  assert.deepEqual(currentRows.find(r=>r.id===legacyId),termRows.find(r=>r.id===legacyId));
  assert.deepEqual(currentRows.find(r=>r.id===liability.id).fields,[]);
  const selected=[liability.id,breach.id,"leaseforms.term.rent@1","leaseforms.term.additional-rent@1"];
  assert.deepEqual(review(currentRows,{selected}).findings,
    [{code:"unresolved-term",ids:[liability.id,"leaseforms.term.property"]}]);
  assert.ok(review(currentRows,{selected:[...selected,legacyId]}).findings.some(f=>f.code==="declared-conflict"));
  for(const name of ["calendar-day","references-to-days"]){
    const versions=dayRecords["general/"+name+".json"].versions;
    assert.equal(versions.length,1);
    const [record]=versions;
    assert.equal(record.status,"approved");
    assert.equal(record.reviewerId,"owner");
    assert.equal(record.approvalRef,"owner-2026-12-24-"+name);
    assert.equal(classification(record.id).topicId,"leaseforms.general.deadlines");
  }
  const [calendarTerm]=dayRecords["general/calendar-day.json"].versions;
  const [dayRule]=dayRecords["general/references-to-days.json"].versions;
  assert.equal(calendarTerm.text,calendarDraft.text);
  assert.equal(calendarTerm.termId,calendarDraft.id);
  assert.equal(dayRule.text,"Unless otherwise expressly provided in this Lease, any reference to a day or days shall mean a Calendar Day or Calendar Days, as applicable.");
  assert.deepEqual(dayRule.requiresTerms,[calendarTerm.termId]);
  assert.deepEqual(calendarDays.requiresTerms,[calendarTerm.termId]);
  for(const phrase of ["Unless otherwise expressly provided","shall be excluded","including the payment of Base Rent","next succeeding","immediately preceding","11:59 p.m."]){
    await assert.rejects(db.exec(computationRelease.replace(phrase,"changed")),/Approved wording mismatch/);
  }
  await db.exec(computationRelease);
  await db.exec(computationRelease);
  const computationVersions=(await snapshot(db)).libraries["general/computation-of-time.json"].versions;
  assert.equal(computationVersions.length,1);
  const [computation]=computationVersions;
  const inventory = await readLibrary(db);
  const timing = review(inventory.rows,{selected:[computation.id,
    "leaseforms.general.references-to-days@1","leaseforms.term.business-day@1","leaseforms.term.calendar-day@1"]});
  assert.deepEqual(timing.findings,[]);
  assert.ok(inventory.counts.binding > 0);
  assert.equal(computation.text,"Unless otherwise expressly provided in this Lease, the following rules shall apply to the computation of time and the performance of obligations under this Lease.\n\nComputation of Periods. In computing any period of time expressed in days, the day on which the event giving rise to the period occurs shall be excluded and the last day of the period shall be included.\n\nExtension of Deadlines. If the last day of any period or the date on which any obligation is due to be performed, including the payment of Base Rent, falls on a day other than a Business Day, the deadline for performance shall be extended through the next succeeding Business Day.\n\nAdvance Notice and Other Advance Requirements. If an act is required to be performed a specified number of days before an event or date, the period shall be computed backward from that event or date, excluding the day of the event or date. If the resulting deadline falls on a day other than a Business Day, the deadline shall be the immediately preceding Business Day.\n\nTime of Expiration. All deadlines shall expire at 11:59 p.m. local time at the location of the Leased Premises.");
  assert.equal(computation.sourceDraft,2);
  assert.equal(computation.status,"approved");
  assert.equal(computation.reviewerId,"owner");
  assert.equal(computation.approvalRef,"owner-2026-12-24-computation-of-time-draft-2");
  assert.deepEqual(computation.requiresTerms,[businessTerm.termId,calendarTerm.termId]);
  assert.equal(computation.requiresClause,dayRule.id);
  assert.equal(classification(computation.id).topicId,"leaseforms.general.deadlines");
  const chargeRelease=readFileSync(new URL("./dishonored-payment-charges-release.sql",import.meta.url),"utf8");
  const chargePath="rent/dishonored-payment-charges.json";
  for(const phrase of ["solely as a result","specified in the Payment Schedule","actually incurred","regardless of the number"]){
    await assert.rejects(db.exec(chargeRelease.replace(phrase,"changed")),/Approved wording mismatch/);
  }
  assert.equal((await snapshot(db)).libraries[chargePath],undefined);
  await db.exec(chargeRelease);
  await db.exec(chargeRelease);
  const chargeRows=(await snapshot(db)).libraries[chargePath].versions;
  assert.deepEqual(chargeRows.map(r=>r.text),[
    "Tenant shall not be obligated to pay Landlord any charge or fee solely as a result of a payment being dishonored, rejected, reversed or otherwise not successfully collected.",
    "Tenant shall pay Landlord the dishonored payment charge specified in the Payment Schedule for each payment that is dishonored, rejected, reversed or otherwise not successfully collected.",
    "Tenant shall reimburse Landlord for all reasonable and documented charges actually incurred by Landlord and imposed by a financial institution or payment processing service as a result of a payment being dishonored, rejected, reversed or otherwise not successfully collected.",
    "Tenant shall not be responsible for any dishonored payment charge to the extent the unsuccessful payment results from Landlord’s acts or omissions.\n\nLandlord shall not impose more than one dishonored payment charge for the same payment, regardless of the number of attempts made to collect it.\n\nIn no event shall any dishonored payment charge exceed the maximum amount permitted by applicable law."
  ]);
  for(const row of chargeRows){
    assert.equal(row.status,"approved");
    assert.equal(row.reviewerId,"owner");
    assert.equal(row.approvalRef,"owner-2026-12-24-dishonored-payment-charges");
    assert.equal(classification(row.id).topicId,"leaseforms.rent.returned-payments");
    assert.equal(row.default,undefined);
  }
  const choices=chargeRows.filter(r=>r.election==="rent.dishonoredPaymentCharge.treatment");
  assert.deepEqual(choices.map(r=>r.value),["none","fixed","actual-cost"]);
  const [noCharge,fixedCharge,actualCharge,limits]=chargeRows;
  assert.deepEqual(limits.appliesTo,[fixedCharge.id,actualCharge.id]);
  assert.equal(noCharge.requiresClause,undefined);
  assert.equal(fixedCharge.requiresClause,limits.id);
  assert.equal(actualCharge.requiresClause,limits.id);
  assert.equal(fixedCharge.requiresSchedule,methods.requiresSchedule);
  assert.deepEqual(fixedCharge.requiresElements,["rent.dishonoredPaymentCharge.amount"]);
  assert.equal(noCharge.requiresElements,undefined);
  assert.equal(actualCharge.requiresElements,undefined);
  assert.equal(classification(repairDuties[0].id).topicId,"leaseforms.maintenance.building-systems");
  assert.equal(classification(duty.id).topicId,"leaseforms.maintenance.building-systems");
  assert.equal(classification(payment.id).topicId,"leaseforms.maintenance.building-systems");
  assert.equal(classification(damage.id).topicId,"leaseforms.maintenance.building-systems");
  await assert.rejects(db.transaction(tx=>publishSharedDamage(tx,randomUUID())),/Clause owner required/);
  await db.transaction(tx=>publishSharedDamage(tx,owner));
  await db.transaction(tx=>publishSharedDamage(tx,owner));
  const revised=(await snapshot(db)).libraries;
  const damageVersions=revised["maintenance/shared-building-systems-tenant-damage.json"].versions;
  const priorityVersions=revised["maintenance/shared-building-systems-tenant-damage-priority.json"].versions;
  assert.equal(damageVersions.length,2);
  assert.equal(priorityVersions.length,2);
  assert.deepEqual(damageVersions[0],damage);
  assert.deepEqual(priorityVersions[0],priority);
  const revisedDamage=damageVersions[1], revisedPriority=priorityVersions[1];
  assert.equal(revisedDamage.text,"Landlord shall remain responsible for arranging and paying for all Maintenance, Repair and Replacement of Shared Building Systems. Tenant shall reimburse Landlord in accordance with the Reimbursement of Tenant-Caused Damage provision only to the extent the damage was caused by Tenant’s breach of this Lease or by the negligence or willful misconduct of Tenant or Tenant’s agents, employees, invitees, licensees or visitors.\n\nLandlord shall identify the conduct giving rise to Tenant’s responsibility in its itemized statement and adjust charges to all affected tenants to prevent duplicate recovery.");
  assert.equal(revisedDamage.id,"leaseforms.maintenance.shared-building-systems-tenant-damage@2");
  assert.deepEqual(revisedDamage.requiresClauses,[payment.id,tenantReimbursement.id]);
  assert.equal(revisedDamage.requiresClause,undefined);
  assert.equal(revisedPriority.text,priority.text);
  assert.equal(revisedPriority.requiresClause,revisedDamage.id);
  for(const [current,prior] of [[revisedDamage,damage],[revisedPriority,priority]]){
    assert.equal(current.status,"approved");
    assert.equal(current.reviewerId,"owner");
    assert.equal(current.assemblyRoot,prior.id);
    assert.equal(current.approvalRef,"owner-2026-12-24-shared-building-systems-tenant-damage-v2");
    assert.equal(classification(current.id).topicId,"leaseforms.maintenance.building-systems");
  }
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
  assert.equal(classification(sharedBoundary.id).topicId,"leaseforms.maintenance.building-systems");
  await assert.rejects(db.exec(exclusionRelease.replace("excludes Shared","includes Shared")),/Approved wording mismatch/);
  await db.exec(exclusionRelease);
  await db.exec(exclusionRelease);
  const exclusions=(await snapshot(db)).libraries["maintenance/building-systems-exclusion.json"].versions;
  assert.equal(exclusions.length,1);
  const [exclusion]=exclusions;
  assert.equal(exclusion.text,"The foregoing allocation excludes Shared Building Systems. A branch or component otherwise covered by this allocation is not excluded solely because it is connected to a Shared Building System.");
  assert.equal(exclusion.status,"approved");
  assert.equal(exclusion.reviewerId,"owner");
  assert.equal(exclusion.approvalRef,"owner-2026-12-24-building-systems-exclusion");
  assert.equal(exclusion.requiresClause,sharedBoundary.id);
  assert.equal(classification(exclusion.id).topicId,"leaseforms.maintenance.building-systems");
  const emergencyRelease=readFileSync(new URL("./emergency-notification-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(emergencyRelease),/standard work notice first/);
  await assert.rejects(db.exec(noticeRelease.replace("whichever occurs first","whichever occurs last")),/Approved wording mismatch/);
  await db.exec(noticeRelease);
  await db.exec(noticeRelease);
  const notices=(await snapshot(db)).libraries["maintenance/landlord-work-notice.json"].versions;
  assert.equal(notices.length,1);
  const [workNotice]=notices;
  assert.equal(workNotice.text,"Tenant shall promptly notify Landlord in writing of any condition of which Tenant becomes aware that requires Maintenance, Repair or Replacement by Landlord under this Lease.\n\nLandlord shall perform or cause to be performed all Maintenance, Repair and Replacement for which Landlord is responsible under this Lease with reasonable diligence after receiving notice from Tenant or otherwise obtaining actual knowledge of the condition requiring such work, whichever occurs first.\n\nLandlord’s obligation to perform scheduled, routine or preventive Maintenance shall not be conditioned upon notice from Tenant. Tenant’s failure to provide notice shall not relieve Landlord of any obligation concerning a condition of which Landlord has actual knowledge.");
  assert.equal(workNotice.scope,"all-landlord-work");
  assert.equal(workNotice.status,"approved");
  assert.equal(workNotice.reviewerId,"owner");
  assert.equal(workNotice.approvalRef,"owner-2026-12-24-landlord-work-notice");
  assert.equal(classification(workNotice.id).topicId,"leaseforms.maintenance.notice-and-intervention");
  const authorizationRelease=readFileSync(new URL("./emergency-work-authorization-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(authorizationRelease),/emergency notification and work definitions first/);
  const failureRelease=readFileSync(new URL("./failure-to-notify-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(failureRelease),/ordinary and emergency notices/);
  await assert.rejects(db.exec(emergencyRelease.replace("immediately notify","promptly notify")),/Approved wording mismatch/);
  await db.exec(emergencyRelease);
  await db.exec(emergencyRelease);
  const emergencyNotices=(await snapshot(db)).libraries["maintenance/emergency-notification.json"].versions;
  assert.equal(emergencyNotices.length,1);
  const [emergency]=emergencyNotices;
  assert.equal(emergency.text,"If Tenant becomes aware of a condition requiring immediate attention to prevent or mitigate injury to persons, damage to property or a material interruption of essential services, Tenant shall immediately notify Landlord or Landlord’s designated emergency contact by telephone or other reasonably available means of communication.\n\nNotwithstanding any contrary notice provision of this Lease, such notification shall constitute sufficient notice to Landlord for purposes of responding to the emergency. Tenant shall confirm the notification in writing as soon as reasonably practicable thereafter. Failure to provide written confirmation shall not relieve Landlord of its obligations concerning an emergency of which Landlord has actual knowledge.\n\nNothing in this provision shall require Tenant to delay contacting emergency services or taking reasonable measures to protect persons or property.");
  assert.equal(emergency.status,"approved");
  assert.equal(emergency.reviewerId,"owner");
  assert.equal(emergency.approvalRef,"owner-2026-12-24-emergency-notification");
  assert.equal(emergency.requiresClause,workNotice.id);
  assert.equal(classification(emergency.id).topicId,"leaseforms.maintenance.notice-and-intervention");
  const expenseRelease=readFileSync(new URL("./authorized-emergency-expenses-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(expenseRelease),/emergency work authorization first/);
  await assert.rejects(db.exec(authorizationRelease.replace("prior authorization","authorization")),/Approved wording mismatch/);
  await db.exec(authorizationRelease);
  await db.exec(authorizationRelease);
  const authorizations=(await snapshot(db)).libraries["maintenance/emergency-work-authorization.json"].versions;
  assert.equal(authorizations.length,1);
  const [workAuthorization]=authorizations;
  assert.equal(workAuthorization.text,"Tenant may take reasonable measures necessary to protect persons or property from imminent harm arising from an emergency. Except for such protective measures, Tenant shall not perform or arrange for the performance of any Maintenance, Repair or Replacement that is Landlord’s responsibility under this Lease without Landlord’s prior authorization.\n\nLandlord may provide such authorization orally in an emergency, subject to subsequent written confirmation. Any work authorized by Landlord shall be performed by appropriately qualified persons in accordance with applicable laws and the scope of Landlord’s authorization.\n\nNothing in this provision shall obligate Tenant to perform or arrange for any work that is Landlord’s responsibility under this Lease.");
  assert.equal(workAuthorization.status,"approved");
  assert.equal(workAuthorization.reviewerId,"owner");
  assert.equal(workAuthorization.approvalRef,"owner-2026-12-24-emergency-work-authorization");
  assert.equal(workAuthorization.requiresClause,emergency.id);
  assert.equal(classification(workAuthorization.id).topicId,"leaseforms.maintenance.notice-and-intervention");
  const protectiveRelease=readFileSync(new URL("./emergency-protective-expenses-release.sql",import.meta.url),"utf8");
  await assert.rejects(db.exec(protectiveRelease),/authorized emergency expenses provision first/);
  await assert.rejects(db.exec(expenseRelease.replace("actually paid","incurred")),/Approved wording mismatch/);
  await db.exec(expenseRelease);
  await db.exec(expenseRelease);
  const reimbursements=(await snapshot(db)).libraries["maintenance/authorized-emergency-expenses.json"].versions;
  assert.equal(reimbursements.length,1);
  const [reimbursement]=reimbursements;
  assert.equal(reimbursement.text,"Landlord shall reimburse Tenant for all reasonable and necessary expenses actually paid by Tenant for emergency work performed or arranged by Tenant within the scope of Landlord’s authorization.\n\nTenant shall provide Landlord with copies of applicable invoices, evidence of payment and a description of the work performed. Landlord shall reimburse Tenant within thirty (30) days after receiving such documentation.\n\nTenant shall credit Landlord for any insurance proceeds, warranty payments, rebates or other reimbursements received by Tenant for the same expenses. Neither party shall be entitled to duplicate recovery of any expense.\n\nLandlord’s reimbursement of Tenant shall not relieve Tenant of any independent obligation under this Lease to reimburse Landlord for expenses otherwise recoverable from Tenant.");
  assert.equal(reimbursement.status,"approved");
  assert.equal(reimbursement.reviewerId,"owner");
  assert.equal(reimbursement.approvalRef,"owner-2026-12-24-authorized-emergency-expenses");
  assert.equal(reimbursement.requiresClause,workAuthorization.id);
  assert.equal(classification(reimbursement.id).topicId,"leaseforms.maintenance.notice-and-intervention");
  await assert.rejects(db.exec(protectiveRelease.replace("not reasonably practicable","reasonably practicable")),/Approved wording mismatch/);
  await db.exec(protectiveRelease);
  await db.exec(protectiveRelease);
  const protectiveExpenses=(await snapshot(db)).libraries["maintenance/emergency-protective-expenses.json"].versions;
  assert.equal(protectiveExpenses.length,1);
  const [protective]=protectiveExpenses;
  assert.equal(protective.text,"Landlord shall reimburse Tenant for reasonable and necessary expenses actually paid by Tenant in taking immediate protective measures to prevent or mitigate imminent injury to persons or damage to property arising from a condition for which Landlord is responsible under this Lease, provided that obtaining Landlord’s prior authorization was not reasonably practicable under the circumstances.\n\nSuch protective measures shall be limited to those reasonably necessary to address the immediate threat and shall not include permanent repairs or replacements unless separately authorized by Landlord.\n\nTenant shall notify Landlord of the protective measures taken as soon as reasonably practicable. Reimbursement shall be subject to the same documentation, payment, credit and recovery provisions applicable to authorized emergency work.");
  assert.equal(protective.status,"approved");
  assert.equal(protective.reviewerId,"owner");
  assert.equal(protective.approvalRef,"owner-2026-12-24-emergency-protective-expenses");
  assert.equal(protective.requiresClause,reimbursement.id);
  assert.equal(classification(protective.id).topicId,"leaseforms.maintenance.notice-and-intervention");
  await assert.rejects(db.exec(failureRelease.replace("additional damage","damage")),/Approved wording mismatch/);
  await db.exec(failureRelease);
  await db.exec(failureRelease);
  const failures=(await snapshot(db)).libraries["maintenance/failure-to-notify.json"].versions;
  // Every topic's declared clause roots must resolve after the local releases.
  // Pest Control shares the janitorial wording and has no separate clause root.
  const family = JSON.parse(readFileSync(new URL("./taxonomy.json",import.meta.url),"utf8"))
    .find(f=>f.id==="leaseforms.maintenance");
  const roots = new Set(family.topics.flatMap(t=>t.clauses.map(c=>"leaseforms."+c)));
  const released = await readLibrary(db);
  const familyRows = released.rows.filter(r=>r.kind==="wording" && roots.has(r.id.split("@")[0]));
  assert.deepEqual(new Set(familyRows.map(r=>r.id.split("@")[0])),roots);
  const audit = review(released.rows);
  const affected = new Set(familyRows.map(r=>r.id));
  assert.deepEqual(audit.findings.filter(f=>affected.has(f.ids[0]) && f.code!=="possible-duplicate"),[]);
  assert.equal(failures.length,1);
  const [failure]=failures;
  assert.equal(failure.text,"If Tenant fails to provide any notice required under the provisions of this Lease concerning Maintenance, Repair or Replacement, Tenant shall be responsible for any additional damage and reasonable expenses to the extent caused by Tenant’s failure to provide timely notice.\n\nTenant shall not be responsible under this provision for the original condition requiring Maintenance, Repair or Replacement or for any damage or expense that would have occurred or been incurred had Tenant provided timely notice.\n\nTenant’s failure to provide notice shall not relieve Landlord of its obligations under this Lease or transfer responsibility for the performance of any Maintenance, Repair or Replacement from Landlord to Tenant.");
  assert.equal(failure.status,"approved");
  assert.equal(failure.reviewerId,"owner");
  assert.equal(failure.approvalRef,"owner-2026-12-24-failure-to-notify");
  assert.deepEqual(failure.requiresClauses,[workNotice.id,emergency.id]);
  assert.equal(classification(failure.id).topicId,"leaseforms.maintenance.notice-and-intervention");
  assert.equal(classification(tenantReimbursement.id).topicId,"leaseforms.maintenance.cost-recovery");
  const inventoryText=readFileSync(new URL("../../docs/crelease/maintenance-inventory.md",import.meta.url),"utf8").replaceAll("\r\n","\n");
  for(const record of [payment,damage,revisedDamage,priority,workNotice,emergency,workAuthorization,reimbursement,protective,failure,tenantReimbursement]){
    assert.equal(inventoryText.split(record.text).length-1,1,record.id);
  }
  assert.deepEqual(exclusion.allocationSources,[
    ...["landlord","tenant-single","tenant-multi"].flatMap(party=>
      ["1","feature-1"].map(version=>`leaseforms.maintenance.systems-${party}@${version}`)),
    "leaseforms.maintenance.shared-feed-boundary@1"
  ]);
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

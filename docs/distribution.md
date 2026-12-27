# LeaseForms development roadmap

[Production Synchronization](production.md) deployed. All 40 approved SQL files and three companion revisions verified on 26 December 2026. Exact Standard clause approval authorizes the corresponding production release and SQL verification unless held. Check each manifest change against its authorization. Continue cross-library work before assembly.

[Owner Decision Register](owner-decisions.md) deployed 26 December 2026 with documented history, owner-only recording, revision tracking and drafting skill integration. The read-only SQL review matched all 79 seeded entries after promotion. The production sign-in redirect passed. Authenticated owner UI verification remains open.

19 December 2026 • [Master requirements and architecture](architecture.md) • Intake reviewed at `ebc1d4d`

## Guiding principle

**Review restatements of law across all families.** Record the material purpose of duplicating an existing legal protection, right or obligation. Check jurisdiction and mandatory wording before recommending omission. Preserve historical pins.

**Configuration review across all families.** Compare single-tenant, multi-tenant and mixed configurations. Use common wording and verify equivalent outcomes where rights and duties are the same. Document the substantive reason for any distinct alternative. Preserve historical rendering and version pins.

**State common rules once.** Apply the [core drafting principle](architecture.md#guiding-principle) during every family review, including the retrospective audit. Identify repeated rules, map dependencies and record genuine differences for owner review. Test that the effective agreement includes one applicable procedure, resolves references and preserves special protections and historical versions. Check affected provisions again whenever a shared rule changes.

**LeaseForms is a published commercial leasing standard with software that enables people to use, negotiate and verify that standard.**

**The individual approved provision is the unit of standardization.** The [Clause Library](architecture.md#guiding-principle) defines the standard. Different documents can combine different approved alternatives. Templates organize documents. Defer all provision defaults to later playbook work. A published edition of Standard Terms will identify the provisions used by the two standard lease formats. Library completion can proceed independently of edition publication.

## Commercial lease offerings and archive

**Approved direction · 24 December 2026.** Deliver a short-form agreement incorporating an archived edition by reference, a substantively equivalent integrated lease using that edition and a fully customized lease assembled from the approved libraries. See [commercial lease offerings](architecture.md#commercial-lease-offerings). Continue the five-library buildout first. Generation and existing-document migration remain deferred.

### Phased milestones and acceptance checks

These are adopted requirements. Implementation beyond current library review remains deferred. See the [library requirements](architecture.md#library-requirements-for-all-offerings) and [Agreement Review and Validation Engine](architecture.md#agreement-review-and-validation-engine).

1. **Library review now · steps 1–4.** Audit all 22 families, starting with existing Maintenance, Repairs and Services work. Record operational classification, publication eligibility, dependencies, references, permitted changes, placement and gaps. Demonstrate a permanent election ID across direct and schedule-dependent wording. Trace a scoped HVAC allocation through all three duties, payer, recovery and exceptions. Confirm inactive shared systems text in an edition creates no obligation or election when shared systems are absent. Record the exclusion’s placement requirement. Design departure records now. Preserve pins and leave defaults unset.
2. **Assembly and tables after library completion · step 5.** Implement versioned departures, later playbooks, operative schedules and informational tables. Test every departure type and cross-component definitions. Run identical facts, elections, exceptions, exhibits and supplements through all three formats. Compare obligations, remedies, economics and precedence, including schedule activation versus inclusion of elected text alone. Exercise abbreviated intake. Flag missing rows, contradictory prose, broken references and a misplaced Building Systems Exclusion.
3. **Whole-agreement review · step 6.** Exercise edition, pre-execution and modification review with deterministic checks, AI assistance and human disposition. Transfer HVAC Replacement to Tenant while leaving Landlord recovery rights intact. Change renewal rights without adjusting rent. Require cited findings on both interactions, suggested resolutions, disposition and status. Revalidate indirect effects after a redline and successive amendments, extensions, renewals and restatements. Verify affected approvals become stale and prior evidence remains reproducible. Confirm the executed Schedule of Modifications excludes the internal Modification Impact Report.
4. **Publication and archive.** Block publication until the complete edition and its interactions receive separate approval. Resolve every clause and definition to an approved SQL version. Retrieve the dated PDF and machine-readable edition by permanent ID and stable public URL. Verify the fingerprint, manifest, change log and comparison. Publish corrections under new IDs. Verify old links, files and transaction pins remain unchanged.
5. **Distribution and execution.** Confirm website, API and MCP report equivalent elections, additions, omissions, replacements, conflicts and deviations. Review incorporation, delivery and precedence for each target jurisdiction. Demonstrate delivery of the exact edition before signing, recorded acknowledgment and an independent copy usable offline after another edition is published. Verify transaction approval matches the final reviewed versions.

Before rollout, resolve edition scope, supplements, licensing, archive access and pricing. No edition has been selected for publication.

When prioritizing work, ask which part of the [guiding principle](architecture.md#guiding-principle) it advances. Can participants more easily use approved language, negotiate a specific choice or verify what changed? State how a user can demonstrate that benefit in the milestone's acceptance tests.

## Delivery priorities

**Owner decisions.** Omit both the general consequential damages waiver (DEC-CONSEQUENTIAL) and the general exclusion of lost profits for either party (DEC-LOST-PROFITS). **[Next review: Surrender and lost profits](crelease/landlord-liability-review.md#next-review).** Review R107 P0461, `leaseforms.surrender-holdover.surrender-of-premises@1`. Decide whether to retain the express reference to Landlord's lost profits after failed restoration or surrender. Separate succeeding-tenant claims and check overlap with holdover payments. Loss of use and business interruption remain open.

**Omitted from the standard Clause Library · 25 December 2026.** Reserve the [Required Work damages cap](crelease/maintenance-retrospective.md#limitation-of-landlords-liability--draft-1) and both [recourse restrictions](crelease/landlord-liability-review.md#limitation-of-recourse) for negotiation. Verify that historical notice and Remedies text cannot reintroduce these limits into new standard assemblies. Preserve unrelated remedies, approved notice and emergency procedures and historical pins. Apply the [standard inclusion test](architecture.md#guiding-principle) across all families.

**Limitation of Landlord’s Liability · approved 25 December 2026.** [Draft 1](../cloud/feedback/landlord-liability-release.sql) is the sole standard provision. Fourteen targeted tests passed locally, including preservation of the original conditional record, exclusion of simultaneous selection and detection of the unresolved Property definition. Reconcile security and enforcement waivers before assembly. Publication remains pending.

**Event of Default · approved 25 December 2026.** Draft 1 is the [sole standard definition](../cloud/feedback/event-of-default-release.sql), `leaseforms.term.event-of-default@1`. Release after Breach @1. Fourteen targeted Node tests passed, including prerequisite enforcement, altered-text rejection, repeat release and selection checks. Production publication and assembly integration remain pending. Reconcile party-specific labels and triggers during Defaults review.

**Breach · approved 25 December 2026.** Draft 1 is the [sole standard definition](../cloud/feedback/breach-release.sql), `leaseforms.term.breach@1`. Fourteen targeted Node tests passed, including altered-text rejection, repeat release, topic links and separation from Event of Default. Production publication and assembly integration remain pending.

**Liability sequence.** [General Landlord liability](crelease/landlord-liability-review.md) uses ordinary negligence alone across occupancy configurations. Preserve both historical renders. Apply the [causation and cure principles](architecture.md#guiding-principle) across all families. Test overlapping fault, loss after cure, enforcement waivers and recourse limits. Coordinate third-party indemnity, exclusions, consequential losses and preserved remedies before returning to Deadlines.

**Library drafting and review is in use.** The [Maintenance retrospective](crelease/maintenance-retrospective.md) covers all 11 topics. Track open items separately from drafting approval. The owner approved separate treatment under general Landlord liability. Review [draft 1](crelease/maintenance-retrospective.md#limitation-of-landlords-liability--draft-1) for scope, carve-outs and jurisdiction before approval. Time Is of the Essence remains the next planned General Provisions decision.

### Library drafting and review milestones

Apply the [lifecycle requirement](architecture.md#library-drafting-and-review) now. Preserve the later whole-agreement review milestone.

1. **Standards · local.** [Drafting standards](crelease/drafting-standards.md) consolidate common rules, independent responsibilities, exceptions, elections, presentation and approval evidence. Maintain alongside new decisions.
2. **Skill · local.** [Draft, Review, Revise and Audit](../.agents/skills/leaseforms-library-review/SKILL.md) apply to all five libraries. Verify discovery from a fresh checkout and exercise each mode with a documented decision and coverage statement.
3. **Access · live read verified 25 December 2026.** The [runner](../.agents/skills/leaseforms-library-review/references/runner.md) and a second read agreed on 162 versions. Inspected prompts, layouts and progress separately. Missing definition draft and applicability tables yield explicit partial coverage. Reverify after authorized rollout. No deployment performed.
4. **Validation · initial checks local.** [Shared checks](../cloud/feedback/library-review.mjs) and [regressions](../cloud/feedback/library-review.test.mjs) cover hashes, references, cycles, scenarios and rule conflicts. Exercise incomplete, exceptional and inapplicable cases. Extend parameter bounds, effective-version selection, placement and scoped rule evaluation. Preserve reproducible cases for the later engine.
5. **Retrospective audit · Maintenance reviewed.** [Evidence and disposition](crelease/maintenance-retrospective.md) cover all five libraries, 44 live versions, 27 required slots, six contextual pairs and 13 rules. Local releases resolve all 52 roots. 18 Node and 30 Python tests passed. Verify current selections, scope, recovery and placement after implementation. Continue remaining families, including Rent and Deadlines. Preserve historical pins.
6. **Ongoing review · required now.** For each change retain cited evidence and limitations before approval. Recheck affected versions after edits. Add regression cases for confirmed conflicts. Keep approval, publication and deployment separate.

**Library first.** Complete the Clause, Transaction Element, Rule, Template and Defined Terms Library items across all families before resuming document generation. Apply steps 1-4 across families now, including template composition and coverage checks. Defer steps 5-6, document rendering, existing-document migration and replay work. Keep each provision independently reviewable.

**Rule Library coverage — HVAC, cross-family editor and shared taxonomy deployed.** The [editor](../app/admin/rules/manager.tsx) supports family and topic filters, search and new named rules using published transaction elements. [SQL tests](../cloud/feedback/rules.test.mjs) cover approvals, history, changes across families and isolation from the 13 HVAC checks. An isolated browser test reached draft review for Rent / Renewals at 1280 and 375 pixels with simulated saves. New library rules support equality checks on individual fields. Scope-specific runtime evaluation, repeating records and signed-in production verification remain open.

## Library Development work plan

**Shared Building Systems applicability · local.** [Rule Library preview](../app/admin/rules/applicability.tsx) uses the SQL-backed rule under Maintenance, Repairs and Services → Building Systems. The [scope model](architecture.md#property-building-and-leased-premises) distinguishes each building from its property and the lease footprint. Property, Building and Leased Premises are private definition drafts. Twelve targeted Node tests, two schema tests and TypeScript passed, including preexisting HVAC pins, dashboard associations, property screening and mixed whole and partial buildings. Next connect the scoped records to the transaction editor and interview, verify production permissions and test final document suppression when generation resumes. The preview identifies Landlord as responsible for Maintenance, Repair and Replacement of confirmed Shared Building Systems.

**Shared Building Systems.** The owner approved [draft 2](crelease/maintenance-inventory.md#shared-building-systems) as written. The [SQL release](../cloud/feedback/shared-building-systems-release.sql) passed local checks for exact text, rejection of altered wording and repeated execution. Separate approved provisions assign Maintenance, Repair, Replacement and initial payment to Landlord. Offer all three eligible recovery alternatives independently for [Maintenance](crelease/maintenance-inventory.md#payment-and-expense-recovery) and [ordinary Repair](crelease/maintenance-inventory.md#repair-expense-recovery). For [capitalized Repair](crelease/maintenance-inventory.md#capitalized-repair-expenses) and [Replacement](crelease/maintenance-inventory.md#replacement-expense-recovery), offer no recovery or amortized recovery independently. No defaults apply. Verify mixed invoice allocation, prevent duplicate billing and exclude ordinary direct recovery of the full cost from one tenant across all three duties. The owner confirmed that fault-based reimbursement overrides all ordinary expense recovery limitations for the attributable amount. The owner approved [the priority wording](crelease/maintenance-inventory.md#priority-of-tenant-caused-damage) on 24 December 2026. Twelve targeted tests passed locally, including rejection of changed text and a missing underlying provision. The [conflict review](crelease/maintenance-inventory.md#excluded-shared-feeds) verified 32 records against SQL. The owner approved the [responsibility boundary](crelease/maintenance-inventory.md#shared-building-systems-responsibility-boundary). Six targeted tests passed locally, including missing dependencies, exact wording and repeat execution. The [standard exclusion](crelease/maintenance-inventory.md#excluded-shared-feeds) passed six targeted tests covering the release and related rules. The owner approved the sole standard notice for all Landlord duties. Six targeted tests passed, including exact text, prerequisite and replay checks. The owner approved [Emergency Notification](crelease/maintenance-inventory.md#emergency-notification) as the sole standard provision. Six targeted tests passed including exact wording, prerequisite enforcement and repeated publication. The owner approved [Emergency Work Authorization](crelease/maintenance-inventory.md#emergency-work-authorization) as the sole standard provision. Six targeted tests passed locally, including dependency, wording and replay checks. The owner approved [reimbursement of authorized emergency expenses](crelease/maintenance-inventory.md#reimbursement-of-authorized-emergency-expenses) as the sole standard provision. Six targeted tests passed, including a check that six approved SQL texts appear exactly once in the inventory. The owner approved [protective expenses without prior authorization](crelease/maintenance-inventory.md#emergency-protective-expenses) as the sole standard provision. The owner approved [Failure to Notify](crelease/maintenance-inventory.md#failure-to-notify) as the sole standard provision. The owner approved [Reimbursement of Tenant-Caused Damage](crelease/maintenance-inventory.md#reimbursement-of-tenant-caused-damage) as the sole standard procedure. The owner approved [shared damage revision 2](crelease/maintenance-inventory.md#tenant-caused-damage) using that procedure. Test combined claims and preserve the separate priority exception. Suppress contradictory all-tenant summaries when integrating selection. Production publication, expense eligibility, transaction elements, rules and template integration remain open. Preserve historical pins and verify placement across seven allocation sources before resuming generation.

**Additional Rent · approved as written on 24 December 2026.** Apply the updated schema before the [definition release](../cloud/feedback/additional-rent-release.sql). Verify the Additional Rent topic under Rent, Payments and Deposits. Publish the [approved Rent definition](../cloud/feedback/rent-release.sql) after Additional Rent. Both `leaseforms.rent.fixed-monthly@1` and `leaseforms.rent.scheduled@1` already combine Base Rent and Additional Rent. Preserve those pins and review removal of duplicate wording separately. Check deposits, late fees, third-party payments, express exclusions, payment timing and remedies.

**Local verification · 24 December 2026.** All 74 Node tests passed. Rent releases rejected altered wording and missing prerequisites and preserved one approved version on replay. Checks covered the Payment Schedule and notice references, receipt table and all seven method associations. Replacement of Dishonored Payments rejected removal of “business” from the replacement period and required Receipt of Payment. Production publication remains pending.

**Exclusions from Additional Rent · approved as written on 24 December 2026.** Apply the [sole standard exclusion](../cloud/feedback/additional-rent-exclusions-release.sql) after the Additional Rent definition. Verify initial deposits, replenishment, other refundable security, application to unpaid Rent and advance Rent separately.

**Payment of Rent · approved as written on 24 December 2026.** Apply the [sole standard payment timing provision](../cloud/feedback/payment-of-rent-release.sql) after the Rent and Additional Rent definitions. Verify that the Base Rent schedule specifies due dates, express Additional Rent deadlines control and the 30-day period otherwise runs from receipt of the statement and reasonable supporting documentation. Preserve existing pins. Keep the blanket monthly timing in `rent.payment-method@1` out of new templates using this provision.

**Payment Methods · approved as written on 24 December 2026.** Apply the [sole standard provision](../cloud/feedback/payment-methods-release.sql) after Rent. The release records the Payment Schedule dependency. Before assembly, verify one or more methods with no preselection, Tenant choice when several apply, availability of instructions, contrary terms and missing schedules. Preserve historical `rent.payment-method@1` pins. Review the legacy combined Cash/Check selection before mapping it to separate choices.

**Changes to Payment Instructions · approved as written on 24 December 2026.** Apply the [sole standard provision](../cloud/feedback/payment-instruction-changes-release.sql) after Payment Methods. Resolve the notice provision during assembly. Test ten days’ prior written notice, independent verification, payments using prior instructions, delayed verification and attempted unilateral method changes. Preserve express exceptions and historical pins.

**Receipt of Payment · approved as written on 24 December 2026.** Apply the [sole standard receipt provision](../cloud/feedback/receipt-of-payment-release.sql) after Payment Methods. Preserve the complete operative table in the edition. In customized leases render each applicable row once, including combined rows. Require a receipt rule for any other method in the Payment Schedule. Verify in-transit payments, portal acceptance, collection, reversals, Landlord-caused failures and protected use of prior instructions. Preserve existing pins. Review the overlapping receipt sentence in `miscellaneous.acceptance-of-rent@1` separately from waiver and partial payment terms.

**Replacement of Dishonored Payments · approved as written on 24 December 2026.** Apply the [sole standard replacement provision](../cloud/feedback/replacement-of-dishonored-payments-release.sql) after Receipt of Payment. Test notice receipt, the three-business-day period, permitted replacement funds, consent to resubmission, Landlord-caused failures and preservation of the original deadline. Preserve historical `dishonored-checks@1` pins. Avoid combining its 24-hour replacement rule with the new provision.

**Dishonored payment charges · approved as written on 24 December 2026.** Apply the [three alternatives and common limitations](../cloud/feedback/dishonored-payment-charges-release.sql) together. Leave the election unset. Include the limitations once with fixed or actual cost charges only. Before assembly test missing and conflicting elections, a missing fixed amount, Landlord-caused failures, retries and duplicate recovery. Check the legacy fee field and separate replacement, Additional Rent and late-charge deadlines.

**Repeated dishonored payments · approved as written on 24 December 2026.** Apply the [sole standard restriction](../cloud/feedback/repeated-dishonored-payments-release.sql) after Receipt of Payment, independently of fee elections. Before assembly check distinct payments in a rolling 12-month period, retries, Landlord-caused failures, written notice and reinstatement after 12 months. Preserve historical `dishonored-checks@1` pins. All 74 Node tests passed locally. Release checks rejected missing Receipt of Payment and altered wording, verified the notice reference and retained one approved version after replay.

**Deductions and Offsets · approved as written on 24 December 2026.** Apply the [sole standard provision](../cloud/feedback/deductions-and-offsets-release.sql) after Rent. Preserve historical pins. Review overlapping language in `rent.payment-method@1` and the narrower written-permission test in `rent.late-fee@1` before assembly. Test express credits, written authorization, legally required withholding and independent claims.

All 74 Node tests passed locally. The release rejected a missing Rent definition and removal of the applicable-law exception. Repeat application preserved one approved version.

**Late fee and interest eligibility · owner decision.** Late fees apply only to overdue Base Rent. Interest applies to all overdue monetary obligations of Tenant to Landlord except accrued interest. Test Base Rent for both charges and other amounts, including security deposit replenishments, prior late fees and dishonored payment charges, for interest alone. Accrued interest attracts neither charge. Account for authorized deductions and credits before assessing any overdue balance.

**Late fee calculation · approved as written on 24 December 2026.** Apply the [five alternatives and common limitations](../cloud/feedback/late-fee-calculation-release.sql) together. Only B through E require the companion. Offer no fee, fixed amount, percentage, greater of the two or lesser of the two. Leave the election unset. Verify that an unanswered election differs from no fee, each method requires the correct Payment Schedule inputs, and both comparison methods work above, below and at equality. Test partial payments before assessment, an installment still unpaid the following month, multiple delinquent installments and applicable legal limits.

All 74 Node tests passed locally. Altering any one of the six texts blocked the release. Repeat application preserved one version of each. Verified topic, amount and percentage associations, no preselection and companion links. Interview, calculation and schedule integration remain pending.

**Late fee timing · approved as written on 24 December 2026.** Apply the [three alternatives and companion](../cloud/feedback/late-fee-timing-release.sql) after the calculation release. All 74 Node tests passed locally. Checks covered rejection of edits to each text, atomic publication, replay, no default, fee eligibility and companion links. Production publication remains pending.

**Business Day · approved as written on 24 December 2026.** Apply the updated term schema before the [definition release](../cloud/feedback/business-day-release.sql). All 74 Node tests passed locally, including seven topic links, the business-day grace period dependency, rejection of altered text and replay. Production publication remains pending.

**Calendar Day and References to Days · approved as written on 24 December 2026.** Apply the updated term schema, [definition](../cloud/feedback/calendar-day-release.sql) and [interpretation provision](../cloud/feedback/references-to-days-release.sql) in order. All 74 Node tests passed locally. Checks covered exact texts, missing definition, replay, four topic links and the calendar-day grace reference. Production publication remains pending.

### Computation of Time

**Approved as written · 24 December 2026.** Draft 2 is the sole standard [Computation of Time provision](../cloud/feedback/computation-of-time-release.sql) under General Provisions → Deadlines. After the updated term schema, apply Business Day, Calendar Day and References to Days before this release. The original `leaseforms.miscellaneous.deadlines@1` remains available to historical pins.

**When Deadlines resumes · Time Is of the Essence.** Review the existing sentence in the combined Deadlines clause for a separate general provision. Keep its effect distinct from day definitions, deadline calculation and negotiated notice, grace and cure periods. Avoid duplicating the legacy clause in new assemblies.

**Local verification.** All 74 Node tests passed. Missing prerequisites and changes to each counting rule or cutoff blocked the release. Replay retained one approved record. Production publication and assembly integration remain pending. During integration, check forward counting, a fixed Base Rent date followed by a holiday, backward notice falling on a weekend, express exceptions and the local cutoff. Verify partial payments, zero balances and grace periods against adjusted due dates. Review the legacy Rent-wide `rent.late-fee@1` and `miscellaneous.interest@1` separately.

All 74 Node tests passed locally. Changing any one of the four texts blocked the entire release. Replay retained one copy of each. Verified the three unselected alternatives, fixed amount dependency and companion associations in the library.

**Maintenance.** The owner approved the [definition and manufacturer compliance provision](crelease/maintenance-inventory.md#maintenance-and-manufacturer-recommendations) as written. The [SQL release](../cloud/feedback/maintenance-release.sql) records both exact wording hashes. Production publication and integration with HVAC service and filter rules remain open.

**Repair definition.** Local draft 3 applies the owner-confirmed quality, capacity and functionality minimums to replacement components, including refurbished and reconditioned components. The benchmark is the component’s original specifications when new. The owner approved [Repair and New Components for Repair](crelease/maintenance-inventory.md#new-components-for-repair) as written. The [SQL release](../cloud/feedback/repair-release.sql) records both approval hashes. Production publication and rule integration remain open.

**Replacement definition.** Local draft 4 permits refurbished or reconditioned items meeting the original specifications standard for quality, capacity and functionality. The owner approved draft 4 and [New Items for Replacement draft 1](crelease/maintenance-inventory.md#new-items-for-replacement). The [SQL release](../cloud/feedback/replacement-release.sql) records both exact wording hashes. Production publication, scope selection and rule integration remain open.

**Defined Terms Library · local draft stage.** The [owner workspace](../app/admin/terms/page.tsx) supports creating terms and saving private revisions with stable IDs, topic links and history. The [SQL schema](../cloud/feedback/schema.sql) seeds Maintenance, Repair and Replacement for review under General Duties, Equipment, HVAC and Landscaping. The fifth review starts at Not reviewed for existing topics. Eight targeted admin, development and catalog tests passed along with TypeScript. Deployment and signed-in browser verification remain open.

**Next checks.** The owner confirmed that repair and replacement classifications are independent of cost. Verify the [HVAC cases](crelease/maintenance-inventory.md#trace-one-hvac-decision-at-a-time) with varying prices and a separate repair cost limit. Confirm how to classify a compressor listed separately. Then connect exact wording to clause approval and publication, support alternative meanings and scoped references, pin versions and check missing or conflicting definitions. Topic links alone do not establish legal usage.

**First milestone.** Use [Library Development](../app/admin/development/page.tsx) to inventory Maintenance, Repairs and Services. Verify the HVAC recovery and service decisions across the five libraries. Review the remaining topics with shared expense and equipment dependencies. Record unresolved questions in the owner queue and clear them with a decision reference.

**Per topic.** Inventory source text and fixed obligations. Separate independent provisions, alternatives and revisions. Propose balanced wording and meaningful alternatives. Map typed transaction elements, choices and evidence. Specify applicability, dependencies, exclusions, priority, calculations, triggers and review severity. Associate templates, placement and optional exhibits. Test allowed, conflicting, incomplete and exceptional scenarios independently of document generation. Obtain explicit substantive approvals before publication.

**Completion gate.** Move each library through inventory, proposal, owner review, approval, validation and completion. Document exclusions. Check every provision for identity, approved text, revision lineage, questions, rules, template associations, scenario evidence and independent retrieval. Distinguish catalog-only rules from executable checks. No unresolved owner question may remain. Review all families for unmapped records and conflicting obligations before resuming assembly work.

**Tenant-caused damage to Shared Building Systems.** The owner approved [the fault-based provision with the documentation and 30-day payment paragraph](crelease/maintenance-inventory.md#tenant-caused-damage) on 24 December 2026. Twelve targeted tests passed locally, including checks for altered wording, missing prerequisites and repeat release. Verify that an incident alone cannot trigger billing and incomplete documentation cannot start the payment period. Production publication and rule integration remain open.

**HVAC filters · approved revision 2.** After canonical clause migration, run [publishHvacFilters](../cloud/feedback/hvac-neglect-release.mjs) inside an operator transaction with the approving clause owner. The [release](../cloud/feedback/hvac-filter-release.json) replaces the entire prior paragraph. Fourteen targeted tests passed locally, including exact wording, repeat publication, owner access, preserved version 1 and unchanged service wording. Production publication remains pending. Check the new catalog selection and historical pins at rollout. Fixed intervals require separate negotiation.

**[HVAC Responsibility Boundary](crelease/maintenance-inventory.md#shared-and-dedicated-hvac-duties) · approved 24 December 2026.** The Rule Library preview distinguishes a shared air handler from a dedicated downstream component and flags uncertain scope. All 74 Node tests, two premises schema tests and TypeScript passed locally. Checks covered missing dependencies, exact wording and repeat application. Production publication, interview selection and template coverage remain pending.

### Shared Building Systems release order

**Local verification · 23 December 2026.** All 72 Node tests, two premises schema tests and TypeScript passed. The SQL tests reject altered wording and missing definitions, repeat both duty releases safely and verify the approved Landlord obligations. The five-library dashboard and Rule Library preview still need signed-in production verification. No topic was marked complete by these tests.

1. Apply [schema updates](../cloud/feedback/schema.sql) and check privileges. Verify the backend before enabling the fifth review column.
2. Publish the approved [Replacement](../cloud/feedback/replacement-release.sql), [Repair](../cloud/feedback/repair-release.sql), [Maintenance](../cloud/feedback/maintenance-release.sql) and [Shared Building Systems](../cloud/feedback/shared-building-systems-release.sql) definitions and their approved companion clauses.
3. Apply [shared Maintenance](../cloud/feedback/shared-building-systems-maintenance-release.sql), [shared Repair](../cloud/feedback/shared-building-systems-repair-release.sql) and [shared Replacement](../cloud/feedback/shared-building-systems-replacement-release.sql) after their definitions. Apply the [Initial Payment release](../cloud/feedback/shared-building-systems-initial-payment-release.sql) after all four definitions. Then apply the [tenant damage release](../cloud/feedback/shared-building-systems-tenant-damage-release.sql). Apply the [priority companion](../cloud/feedback/shared-building-systems-tenant-damage-priority-release.sql) after the tenant damage provision. Verify all thirteen approved versions in this sequence, exact text hashes and catalog associations. Check the tenant residual clause, existing shared-feed exclusions and overlapping service obligations before enabling interview selection.
4. Publish HVAC filters v2 as described above. With the approved service agreement v1, shared Maintenance and required definitions in place, apply the [HVAC Responsibility Boundary](../cloud/feedback/hvac-responsibility-boundary-release.sql). Preserve historical filter pins.
5. Apply the [Shared Building Systems Responsibility Boundary](../cloud/feedback/shared-building-systems-responsibility-boundary-release.sql) after the four definitions and three Landlord duties.
6. Apply the [Building Systems Exclusion](../cloud/feedback/building-systems-exclusion-release.sql) after the shared responsibility boundary.
7. Apply the [Landlord work notice](../cloud/feedback/landlord-work-notice-release.sql) after the Maintenance, Repair and Replacement definitions, independently of shared systems.
8. Apply [Emergency Notification](../cloud/feedback/emergency-notification-release.sql) after the standard work notice.
9. Apply [Emergency Work Authorization](../cloud/feedback/emergency-work-authorization-release.sql) after Emergency Notification and the three work definitions.
10. Apply [Reimbursement of Authorized Emergency Expenses](../cloud/feedback/authorized-emergency-expenses-release.sql) after Emergency Work Authorization.
11. Apply [Emergency Protective Expenses](../cloud/feedback/emergency-protective-expenses-release.sql) after authorized emergency reimbursement.
12. Apply [Failure to Notify](../cloud/feedback/failure-to-notify-release.sql) after the ordinary and emergency notices and three work definitions.
13. Publish [Reimbursement of Tenant-Caused Damage](../cloud/feedback/tenant-damage-reimbursement-release.sql) independently of any one liability clause.
14. After step 13 and the original shared damage and priority releases, run [publishSharedDamage](../cloud/feedback/hvac-neglect-release.mjs) in a single operator transaction with the approving clause owner. Verify both v2 records, the unchanged priority text and its updated dependency. Preserve both v1 pins. Verify all 26 versions across these steps.

**Local verification · 24 December 2026.** All 74 Node tests passed. Checks covered missing prerequisites, owner access, repeated publication, preserved v1 pins and assembly roots, the general procedure dependency and unchanged priority wording linked to v2. Eleven distinct approved SQL texts matched the inventory exactly once each. Production publication and end-to-end assembly remain pending.

### Approved 22-family plan

Use the [eight delivery waves](#7-extend-across-the-remaining-families) below as the single work order. The dashboard tracks 22 families, 108 topics and 540 topic-library reviews. Prioritize shared dependencies early.

Review deposits under Rent, Payments and Deposits and jury trial waiver under Defaults, Remedies and Dispute Resolution. Keep Surrender and Holding Over independent. In wave 3 review each party’s signature separately. In wave 8 review document preparation, representation and conflicts, and counterparts separately. Confirm any split review records before marking the new topics complete.

**Local verification.** [SQL integration tests](../cloud/feedback/development.test.mjs) check 22 families, 108 topics, five library associations, owner access, evidence, concurrent edits and persistent progress. The four-library service and owner page were deployed. The fifth library is local. The production postgres privilege check for standard_topic_progress and the signed-in dashboard walkthrough remain unconfirmed. Provision-level metrics and automatic re-review on library revision are future work.

## Current implementation

**Shared taxonomy and dashboard deployed on 23 December 2026.** The [22-family map](../cloud/feedback/taxonomy.json) replaces the earlier source headings for navigation. All 30 former Miscellaneous groups and seven exhibit groups have subject assignments. The 108 topics measure classification coverage only. They do not indicate that all provisions or rules are complete. Production checks verified 22 families, 146 clause groups, all seven reassigned groups, 13 HVAC rule digests and the owner sign-in redirects. See [project status](../PROJECT_STATUS.md) for release details.

The [catalog and rules tests](../cloud/feedback/rules.test.mjs), [field tests](../cloud/feedback/admin.test.mjs) and [template tests](../cloud/feedback/templates.test.mjs) check family coverage, field links, template associations and rule scope. Review unbound elements and custom template codes, legacy rule topics and any new clause IDs before release. Verify production navigation after deployment.

| Workstream | Evidence in the repository | Remaining gap |
| --- | --- | --- |
| Shared Standard and catalog · R1, R7 | **Working.** [SQL snapshot](../cloud/feedback/clauses.mjs), [catalog](../cloud/feedback/catalog.mjs), [website](../app/library.tsx) and [assembly reader](../leaseforms/assembly/library.py). Dynamic index, unique display titles, search and variations. The [lease field layout](leaseforms-standard.md#field-groups) originally assigned 127 field IDs to 37 groups in Cloud SQL. Nested party conditions and repeated signatories passed SQL checks. The [Transaction Element Library implementation](../app/admin/fields/manager.tsx) combines definitions, shared questions, local overrides, visibility and history. Browser checks cover tab switching, historical revisions, redirects and independent approval flows. The owner editor supports field revisions, group placement, ordering, parent conditions and repeat collections. SQL and browser tests cover draft review, publication and unchanged clause bindings. The [grouped interview](leaseforms-standard.md#lease-interview) and intake CLI share visibility and answer handling. Account drafts retain party and signer IDs across sessions. The current editor supports approved Automatic, Always and Never inclusion settings for new interviews. The assisted interview can use evidenced inputs for Never fields. The [element editor](../app/admin/fields/manager.tsx) publishes source preferences with the layout. The [interview](../standard/interview.mjs) carries those hints to web and assisted intake. [SQL tests](../cloud/feedback/admin.test.mjs) cover validation, approval, pinned snapshots and reset. Automatic calculation and additional extraction providers still require verification. Private profiles support explicit lookup and confirmation. Coverage of remaining assembly decisions is open. The [shared SQL definitions](leaseforms-standard.md#transaction-element-library) initially linked 127 definitions to 56 clause versions in Cloud SQL. [Tests](../cloud/feedback/fields.test.mjs) cover rollback, ordered references and historical pins. | Cross-channel parity tests and stable provision and alternative identities. SQL, assembly, the website and MCP share canonical clause keys. The [migration test](../cloud/feedback/rekey.test.mjs) covers rollback and related records. The [lease tests](../tests/test_lease_versions.py) check historical pins. Production verification found 154 canonical IDs with matching approvals after 138 key changes. |
| Publication and history · R1, R2 | **Partial.** [Owner workflow](../cloud/feedback/admin.mjs) and [database](../cloud/feedback/clauses.sql) support drafts, approval evidence, new versions and lineage. [Visual question editing](../app/admin/questions.tsx) supports private drafts, preview and exact approval of labels, guidance and conditions. [Publication tests](../cloud/feedback/admin.test.mjs) verify historical rules and reject cycles. The [shared question library](leaseforms-standard.md#shared-questions) initially gave 127 field definitions independent prompt history. SQL and browser tests cover exact approval, two-clause inheritance, local override and reset. [Question navigation tests](../tests/question-navigation.test.mjs) cover published order, nested search, drafts and alphabetical browsing. Reader comparison and version-specific feedback exist. | Independent alternative histories, versioned rules, editorial rationale and impact, withdrawal handling, public reverse lookup, personal review history. |
| Version retention · R3 | **Partial.** [Lease selection](../leaseforms/assembly/versions.py) and [updates](../app/updates/updates.tsx) preserve pins, offer revisions and import explicit choices. | Local lease records and uploaded manifests do not provide a hosted history, selective hosted update or conflict-aware negotiation merge. |
| Delivery channels · R7 | **Working locally.** [Standard operations](../leaseforms/standard.py) and [stdio MCP](mcp.md) search, retrieve, list variations, compare rendered text and suggest related clauses. | Related results are heuristic. A selected wording diff cannot verify an entire standard. The authenticated internal service is not an externally supported API or remote MCP offering. |
| Transaction and intake · R4, R6 | **Partial.** [Four-model schema](../leaseforms/schemas/crelease.schema.json), [office preset](../leaseforms/intake/presets/office.json), [question selection](../leaseforms/intake/guide.py) and [examples](crelease/README.md). [SQL visibility](leaseforms-standard.md#clause-question-visibility) drives website previews, clause intake and MCP. [Cross-channel tests](../tests/test_standard.py) cover changing party types and evidence requirements. | Persist revisions, evidence and participant permissions. Connect full R107 to canonical decisions. Extend extraction, adaptive follow-up and proposal review to more documents, repeated records and cross-source conflicts. |
| Assembly · R5, R6 | **Partial.** [Native maintenance](../leaseforms/assembly/maintenance.py), [deposit](../leaseforms/assembly/security_deposit.py), expense and bespoke modules coexist with the [full R107 review draft](crelease/r107-sql.md). | Full draft consumes source-style answers, emits Markdown and lists included versions and issues. It lacks complete per-occurrence verification and finished DOCX output. |
| Compare · R2, R5 | **Partial.** [Anchored maintenance review](crelease/maintenance-native/README.md), [bespoke tests](../tests/test_bespoke_placement.py) and clause redlines demonstrate pieces. | No comprehensive elections and deviations package for every family, returned Word reconciliation, or general negotiation timeline. |
| Workspace and partner delivery · R4, R7 | **Account drafts implemented.** [My leases](../app/interview/page.tsx) supports account-owned SQL drafts with autosave. [Tests](../cloud/feedback/leases.test.mjs) verify isolation, snapshot retention and stale write rejection. | Invitations, shared workspaces, hosted tools, partner adapters, licensing and organizational isolation remain open. |

The earlier baseline review at `a945350` used local PostgreSQL, 65 Python tests, nine Node tests and a real stdio client calling all five tools. It did not exercise a hosted MCP server or Word round trip.

**Original documents.** [Storage](../cloud/feedback/documents.mjs) keeps private originals with SQL lease references. [Lease documents](../app/interview/documents.tsx) provides review and verified downloads. [Tests](../cloud/feedback/documents.test.mjs) cover maximum size, stale drafts, isolation, duplicate retries and incomplete transfers. [Operations](leaseforms-standard.md#original-documents) covers retention and access. Earlier text-only uploads require the source file to be uploaded again.

**Session continuity.** [History](../app/interview/history.tsx) shows saved messages, displayed questions, source text and decision events. [Context selection](../standard/history.ts) includes prior uploads and older exchanges within a bounded request. [Tests](../tests/history.test.mts) cover older sources, partial context, unsent draft exclusion and legacy questions. Local Chrome testing covered saving an unsent attachment, resuming, review and reload. Retention and source deletion controls remain open.

**First intake implementation.** The [saved lease](../cloud/feedback/leases.mjs) retains extracted text, messages, cited proposals and review events under the existing owner and revision checks. The [SQL snapshot](../cloud/feedback/interview.mjs) pins approved equipment alternatives for new drafts. The guided form remains available. [Intake tests](../tests/intake.test.mts) cover evidence rejection, corrections, party identity and equivalent HVAC decisions with a message or an LOI. [Lease tests](../cloud/feedback/leases.test.mjs) cover isolation, quotas and saved history. A local Chrome check used synthetic TXT, DOCX and searchable PDF inputs and simulated OpenAI responses. It checked comparison, keyboard dismissal, unsent text, separate decisions and reopening. A live synthetic PDF check extracted eight terms with citations. Independent replacement and reimbursement decisions persisted on reload. The original HVAC follow-up was scripted. The revised [planner](../standard/intake.ts) uses ranked model suggestions and explicit requests for another question. [Tests](../tests/intake.test.mts) cover invalid targets, pending and deferred decisions, order changes and separate party records. Broader model accuracy and conflict handling need more coverage. See [setup and limits](leaseforms-standard.md#conversational-intake).

## Provision-level delivery sequence and exit checks

### 1. Map Maintenance, Repairs and Services

**Family scope.** Include Janitorial Services and Pest Control as separate topics in this family. Review the shared responsibility election and the tenant rubbish duty together. Keep existing wording and election behavior until separate assignments are approved. See the [family inventory](crelease/maintenance-inventory.md).

**Utilities and Telecommunications** remains a separate family for supply and charges, telecommunications, interruptions and sewerage. Map its four existing groups independently. Check the boundary with maintenance using electrical repairs versus utility charges. The former Building services and standalone Janitorial services and pest control labels are historical references only.

**HVAC decisions recorded, verification in progress.** The [decision inventory](crelease/maintenance-inventory.md) maps the profiles and SQL publication chains. Verified 43 approved template digests and 13 released rule digests against published snapshots. Seven HVAC linker tests passed. Direct recovery C is the sole active alternative. A and B are historical in the deployed catalog. The local MCP client filters retired alternatives. No hosted MCP release was verified.

The owner selected GAAP useful life only for expense pools and twice-yearly tenant service independent of filters. The local catalog retires fixed months and its descendants. Six catalog and seven Standard tests passed. Verify deployment, interview guidance and template coverage. Resolve shared feeds before migrating identities.

Inventory each provision, alternative, revision, current SQL ID, transaction element, applicable rule and existing code dependency. Reuse the [worked example](crelease/maintenance-worked-example.md) and [native profiles](../leaseforms/profiles). Mark imported wording, eligibility, gaps and unresolved editorial questions.

**Exit** The owner can trace HVAC maintenance, repair, replacement and reimbursement separately and identify which numbered records are alternatives and which are wording revisions.

The owner approved [individual landscaping questions](crelease/maintenance-inventory.md#landscaping-scope) only for confirmed tenant-exclusive areas. Irrigation charges follow Building Services. Verify that only exceptions trigger a separate payment question. Implementation and testing remain open. Test absent, shared, exclusive, mixed and unresolved cases against Common Areas and utility terms.

The owner selected all three [landscaping alternatives](crelease/maintenance-inventory.md#landscaping-repair-and-replacement) independently for repair and replacement. Verify that maintenance, repair and replacement can differ across all applicable families. Exact wording, approval, implementation and verification across the five libraries remain open.

### 2. Formalize the Clause Library hierarchy

Give each family, provision, alternative and version a stable identity. Preserve approved text, digests, publication and withdrawal history, existing references and private draft pins. Add editorial rationale and impact where supported. Keep unknown dates and reasons explicit.

**Exit** Publish a test revision of one alternative. Verify that the other alternatives remain selectable and unchanged. A recipient can inspect the prior wording, redline and public references without signing in or seeing private usage.

### 3. Complete the corresponding transaction elements

Adopt the [five shared libraries](architecture.md#platform-definitions-and-transaction-values) across intake and verification. **Implemented.** The [editor](../app/admin/fields/manager.tsx) and [classification inventory](transaction-elements.md) cover all 128 existing definitions. The [SQL migration](../cloud/feedback/schema.sql) supplies the baseline and subsequent layouts publish complete classification maps. [Admin tests](../cloud/feedback/admin.test.mjs) and the [128-element test](../cloud/feedback/tenant-healthcare.test.mjs) check approval, preserved bindings, counts and snapshot isolation. Local browser checks cover filtering, reloading a draft, approval and responsive layouts.

1. Extend the inventory to equipment choices and expense configurations outside the current SQL field definitions. Map each to a fact, deal term or derived value. Record type, unit, occurrence scope and permitted alternatives separately. Preserve existing identifiers, bindings, approvals and saved answers.
2. Manage elections as choices on deal terms. Keep their eligibility, dependencies and calculations in versioned rules. Retain review events as transaction history. No separate Decision Library is planned.
3. Use the same definitions in guided and AI intake, playbooks, assembly, comparison and MCP. Record the applicable definition revision, source, confirmation and occurrence for each transaction value. Pin the relevant elements, rules, clauses and template in each document revision's assembly manifest.

**Exit check** — Use the same HVAC replacement element in two leases. Apply a private playbook preference in one and confirm a different LOI election in the other. Verify the appropriate wording in each, preserve both histories after a definition revision and confirm that neither deal changes the shared definition. Check that two lessees retain distinct names and that changing a stop rate recalculates only the affected deal's annual stop.

### 4. Implement the Rule Library

Move applicability, dependencies, eligibility, precedence, incompatibilities, suppression and calculations into approved, versioned rules. Record each result with its inputs and rule version. Keep future playbook preferences distinct from requirements.

#### Contract linker pilot in Maintenance, Repairs and Services

**Production SQL and owner page deployed, 23 December 2026.** The [HVAC linker](../leaseforms/assembly/hvac_linker.py) runs after placement in per-feature Maintenance, Repairs and Services assembly. The [SQL rule catalog](../cloud/feedback/rules.mjs) covers equipment scope, priority, filter and service elections, neglect, funding, recovery, pool exceptions, custom review and the receipt trigger in direct v5 and pool v4. Existing input and pool validators still apply. Inspect `hvacLinkage` for the evaluated inputs, affected occurrences and outcomes. Blocking findings stop final assembly.

The versioned CLI saves rule IDs and definition digests in `leaseVersions.pins`. Rule roots appear in `selectedRuleRoots`, separate from the clause update screen. The [owner editor](../app/admin/rules/manager.tsx) at `/admin/rules` compares a saved draft with its published version. Approval appends a revision under the original root. The SQL service derives the timestamp, definition digest and owner evidence. Only published records participate. For an existing draft inspect `availableUpdates`, then use `--accept-version` with an exact offered ID and fresh output paths or supply a decision file. A pre-linker draft receives initial rule pins on its first linked assembly. Preserve its original manifest.

**Verification and limits.** Local SQL verification passed 66 Node tests and 76 Python tests with published expense and HVAC fixtures, including [rule retention, mixed clause and rule replay, explicit adoption and missing dependencies](../tests/test_hvac_linker.py). The [SQL tests](../cloud/feedback/rules.test.mjs) cover exact approval, immutable releases, replay and privileges. New web drafts snapshot current rules and prior drafts keep their snapshots. Cloud Run revision leaseforms-standard-feedback-00052-jem and Vercel deployment dpl_3odBXLAteykGvUeQ2Ttbb8swmnUC were promoted. All 76 Python tests also passed against the production SQL snapshots. Five synthetic configurations reproduced 13 pins each. The signed-out admin page redirects to sign-in. In the signed-in production editor all 13 current version IDs and digests matched SQL. Search, history, edit and undo passed with zero saved drafts. Approval and publication were tested only in isolated SQL. In-browser execution and rule upgrades for existing web drafts, per-unit and period scoping, general defined-term resolution and post-signing event handling remain open. The pilot works at premises scope and does not determine whether neglect occurred.

Prove the [contract linker](architecture.md#contract-linker) on a synthetic HVAC transaction. Start with tenant maintenance, landlord replacement and tenant reimbursement for neglect. Confirm the complete, compatible case passes. Vary one fact or provision at a time.

1. Remove a required definition and identify the provision that references it.
2. Assign incompatible replacement duties for the same equipment and period. Verify that duties for separate units do not conflict.
3. Omit the reimbursement deadline when the selected rule requires it. Confirm the requirement disappears when reimbursement is disabled.
4. Flag possible duplicate recovery through direct reimbursement and operating expenses for review. Distinguish this from an explicit prohibition.
5. Change a recovery election and verify all affected findings match a fresh evaluation. Clear stale findings and preserve the prior revision's results.

For each case, assert the outcome, affected occurrences, inputs and rule versions. Pass this evidence to the assembly manifest work in milestone 5.

**Exit** Test an eligible reimbursement, conflicting recovery methods and a missing required companion provision. Show which rule applies and why. A rule-only revision preserves the prior result for a pinned transaction.

### 5. Preserve transaction-specific assembly manifests

Implement the [assembly manifest](architecture.md#r3-preserve-the-deal-across-library-updates) for each document revision. Record the template composition and formatting profile IDs and revisions separately. Include exact component versions, confirmed choices, occurrence evidence and reproduction inputs. Generate a recipient-safe view.

**Exit** Rebuild a synthetic document after publishing a wording revision and a rule change. Match the original occurrences, elections and evidence. Verify new-deal selection, explicit adoption, retention, stale choices, conflicting negotiated edits and executed-document protection.

### 6. Verify provisions and review exceptions

Compare two different valid compositions. Distinguish library history, transaction verification and negotiation history. Test a changed amount, an approved election differing from a playbook preference, edited wording, a bespoke recovery cap, an optional omission, a required omission, a conflict and a damaged anchor.

**Exit** A checked-in fixture suite puts each change in the correct report. An approved election retains standard status. Only an applicable rule or template requirement supports an omission finding. Unknown text remains unverified. Report wording coverage, completeness and compatibility separately.

**Standalone provision test** Apply the [four governing principles](architecture.md#template-library-and-governing-principles) to HVAC replacement. On the website and through MCP, retrieve an approved alternative without selecting a template or creating a lease. Compare a proposed edit against that version and verify that both channels identify the same departure. Switching to another eligible approved alternative should register as an election. Preserve the published wording throughout and clearly limit findings to the provision reviewed.

### 7. Extend across the remaining families

Apply the library review in this order. Resolve shared dependencies early. Track approval, transaction elements, rules, template coverage and open decisions separately for each family.

| Wave | Families |
|---|---|
| 1. Property operations | Maintenance, Repairs and Services · Utilities and Telecommunications · Premises, Access and Common Areas |
| 2. Economics | Operating Expenses and Recoveries · Rent, Payments and Deposits |
| 3. Transaction foundations | Parties and Agreement · Lease Term and Possession · Condition, Improvements and Alterations |
| 4. Occupancy | Property Use and Restrictions · Compliance and Regulatory Matters · Environmental Matters |
| 5. Risk | Insurance, Indemnity and Liability · Casualty and Condemnation · Guaranties |
| 6. Transfers and future rights | Assignment, Subletting and Transfers · Options and Preferential Rights · Financing and Lender Protections |
| 7. Enforcement and exit | Defaults, Remedies and Dispute Resolution · Notices and Communications · Surrender and Holding Over |
| 8. Final review | Brokerage · General Provisions |

**Library exit per family.** Verify each primary and related topic, identify missing provisions, confirm alternatives and rules, check the transaction elements and template associations, and record owner decisions. Defer document generation and replay until the library phase is complete.

**Options and Preferential Rights.** The catalog and Rule Library group the three existing rights as follows.

| Topic | Existing clause ID | Review focus |
|---|---|---|
| Renewal and Extension | `leaseforms.extension` | Exercise window, notice and extension rent |
| Purchase | `leaseforms.purchase-option` | Exercise conditions, purchase price and closing |
| First Refusal | `leaseforms.first-refusal` | Triggering offer, matching terms and response deadline |

Map the holder, obligated party, trigger, notice, expiration and transfer conditions for each right. Verify that selecting one right does not imply another. Review interactions between purchase and first refusal. Consider first offer, expansion, contraction, early termination and relocation separately as potential additions. Keep default and casualty termination in their originating families.

After the library phase, repeat manifest reconstruction and exception tests for each family. Prioritize dependencies shared with maintenance, including expense recovery. Track verified coverage and unresolved gaps by family.

**Exit per family** Demonstrate independent provision retrieval and verification, historical reconstruction and consistent results in each supported channel. Document unsupported cases.

## Deferred delivery workstreams

### AI-assisted intake and document delivery

**Ongoing work — adaptive follow-up across the transaction.** The model ranks open questions across eligible topics and party records. The application rechecks those choices on every review. Extend testing to competing documents and more complex deals. The [conversation](../app/interview/conversation.tsx), [LOI reader](../app/interview/upload.ts), [server action](../app/interview/chat-actions.ts) and [review rules](../standard/intake.ts) implement the first workflow. Compare the model's extraction with synthetic source passages and the manual path before using client material. The [intake requirements](architecture.md#conversational-intake-and-document-uploads) and [clause review requirements](architecture.md#clause-review-during-ai-questions) govern this work.

#### 1. Start a conversation from an LOI or message · R3, R4, R6, R7

1. Extend saved deals with revisions, source locations, competing assertions, decision events, permissions and pinned versions. Map existing answers to typed transaction elements with stable party and signer IDs. Keep existing drafts, CLI inputs and manifests readable.
2. Accept a synthetic LOI and free-form instructions in either order. Keep uploads private to the authorized deal. Check access, retention and provider handling before processing client documents. Treat document contents as evidence only. Report unreadable passages and allow manual entry.
3. Propose terms with supporting excerpts. Let the drafter accept, correct, reject or defer them. Validate types, dependencies and calculations in the application. Ask a focused follow-up about an unresolved issue, with **Review clauses** on that question from the first working example.

**Exit** — A synthetic LOI assigns routine HVAC maintenance to the tenant but leaves replacement open. Confirm maintenance and ask to resolve remaining HVAC duties. Verify that the model can ask about replacement without repeating the settled term. Request a different topic while replacement is open and check that the assistant follows that preference. Open the relevant approved alternatives directly from the question, compare the wording and return with a partially typed answer intact. Respond in ordinary language about both responsibility and reimbursement. Confirm the two decisions independently and trace each to evidence and the affected clause. Repeat from conversation alone and verify identical selections for identical confirmed inputs.

#### 2. Expand evidence review and adaptive follow-up · R3, R4, R6

Add term sheets, correspondence, prior leases and reuse of previous deals. Support batch confirmation and corrections. Preserve source locations and distinguish extracted values, profile information, calculations and user decisions. Refresh open issues after each new source or changed answer.

**Exit** — An email conflicts with the LOI rent. Show both passages and ask which governs. Rejecting the proposed change preserves the confirmed deal. Accepting a correction records the decision and refreshes dependent amounts and questions. Reopen the deal and recover the evidence, including inactive answers. Test repeat parties, nested signatures, options, expenses, absent equipment and missing evidence.

#### 3. Synchronize the workspace and clause recommendations · R1, R3, R4, R7

Keep conversation, editable terms, unresolved issues and the lease preview synchronized. Explain eligible approved variations and show the wording affected by a proposed decision before acceptance. Use the same element and clause operations for the website and authorized host integrations.

**Exit** — Test zero, one and multiple relevant provisions, an unavailable version and a new publication during an older draft. Compare displayed wording and version IDs with the pinned approved SQL records. Verify that AI explanations and proposed changes remain distinct from approved text. On mobile and by keyboard, open and close review without navigation, lost input or implicit approval. Switching between form and chat preserves the same confirmed answers.

#### 4. Route focused questionnaires to participants · R4, R6, R7

Generate an editable questionnaire for unresolved issues within a participant's authority. Let the drafter review it before sharing, reserve legal decisions for the designated reviewer and hold replies for acceptance.

**Exit** — A broker, landlord, tenant and attorney see only authorized questions and evidence. Resolve a conflict, regenerate the questionnaire and verify that settled questions disappear. Trace accepted changes to affected provisions. Rejected replies leave confirmed terms unchanged.

#### 5. Complete Word assembly and verification · R1–R6

Build reusable document structures that reference approved provisions, transaction elements and rules by ID. Let the owner specify document requirements. Test that a drafter can select an eligible alternative or negotiate a private edit without changing the template or the shared provision.

Implement [separate composition and formatting profiles](architecture.md#document-composition-and-formatting-profiles) in the Template Library. Let a drafter preview and switch compatible profiles for the same assembled content. Keep the original render and its pinned profile revision available.

**Evaluate Word generation libraries when document generation resumes.** Compare [docx (TypeScript)](https://github.com/dolanmiu/docx), [python-docx](https://github.com/python-openxml/python-docx) and [Microsoft Open XML SDK](https://github.com/dotnet/Open-XML-SDK). Generate editable DOCX files from the same assembled R107 lease under both formatting profiles. Apply the acceptance test below to each library, including a case where omitting a conditional section changes numbering and cross-references. Also assess the Open XML SDK for independent structural validation alongside LeaseForms checks against the assembly manifest.

**Evaluate document renderers when rendering work resumes.** Compare [SuperDoc](https://github.com/superdoc/docx-editor), [EigenPal DOCX Editor](https://github.com/eigenpal/docx-editor), [OOXML Pages](https://github.com/Kai-Jungsthoefel/ooxml-pages) and [Parchment](https://github.com/kazazEdis/parchment) using the same representative R107 lease. Under both formatting profiles, compare each read-only browser preview with desktop Word. Check pagination, numbering, cross-references, tables, signature blocks and exhibits.

Evaluate editing separately where supported. Test whether provision IDs, tracked changes and comments survive editing and reopening the DOCX in Word. Keep assembly and verification in LeaseForms. Before selecting a renderer, identify which features require a commercial license and review self-hosting and licensing requirements for direct and embedded use.

**Acceptance test** Render one confirmed lease twice, once with the LeaseForms profile and once with a fictional law firm's profile. Reopen both Word files. Verify different styles and numbering, identical provision IDs, order, approved versions, wording, negotiated edits, values, elections, signers and cross-reference targets. Confirm that the exception report identifies no substantive change. Reject a profile that hides a required paragraph. Revise the firm profile and reproduce its earlier rendering from the saved manifest.

Extend provision mapping and manifest coverage across the supported R107 scope. Exercise Word formatting early with numbering, conditional sections, schedules, repeating parties, signatures and exhibits. Preserve native decision evidence through formatting. Reconcile legacy HVAC profile checks with the twice-yearly service decision. Resolve or visibly block annual rent without source wording, the landlord-only broker spelling discrepancy, incomplete schedules and exhibit references. Require owner approval for substantive changes.

**Exit** — generate, reopen and inspect representative Word leases with their assembly manifests and recipient package. Return a document edited outside the platform and detect changed, inserted, missing, reordered and unmapped content. Check text and layout separately. Verify historical reconstruction after an upgrade. Never mark an incomplete draft final.

**Negotiation verification exit (planned).** Return a Word draft with a tracked HVAC edit and a rent change made with tracking off. Identify the rent change as undisclosed, show both amounts and block finalization. Repeat with only tracked edits and documented decisions on earlier redlines. Verify no false alarm. Test a wrong baseline and an unreadable section as incomplete. Confirm that correcting the draft and verifying it again permits fresh approval, and that a subsequent edit invalidates that approval.

#### 6. Complete collaborative review and delivery · R2–R5, R7

Connect the intake workspace to negotiation, redlines and Word downloads. Include personal changes-since-review reports. Keep access to a single clause independent of a deal.

**Exit** — complete a synthetic transaction from intake through negotiation and download. Reopen the original, inspect changes and confirm a recipient can verify each provision against its approved version without seeing private notes. Measure time to identify deviations and the number of missed exceptions.

### Pilot hosted read-only distribution

Extract a versioned public service contract from the existing operations. Add authenticated HTTP and remote MCP adapters with scoped access, account isolation, usage records, rate limits, revocation and bulk extraction controls. Preserve free human access to published history. Keep service credentials and private editorial records behind the service boundary.

**Exit** — a test client outside the developer environment can invoke the same five tools without local cloud credentials. Compare website, API and MCP results for the same IDs and elections. Verify clean wording, explicit defaults, omission handling, draft exclusion and denied access after revocation. Pilot one provider after validating its terms and distribution requirements. Provider selection and public listing remain separate decisions.

**Commercial launch after the pilot (planned).** Offer LeaseForms MCP and LeaseForms API as independently purchasable products. Verify that an MCP-only customer can subscribe, connect an assistant and use the five hosted read-only tools without buying a website or API plan. Test the reciprocal API-only case. Confirm each plan meters its own usage and denies access to unpurchased services. For a customer with both, revoke one and verify the other still works. Check that neither purchase alone grants access to private agreements. Pricing, allowances and bundles remain open.

## Further expansion

### Extend coverage and distribution · R1, R6, R7

Prioritize optional property-specific templates, the separate R108 source review, jurisdiction coverage, amendments and partner mappings from demonstrated demand. Evaluate Word integration, organization-specific standards, provider packages, embedded components and enterprise licensing. Preserve unrepresentable fields and identify mapping losses in partner round trips.

Use CLE and real estate CE pilots to test comprehension of elections versus deviations and recruit participants. Track qualified pilot requests, recurring workflow issues and support effort. Evaluate accreditation, pricing and partnerships before expansion.

**Exit per integration** — establish content rights, isolation, field mapping, compatibility tests, operational cost and measurable customer value. No commitment to a particular vendor or educational rollout.

## Lease Checker and CLM Light

Keep Maintenance, Repairs and Services as the next provision milestone. The [integration direction](architecture.md#commercial-leasing-integrations-and-clm-light) adds the following work. Sequencing and packaging are proposals. No implementation status changes.

### Lease Checker acquisition pilot

Reuse [Compare](../app/compare/document-review.tsx) and its [report](../standard/document-review.ts) for a standalone commercial lease check. Start with local DOCX screening. Explain the comparison baseline, findings and unassessed content. A difference from the Standard alone does not establish an error. Offer to revise a draft or start a new lease with user-confirmed terms. Require explicit consent before transferring data out of the browser. Preserve the original.

**Pilot exit** A visitor can review a synthetic draft, distinguish an approved election from modified wording, inspect an unmatched passage and start a draft without retyping confirmed terms. Measure completed checks, draft starts and false positives without logging document text. Test conversion before expanding file formats.

### CLM Light and partner distribution

1. Pilot one executed commercial lease plus a signed amendment. Store confirmed source revisions separately from working drafts. Show which provision controls a renewal option, its exercise window, responsible party and source. Require confirmation of external events. Offer reminders and a draft for review.
2. Check proposed follow-on documents against the effective agreement. Test an amendment changing the exercise window. Preserve the original, supersede stale reminders and flag a draft using the old date. If evidence is missing or contradictory, show why and withhold a definitive deadline. Do not send notices automatically.
3. After the public read-only pilot, test separately authorized access to private records. A partner API returns effective terms, obligations, evidence references and revision IDs. MCP lets an authorized assistant answer the same questions and later propose a draft for approval. Partners can run their own reminders. Test identical answers across channels, stale revisions, revoked access and cross-account denial.

**Commercial hypotheses** Retain Lease Builder (per document), Lease Checker (free diagnostic with optional paid review), Lease Vault and Lease Assistant (CLM Light subscription), LeaseForms Pro (portfolio subscription), LeaseForms MCP (standalone subscription with possible usage charges) and LeaseForms API (usage-based partner access). Validate demand and costs before setting prices or separate product tiers.

## Maintaining the roadmap

Run the [local SQL setup](leaseforms-standard.md) and [MCP check](mcp.md). With local SQL selected, run `python -m unittest discover -s tests` and `node --test tests/*.test.mjs cloud/feedback/*.test.mjs`. Run `node --experimental-strip-types --test tests/intake.test.mts` for the conversation rules. When advancing a milestone, link the implementation, tests, limitations and release evidence. Keep policy decisions in the [master](architecture.md).

## AI usage by transaction

The web interview exposes recorded tokens, estimated cost and per-request details in AI usage on the private lease. Owner-only AI Model Management is backed by Cloud SQL. It includes task assignment, provider checks and history, independently versioned plans, enrollment and monthly cost, charge and estimated margin reporting. The MCP adapter supports opt-in metered catalog reads. The default local tools remain unmetered.

Verification covers the production build, SQL-backed owner UI at desktop and mobile sizes, an assignment change and reload, receipt replay, mid-request pricing changes, duplicate MCP events, cancellation and historical statement preservation. The official Markdown table parsed successfully. Synthetic browser data retained the same 3,300 tokens and $0.006675 estimate after sign-in.

AI Model Management includes default, administrator and web plan hourly limits. [SQL integration tests](../cloud/feedback/ai-admin.test.mjs) verify precedence, exhaustion, zero limits, plan transitions and reset behavior. The [shared balance display](../app/quota.tsx) covers interviews and document review.

[Party profiles and playbooks](../app/interview/profiles.tsx) work from My documents and inside the interview. [SQL tests](../cloud/feedback/profiles.test.mjs) cover isolation and stale writes. [Application tests](../tests/profiles.test.mts) cover independent tenant status, conflicting answers and selected preferences. Browser verification reused an entity and signer with different retail and office defaults and preserved the first lease after a profile edit. [Interview matching](../tests/party-match.test.mts) suggests saved parties and property playbooks after intake. Browser tests verify the review step, opt-in preferences and a single saved party after reload. Sharing across accounts remains outside this release.

[Expense shortcuts](../app/interview/expenses.tsx) support seven structures, private playbook preferences, source-linked LOI recognition with editable stop amounts, units, rentable areas, covered categories and CAM base years, pinned clause previews and transaction history. [Recognition tests](../tests/expenses.test.mjs) and [SQL fixture tests](../cloud/feedback/fields.test.mjs) cover source evidence and actual clause output. [Approved expense formulas](crelease/expense-stop-cam-base-year-draft.md) are available for new snapshots, playbooks and review assembly. The [owner release](../cloud/feedback/expense-release.mjs) runs once inside an operator transaction after question migration, using the SQL clause owner's account ID. Verify all four current versions before committing. Publication retains Common Areas version 1. Broader operating expense pools and automated reconciliation remain open.

The [tenant information layout](../cloud/feedback/tenant-healthcare.mjs) groups repeatable lessee details and the separate healthcare election. [Integration tests](../cloud/feedback/tenant-healthcare.test.mjs) verify independent answers for two lessees, unchanged clause definitions and preserved prior snapshots.

The [caching dashboard](../app/admin/ai/cache-report.tsx) aggregates historical usage by UTC date, model and task. Net provider estimates include read discounts and write premiums. Tests cover breakpoint placement, older models, source selection and historical rate changes. Browser checks exercised a saved upload, follow-ups and the owner dashboard with synthetic usage.

Remaining work includes provider invoice reconciliation, payment collection, subscription lifecycle integration with a payment processor and mandatory authentication and entitlement enforcement for a hosted commercial MCP gateway. Review and drafting remain future AI tasks. Keep private usage and commercial terms out of public clause responses.

## Document navigation

The homepage, template chooser, private document list, clause index, integration guide and owner navigation share a single identity. Browser checks cover mobile menu navigation, homepage search, client-side transitions, the sign-in return path, the owner tools and reopening a draft. Next, define document-specific fields, clause applicability, creation and assembly rules for each additional template. Keep those templates marked as planned until each has a tested workflow.

## Template Library and comparison

Composition editing and reusable formatting profiles are planned work. The owner manages the SQL catalog through `/admin/templates`. Only available entries bound to a supported workflow can create a draft. Commercial lease is the only implemented interview. Each additional document type needs tested fields, clause applicability and assembly before launch. SQL tests cover duplicate names, stale submissions, hidden templates and preserved historical titles. Browser tests cover adding, listing and withdrawing a planned type.

The homepage and `/compare` support single-clause and Word draft review by exception. The browser generates a consolidated report from approved clause versions, including the versions available from a saved interview. A fictional DOCX pair exercised amount capture, option identification, altered wording, an omitted clause, a table, tracked changes, an extra provision and a header. A longer 276-paragraph fixture exercised coverage, and the browser check verified HTML export and print rendering. Unit tests cover overlapping categories, evidence limits, order changes, duplicate and missing clauses, table boundaries and exclusions.

The [optional review panel](../app/compare/review-panel.tsx) lets signed-in reviewers preview and authorize a batch of passages. The SQL Review assignment controls each call. Verified draft quotations, suggested classifications, explanations and follow-up questions accompany the local report and its exports. [Tests](../tests/ai-review.test.mts) cover malformed, missing and misattributed evidence. Coverage is limited to selected excerpts.

Remaining work includes complete assembly manifests for each document revision, exact document anchors, richer support for repeated records, images and complex Word fields, separately verified deal schedules, negotiation history and persistent review decisions. Current automated findings require human verification.

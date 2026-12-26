# Maintenance, Repairs and Services decision inventory

Owner review draft | 23 December 2026 | Code baseline `fa9e64c`

The original maintenance snapshot covers 43 approved records from five maintenance libraries and 13 released HVAC rules. SQL controls publication. Direct reimbursement is decided. Other classifications remain proposals. Existing lease pins, profile defaults and wording stay unchanged.

## Janitorial Services and Pest Control

Both topics reference the existing approved clause `leaseforms.janitorial-pest@1` (R107 P0180), in addition to the 43 records inventoried below. The transaction element `Party Responsible for Janitorial Services` assigns both duties together. The tenant retains the separate rubbish containment and disposal duty. Separate topic labels do not authorize separate elections. Review whether independent allocations are needed before changing the element or wording.

The four former Building services groups belong to Utilities and Telecommunications. Keep system repairs here and supply charges there.

## Owner decisions and remaining questions

1. **Direct reimbursement.** Keep three economic choices distinct in the inventory. Direct @1 spreads net cost over the remaining full months of the initial term. @2 uses GAAP useful life with payments limited to the initial term. @3 continues scheduled installments through effective renewals and extensions. **Owner decision.** Offer only C (root @3, current @5) for new selections. Retire A (@1) and B (@2) from active choices. Keep these records accessible as history. Pool recovery is a separate decision.
2. **Pool recovery · owner decision.** Offer only GAAP useful life (root @2, current @4). Preserve fixed months (@1) as history. A pool election needs an eligible pool and a compatible exclusion or exception.
3. **Service · owner decision.** Use twice yearly for the elected tenant agreement, consistent with the approved semi-annual provision. Disregard quarterly source guidance. Keep filter changes independent. The original profiles still flag the source conflict. Verify the interview and update the release check when revising profiles.
4. **Scope.** Allocate Maintenance, Repair and Replacement independently. Landlord performs all three for Shared Building Systems. Use the approved Building Systems Exclusion for applicable allocations.

### Verification and next review

The authenticated SQL-backed clause snapshot matched the text below for all four pool versions, HVAC service and filters, both landscape choices and the shared-feed boundary. All nine were approved. The service election remains a yes/no decision. No separate frequency election is required.

| Retrospective review | Disposition |
|---|---|
| [All 11 Maintenance topics](maintenance-retrospective.md) | Shared duties and initial payment are assigned to Landlord. Recovery remains separate. The owner omitted the Required Work damages cap from standard content. Keep the approved notice and reimbursement procedures. |

### Landscaping scope

**Owner decision.** Ask about individual landscaping responsibilities only for confirmed tenant-exclusive landscaping, including only the exclusive portion of a mixed site. Tenancy alone does not determine location or cost recovery.

**Owner decision on irrigation costs.** For exclusive-use landscaping, follow Building Services (`leaseforms.services.building-service-responsibilities@1`) without a separate payment question unless an exception applies. The multi-tenant branch addresses services without separate metering. Flag unclear coverage or overlapping Common Areas charges for review. Both landscape alternatives leave the watering duty with the tenant regardless of who pays.

**Proposed interview and review cases.** Ask “Which landscaped areas, if any, are covered by this lease?” Leave an unanswered question unresolved.

| Answer | Review path |
|---|---|
| None | Skip landscaping duties, watering and related cost questions. Preserve unrelated Common Areas provisions. |
| Common areas only | Check Common Areas duties and applicable expense terms. Skip premises landscaping duties. Confirm whether costs are recoverable and avoid duplicate utility charges. |
| Exclusive to the premises | Review maintenance and watering duties. Apply Building Services to irrigation charges unless an exception applies. |
| Both | Identify each area and apply each path separately. Flag overlapping duties or charges for review. |

**Library evidence and gap.** SQL Common Areas @1 and @2 include landscaped areas and refer to utility expenses for landscaping and sprinkler controls. Both maintenance alternatives use broad language and require tenant watering. Review their scope before using either on a mixed site. The legacy profile requires a landlord or tenant selection even when no landscaping exists. Its lead-ins and fallback conditions also depend on that selection. These cases need transaction element, rule and template verification. No wording change is approved.

### Landscaping repair and replacement

**Owner decision on available choices.** For the tenant-exclusive portion only, offer all three alternatives independently for repair and for replacement. Maintenance remains separate. These summaries describe the choices. Exact wording still requires separate approval.

| Alternative | Responsibility for the selected duty |
|---|---|
| A | Landlord |
| B | Tenant |
| C | Landlord except for damage caused by tenant negligence |

| Library | Implementation and verification still required |
|---|---|
| Clause | Draft three alternatives per duty. Check for overlap with broad landscaping language. For C, clarify who arranges and pays for the work when the exception applies before approval. |
| Defined Terms | Review Maintenance, Repair and Replacement against the identified unit (plant, bed or entire landscaped area). Keep allocation separate from meaning. |
| Transaction Element | Capture repair and replacement separately from each other, maintenance and watering. Test all nine repair and replacement combinations. Preserve unanswered elections. |
| Rule | Skip absent and shared-only sites. On mixed sites limit the election to exclusive areas. Flag conflicting selections. Choosing C does not establish negligence. |
| Template | Associate all three alternatives with eligible templates. Verify that none is preselected. Defer preferences to playbooks. |

## Shared Building Systems

**Owner decision.** Separate sole standard provisions assign Maintenance, Repair and Replacement to Landlord. Landlord pays providers. The recovery alternatives below require separate selections. No defaults apply.

**Shared Building Systems · approved draft 2 · `leaseforms.term.shared-building-systems@1`**

On 23 December 2026 the owner stated “I approve this definition as written.” The [SQL release](../../cloud/feedback/shared-building-systems-release.sql) records `owner-2026-12-23-shared-building-systems`. Approval covers the definition only.

Shared Building Systems are building systems, equipment and portions thereof that serve two or more individual premises or any part of the Common Areas, regardless of their physical location. They include electrical feeders and distribution equipment, water supply mains, sanitary sewer lines, gas supply lines, HVAC equipment and ductwork, fire suppression systems and other systems that meet either condition. A branch or component serving only a single premises and no part of the Common Areas is excluded, even if connected to a Shared Building System.

| Independent decision per shared portion | Proposed review |
|---|---|
| Maintenance | Landlord performs or arranges Maintenance. Check overlapping service agreements and filter duties. |
| Repair | Landlord restores the system or arranges the work, including replacing failed components. Review cost limits separately. |
| Replacement | Landlord performs or arranges whole-item Replacement. Landlord pays the provider. |
| Expense recovery | For each cost category determine whether reimbursement is allowed, by which method and in what share. Check pool eligibility, capital exclusions, exceptions and duplicate charges. Do not infer recovery from an allocation or from common use. |

**Review cases.** A shared main inside a suite and the same main outside it receive the same classification. Include a circuit serving only a common parking lot, HVAC serving only a common lobby and a system serving one suite plus a Common Area. Exclude a branch serving only one suite even when routed through a common hallway. If the service boundary is unknown, request clarification. Verify different parties can hold different duties with no recovery, and that a recovery election changes no performance duty.

### Maintenance of Shared Building Systems

**Applicability.** Use the [property and building scope](../architecture.md#property-building-and-leased-premises) for each site. A lease may cover Building A and two suites in Building B. A system serving just those leased spaces can still serve one Leased Premises. Check for other premises or Common Areas before including it.

**Approved sole standard provision · `leaseforms.maintenance.shared-building-systems-maintenance@1`**

Landlord shall perform or cause to be performed all Maintenance of the Shared Building Systems.

The owner approved this exact text as the sole standard provision on 23 December 2026. The [SQL release](../../cloud/feedback/shared-building-systems-maintenance-release.sql) records `owner-2026-12-23-shared-building-systems-maintenance`. Do not offer a party election. A tenant duty requires a negotiated departure. Review the tenant residual obligation, HVAC service agreement, filters, manufacturer recommendations and Common Areas for overlapping duties.

### Repair of Shared Building Systems

**Approved sole standard provision · `leaseforms.maintenance.shared-building-systems-repair@1`**

Landlord shall perform or cause to be performed all Repair of the Shared Building Systems.

On 23 December 2026 the owner stated “I approve this as the sole standard provision for Repair of Shared Building Systems.” The [SQL release](../../cloud/feedback/shared-building-systems-repair-release.sql) records `owner-2026-12-23-shared-building-systems-repair`. Do not offer a party election. Check a failed component in a shared unit, a dedicated branch and a tenant-caused failure. The cause of damage does not change who arranges Repair under this provision. Review recovery of costs separately.

### Replacement of Shared Building Systems

**Approved sole standard provision · `leaseforms.maintenance.shared-building-systems-replacement@1`**

Landlord shall perform or cause to be performed all Replacement of the Shared Building Systems.

On 24 December 2026 the owner stated “I approve this as the sole standard provision for Replacement of Shared Building Systems.” The [SQL release](../../cloud/feedback/shared-building-systems-replacement-release.sql) records `owner-2026-12-24-shared-building-systems-replacement`. Omit the party election. Apply the approved Replacement definition and any applicable new-item requirement.

### Payment and expense recovery

**Initial Payment of Shared Building Systems Expenses · approved sole standard provision · `leaseforms.maintenance.shared-building-systems-initial-payment@1`**

Landlord shall pay all amounts due to contractors, suppliers and other service providers for the Maintenance, Repair and Replacement of the Shared Building Systems. Tenant shall reimburse Landlord only to the extent expressly provided in this Lease.

On 24 December 2026 the owner approved the exact text above as the sole standard initial payment provision. The [SQL release](../../cloud/feedback/shared-building-systems-initial-payment-release.sql) records `owner-2026-12-24-shared-building-systems-initial-payment`. No separate invoice payer election applies. The provision creates no independent right of recovery.

**Maintenance expense recovery · owner decision, 24 December 2026.** For each identified system or group of systems, offer all three alternatives below where eligible. No method is preselected. Existing provisions supply the formulas. Check their scope before linking them.

| Path | Applicable catalog reference and check |
|---|---|
| Included in Base Rent | No separate charge. Check `leaseforms.cam.included-in-base-rent@1` for shared items. |
| Common Area Maintenance | Use the agreed CAM share for expressly covered costs under `leaseforms.cam.separate-fixed-share@1`. |
| Operating Expenses | Use `leaseforms.operating-expenses.building-proportionate-share@1` for expressly listed building costs. Review the denominator for systems serving a subset of suites or multiple buildings. |

All three expense records matched their approved SQL hashes on 24 December 2026. Shared status alone does not establish CAM eligibility. The building Operating Expenses provision excludes common-area costs and requires a documented allocation for mixed invoices before applying the tenant share. Block duplicate recovery of the same cost. Review Repair and Replacement separately, including capital exclusions, exceptions, GAAP useful life and tenant-caused damage.

### Notice of Required Maintenance, Repair and Replacement

**Approved as written · 24 December 2026.** [Sole standard notice provision](../../cloud/feedback/landlord-work-notice-release.sql) for all Landlord work, including Shared Building Systems.

Tenant shall promptly notify Landlord in writing of any condition of which Tenant becomes aware that requires Maintenance, Repair or Replacement by Landlord under this Lease.

Landlord shall perform or cause to be performed all Maintenance, Repair and Replacement for which Landlord is responsible under this Lease with reasonable diligence after receiving notice from Tenant or otherwise obtaining actual knowledge of the condition requiring such work, whichever occurs first.

Landlord’s obligation to perform scheduled, routine or preventive Maintenance shall not be conditioned upon notice from Tenant. Tenant’s failure to provide notice shall not relieve Landlord of any obligation concerning a condition of which Landlord has actual knowledge.

Preserve existing pins to `work-notice-and-liability@1`. Do not combine its notice condition with the approved provision in new templates. Review limits on liability separately.

### Failure to Notify

**Approved as written · 24 December 2026.** [Sole standard provision](../../cloud/feedback/failure-to-notify-release.sql) for ordinary and emergency work notices.

If Tenant fails to provide any notice required under the provisions of this Lease concerning Maintenance, Repair or Replacement, Tenant shall be responsible for any additional damage and reasonable expenses to the extent caused by Tenant’s failure to provide timely notice.

Tenant shall not be responsible under this provision for the original condition requiring Maintenance, Repair or Replacement or for any damage or expense that would have occurred or been incurred had Tenant provided timely notice.

Tenant’s failure to provide notice shall not relieve Landlord of its obligations under this Lease or transfer responsibility for the performance of any Maintenance, Repair or Replacement from Landlord to Tenant.

### Reimbursement of Tenant-Caused Damage

**Approved as written · 24 December 2026.** [Sole standard reimbursement procedure](../../cloud/feedback/tenant-damage-reimbursement-release.sql). Address Additional Rent separately through a generally applicable provision.

Except as otherwise expressly provided in this Lease, whenever Tenant is responsible under this Lease for damage or expenses for which Landlord has paid, Tenant shall reimburse Landlord for the reasonable and necessary costs actually paid by Landlord to the extent attributable to Tenant’s responsibility.

Landlord shall deduct insurance proceeds, warranty payments, rebates and other credits or reimbursements attributable to the same costs and shall credit Tenant for any amounts previously paid by Tenant. Landlord shall make any corresponding adjustments necessary to prevent duplicate recovery.

Landlord shall provide Tenant with copies of applicable invoices, evidence of Landlord’s payment and an itemized statement identifying the basis for Tenant’s responsibility and showing the calculation of the amount due.

Tenant shall reimburse Landlord within thirty (30) days after receiving such documentation.

Shared systems damage revision 2 uses this procedure. Preserve the distinct liability triggers and avoid duplicate claims under Failure to Notify, tenant damage and expense pools. Review the legacy neglect remedy separately.

### Emergency Notification

**Approved as written · 24 December 2026.** [Sole standard emergency notification provision](../../cloud/feedback/emergency-notification-release.sql), supplementing the standard Landlord work notice.

If Tenant becomes aware of a condition requiring immediate attention to prevent or mitigate injury to persons, damage to property or a material interruption of essential services, Tenant shall immediately notify Landlord or Landlord’s designated emergency contact by telephone or other reasonably available means of communication.

Notwithstanding any contrary notice provision of this Lease, such notification shall constitute sufficient notice to Landlord for purposes of responding to the emergency. Tenant shall confirm the notification in writing as soon as reasonably practicable thereafter. Failure to provide written confirmation shall not relieve Landlord of its obligations concerning an emergency of which Landlord has actual knowledge.

Nothing in this provision shall require Tenant to delay contacting emergency services or taking reasonable measures to protect persons or property.

Track the designated emergency contact as a transaction element.

### Emergency Work Authorization

**Approved as written · 24 December 2026.** [Sole standard provision](../../cloud/feedback/emergency-work-authorization-release.sql), including for Shared Building Systems. Reserve broader authority for negotiation.

Tenant may take reasonable measures necessary to protect persons or property from imminent harm arising from an emergency. Except for such protective measures, Tenant shall not perform or arrange for the performance of any Maintenance, Repair or Replacement that is Landlord’s responsibility under this Lease without Landlord’s prior authorization.

Landlord may provide such authorization orally in an emergency, subject to subsequent written confirmation. Any work authorized by Landlord shall be performed by appropriately qualified persons in accordance with applicable laws and the scope of Landlord’s authorization.

Nothing in this provision shall obligate Tenant to perform or arrange for any work that is Landlord’s responsibility under this Lease.

Coordinate template placement with alteration consent and emergency access.

### Reimbursement of Authorized Emergency Expenses

**Approved as written · 24 December 2026.** [Sole standard provision for authorized emergency work](../../cloud/feedback/authorized-emergency-expenses-release.sql).

Landlord shall reimburse Tenant for all reasonable and necessary expenses actually paid by Tenant for emergency work performed or arranged by Tenant within the scope of Landlord’s authorization.

Tenant shall provide Landlord with copies of applicable invoices, evidence of payment and a description of the work performed. Landlord shall reimburse Tenant within thirty (30) days after receiving such documentation.

Tenant shall credit Landlord for any insurance proceeds, warranty payments, rebates or other reimbursements received by Tenant for the same expenses. Neither party shall be entitled to duplicate recovery of any expense.

Landlord’s reimbursement of Tenant shall not relieve Tenant of any independent obligation under this Lease to reimburse Landlord for expenses otherwise recoverable from Tenant.

### Emergency protective expenses

**Approved as written · 24 December 2026.** [Sole standard reimbursement provision for emergency protective measures without prior authorization](../../cloud/feedback/emergency-protective-expenses-release.sql).

Landlord shall reimburse Tenant for reasonable and necessary expenses actually paid by Tenant in taking immediate protective measures to prevent or mitigate imminent injury to persons or damage to property arising from a condition for which Landlord is responsible under this Lease, provided that obtaining Landlord’s prior authorization was not reasonably practicable under the circumstances.

Such protective measures shall be limited to those reasonably necessary to address the immediate threat and shall not include permanent repairs or replacements unless separately authorized by Landlord.

Tenant shall notify Landlord of the protective measures taken as soon as reasonably practicable. Reimbursement shall be subject to the same documentation, payment, credit and recovery provisions applicable to authorized emergency work.

Check immediate water extraction separately from permanent pipe replacement on a mixed invoice. Verify the cross-reference to authorized emergency reimbursement for documentation, the 30-day payment period, credits and independent recovery. Keep emergency notification and notice of measures taken distinct.

### Excluded shared feeds

**Legacy language.** The approved boundary and both landlord and multi-tenant tenant systems branches exclude feeder or bus pipes or lines provided by the landlord to serve more than one tenant, including lines inside the premises. The exclusion identifies no responsible party. It does not cover every shared duct or conduit. Use the approved exclusion below for new allocations.

**Conflict review · 24 December 2026.** Compared the approved shared provisions with the [base profile](../../leaseforms/profiles/maintenance/maintenance-profile.json), [action selection](../../leaseforms/assembly/maintenance_actions.py) and legacy wording below. Text and approval status matched the authenticated SQL snapshot across 20 base, six feature, five action and one bespoke support records. This comparison does not establish publication of the new shared provisions.

| Provision | Finding | Proposed treatment for new leases |
|---|---|---|
| Tenant introduction and residual duty (P0154) | The residual already excepts items expressly assigned to Landlord. With all three shared duties present, the catchall yields. An exclusion alone leaves a gap. The introduction puts assigned work at Tenant’s cost. | Require all three Landlord duties on confirmed shared portions. Preserve independent allocations for other portions. |
| All-tenant summary (P0133) | The summary declares no Landlord items and gives Tenant all work. The four legacy tenant elections do not check shared systems. | Suppress the summary whenever Landlord retains any of these duties. |
| Systems branches, shared-feed boundary and equipment priority | The multi-tenant exclusion misses shared ducts, systems serving only Common Areas and lines serving two premises occupied by one tenant. The single-tenant branch lacks the exclusion. Specific equipment allocations can override the residual and require Tenant to perform and pay. | Apply the service test per component before assigning general, interior or equipment duties. Keep shared portions outside conflicting allocations for either party. Do not rely on the multi-tenant flag. Preserve separate recovery terms. |
| Neglect and cost recovery (P0166) | Its override can shift performance to Tenant and permit full repair cost as Additional Rent after a statement. The approved shared damage provision keeps work with Landlord and requires documented, attributable net costs. The priority companion addresses ordinary recovery limits only. | Exclude shared work from the conflicting performance and self-help charges. Use only the approved shared damage process for fault-based reimbursement. Preserve unrelated workmanship duties. |
| Notice and specific duties | Written notice conditions Landlord’s duties. Smoke detector checks, batteries and bulbs may overlap shared equipment. The HVAC boundary resolves filters and service agreements only. | Use the approved notice provision and distinguish reporting from servicing shared equipment before final selection. |

**[Building Systems Exclusion](../../cloud/feedback/building-systems-exclusion-release.sql) · approved as written on 24 December 2026**

The foregoing allocation excludes Shared Building Systems. A branch or component otherwise covered by this allocation is not excluded solely because it is connected to a Shared Building System.

Replace the narrow exception in both versions of `systems-landlord` and `systems-tenant-multi`, and in `shared-feed-boundary@1`. Preserve the positive scope of each allocation. Apply the same exclusion to both single-tenant variants where shared systems exist. Check for multiple individual premises within one lease before treating any branch as dedicated. Preserve historical pins. All seven source IDs were verified against the authenticated clause service. Place the approved paragraph immediately after the allocation it qualifies, without repeating the legacy exception. Template integration is pending.

### Shared Building Systems Responsibility Boundary

**Approved as written · 24 December 2026.** [Version 1 SQL release](../../cloud/feedback/shared-building-systems-responsibility-boundary-release.sql). The boundary preserves express reimbursement obligations and creates none. Suppress the all-tenant summary when Landlord retains duties. Interview and template integration remain pending.

Notwithstanding any contrary provision of this Lease, Tenant shall have no obligation to perform or arrange for the Maintenance, Repair or Replacement of Shared Building Systems. Landlord’s responsibility for such work shall remain unaffected by the location of any Shared Building System or by any general or specific allocation of maintenance, repair or replacement responsibilities to Tenant.

Nothing in this provision shall relieve Tenant of any obligation expressly imposed under this Lease to reimburse Landlord for expenses relating to Shared Building Systems.

Test a common corridor supply duct inside one suite, a main serving two individual premises leased by the same tenant, and a dedicated branch off that main. Only the first two qualify as shared. Clarify unknown service areas. For tenant damage to the main, keep Landlord in charge and test credits, supporting documentation, the 30-day deadline and duplicate charges.

### Repair expense recovery

**Owner decision · 24 December 2026.** Offer all three alternatives for noncapitalized Repair costs where eligible, with no default. Do not inherit the Maintenance selection. Exact clause wording remains subject to approval.

| Alternative | Recovery treatment |
|---|---|
| Included in Base Rent | No separate charge for the covered Repair. |
| CAM | Recover the agreed share only for expressly covered common-area Repairs, subject to exclusions. |
| Operating Expenses | Recover the applicable share of expressly listed building Repairs outside CAM. |

The approved definition of Maintenance excludes Repair. The two CAM formulas above refer to operating and maintaining shared items. Confirm express Repair coverage before reuse. The SQL record `leaseforms.common-areas@2` lists some repairs and its tenant-paid CAM exclusions include costs that would be capitalized under GAAP. A failed compressor can remain a Repair while its cost is excluded from CAM. Review any exception or tenant-caused damage provision separately and prevent duplicate recovery.

### Capitalized Repair expenses

**Owner decision.** Review capitalized Repair expenses separately. Preserve the existing CAM exclusion wherever applicable. An ordinary Repair election alone does not authorize recovery of a capitalized amount.

**Owner decision · 24 December 2026.** Offer both alternatives with no default. Exact wording remains pending.

| Alternative | Treatment |
|---|---|
| A. No recovery | Landlord absorbs the capitalized Repair cost without separate reimbursement. |
| B. Amortized recovery | An express exception permits recovery of Tenant’s allocable share of net cost over GAAP useful life, without interest. Deduct insurance and warranty proceeds, rebates and other credits or reimbursements. No acceleration at termination or duplicate recovery. |

Test a capitalized compressor repair, a mixed invoice and an attempted duplicate charge. Keep the Repair classification in each case.

### Replacement expense recovery

**Owner decision · 24 December 2026.** Offer no separate recovery or amortized recovery of Tenant’s allocable share through one eligible CAM or Operating Expenses pool. No default applies. Keep the election independent of Repair. Deduct insurance, warranties, rebates and other credits. Use GAAP useful life without interest, acceleration at lease end or duplicate recovery. Check pool coverage, allocation across the premises served and any required exception to a capital exclusion.

**All ordinary shared-system costs.** Exclude full direct reimbursement by one tenant for Maintenance, ordinary and capitalized Repair, and Replacement. Preserve the approved direct reimbursement option for other eligible equipment.

The approved pool formula (`leaseforms.maintenance.expense-pool-capital-recovery@4`) uses net cost, interest-free monthly installments over GAAP useful life and a lease pool share. The direct formula (@5) does not apportion installments among tenants. Pool @4 also contains a full direct reimbursement exception for tenant neglect. Review that exception separately before adopting wording for shared systems.

### Tenant-caused damage

**Owner decision · 24 December 2026.** Offer fault-based responsibility only. Causation alone does not trigger direct reimbursement.

**Approved revision 2 · `leaseforms.maintenance.shared-building-systems-tenant-damage@2`**

Landlord shall remain responsible for arranging and paying for all Maintenance, Repair and Replacement of Shared Building Systems. Tenant shall reimburse Landlord in accordance with the Reimbursement of Tenant-Caused Damage provision only to the extent the damage was caused by Tenant’s breach of this Lease or by the negligence or willful misconduct of Tenant or Tenant’s agents, employees, invitees, licensees or visitors.

Landlord shall identify the conduct giving rise to Tenant’s responsibility in its itemized statement and adjust charges to all affected tenants to prevent duplicate recovery.

Approved as written on 24 December 2026. The [revision record](../../cloud/feedback/shared-building-systems-tenant-damage-v2.json) references the original wording hash. Use Initial Payment and [Reimbursement of Tenant-Caused Damage](#reimbursement-of-tenant-caused-damage) for reasonable and necessary costs actually paid, documentation, credits and the 30-day deadline. Preserve the specific conduct statement and adjustments for all affected tenants.

**Historical version · `leaseforms.maintenance.shared-building-systems-tenant-damage@1`**

Landlord shall remain responsible for arranging and paying for all Maintenance, Repair and Replacement of Shared Building Systems. Tenant shall reimburse Landlord for the documented net costs of that work only to the extent the damage was caused by Tenant’s breach of this Lease or by the negligence or willful misconduct of Tenant or Tenant’s agents, employees, invitees, licensees or visitors.

Landlord shall deduct insurance proceeds, warranty payments, rebates and other reimbursements for the same costs, credit amounts Tenant has already paid and adjust charges to all affected tenants to prevent duplicate recovery.

Tenant shall pay the amount due within thirty (30) days after receiving copies of the applicable invoices, evidence of Landlord’s payment and an itemized statement identifying the conduct giving rise to Tenant’s responsibility and showing the calculation of the amount due.

**Approval evidence.** On 24 December 2026 the owner approved the two original paragraphs with the exact documentation and 30-day deadline paragraph above. The [SQL release](../../cloud/feedback/shared-building-systems-tenant-damage-release.sql) records `owner-2026-12-24-shared-building-systems-tenant-damage`.

**Open implementation checks.** Reconcile the intervention terms in `neglect-and-cost-recovery@1` with Landlord’s exclusive shared-system duties. Test damage without fault, partial causation, preexisting deterioration, insurance proceeds and duplicate charges. Verify the exception against a no-recovery election and a capped or amortized expense. Test staggered delivery of documentation. The 30-day period starts when Tenant has received all required documents.

### Priority of tenant-caused damage

**Owner decision · 24 December 2026.** The fault-based reimbursement obligation takes precedence over all ordinary expense recovery limitations for Shared Building Systems. This applies to Maintenance, Repair (including capitalized Repair) and Replacement. The priority wording remains unchanged. Match each priority revision to the corresponding damage revision.

**Approved companion provision · `leaseforms.maintenance.shared-building-systems-tenant-damage-priority@2`** (same wording as @1, updated reference to damage @2)

On 24 December 2026 the owner approved the following exact wording. The [SQL release](../../cloud/feedback/shared-building-systems-tenant-damage-priority-release.sql) records `owner-2026-12-24-shared-building-systems-tenant-damage-priority` and requires the approved tenant damage provision.

No limitation on ordinary expense recovery under this Lease limits Tenant’s reimbursement obligation under the Tenant-Caused Damage to Shared Building Systems provision. This exception applies even if the expense is included in Base Rent, excluded from recovery or subject to a cap, proportionate share or amortization requirement. All other costs remain subject to the ordinary expense recovery provisions of this Lease.

**Review case.** If the documented net cost is $10,000 and $3,000 is attributable to tenant fault, only $3,000 falls within the exception, before crediting prior payments. Apply the ordinary recovery election to the remaining $7,000. A no-recovery election bars a separate charge for that remainder.

### HVAC filter duty

**Approved revision · `leaseforms.maintenance.hvac-filters@2`**

Tenant shall inspect, clean or replace HVAC filters in accordance with the applicable manufacturer’s recommendations and more frequently as reasonably necessary in light of actual operating and environmental conditions. In the absence of applicable manufacturer’s recommendations, Tenant shall follow generally accepted commercial HVAC maintenance practices for comparable equipment under similar operating conditions.

The owner approved this exact replacement paragraph on 24 December 2026 and reserved fixed intervals for separate negotiation. The [release record](../../cloud/feedback/hvac-filter-release.json) pins both hashes. Version 1 remains available for existing pins. Its three-month interval and separate fee and damage sentences are absent from version 2. No fixed interval is standard or preselected. The twice-yearly service agreement remains unchanged.

### Shared and dedicated HVAC duties

**Approved as written · 24 December 2026.** [HVAC Responsibility Boundary, version 1](../../cloud/feedback/hvac-responsibility-boundary-release.sql)

Tenant’s obligations concerning HVAC filters and HVAC Service Agreements shall apply only to HVAC systems, equipment and components serving exclusively the Leased Premises. Landlord shall remain responsible for the Maintenance of all HVAC systems, equipment and components constituting Shared Building Systems, regardless of their physical location.

Apply this boundary to the filter and service agreement provisions without creating either obligation. Assess each component separately. A shared air handler inside the Leased Premises remains with Landlord. A downstream filter serving only the Leased Premises can fall within Tenant’s filter duty. Clarify uncertain service areas. Preserve the separate expense recovery and fault-based reimbursement provisions.

## Maintenance and manufacturer recommendations

**Exact wording approval · 23 December 2026.** The owner stated “I approve both drafts as written.” The [SQL release](../../cloud/feedback/maintenance-release.sql) records `owner-2026-12-23-maintenance-and-manufacturer-recommendations` for the two texts below.

**Maintenance · approved draft 2 · `leaseforms.term.maintenance@1`**

Maintenance means routine, periodic or preventive work performed to preserve an item in good working order and condition, including inspection, cleaning, lubrication, adjustment, servicing and the replacement of consumable items ordinarily replaced in the course of such work. Maintenance does not include Repair or Replacement.

**Compliance with Manufacturer’s Recommendations · approved draft 1 · `leaseforms.maintenance.manufacturer-recommendations@1`**

This provision applies to {coveredItems}. For each covered item, the party responsible for Maintenance shall perform or cause to be performed all Maintenance recommended by the manufacturer in accordance with the manufacturer’s recommended methods and service intervals.

**Owner direction and review scope.** Offer this obligation separately from the definition. No selection is preassigned. The provision uses the existing Maintenance allocation for each covered item. It creates no new allocation of Repair or Replacement.

| Library | Review before publication |
|---|---|
| Clause | Compare with HVAC Service Agreement @1, which already requires the service contract to include services reasonably suggested by the manufacturer. This draft addresses performance whether or not a service contract applies. |
| Defined Terms | Check routine consumable changes against Repair. A recommendation to replace a failed compressor does not make that work Maintenance. |
| Transaction Element | Identify covered items and resolve the maintenance party for each. Flag missing scope or responsibility. |
| Rule | Check manufacturer schedules against service and filter obligations. Flag incompatible instructions or unavailable recommendations for review. |
| Template | Keep the provision independently selectable. Do not require an HVAC service agreement as a prerequisite. |

## New Components for Repair

**Exact wording approval · 23 December 2026.** The owner stated “I approve both drafts as written.” The [SQL release](../../cloud/feedback/repair-release.sql) records `owner-2026-12-23-repair-and-new-components` for the following two texts. The optional provision applies only to the specified items when elected.

**Repair · approved draft 3 · `leaseforms.term.repair@1`**

Repair means work necessary to restore a damaged, deteriorated or malfunctioning item to good working order and condition without replacing the entire item. Repair includes repairing or replacing individual components. Each replacement component must be at least comparable in quality, capacity and functionality to the component it replaces, measured against that component’s original specifications when new. A refurbished or reconditioned component qualifies if it meets these requirements. Neither the cost of the work nor its cost relative to Replacement determines whether the work constitutes Repair or Replacement.

**New Components for Repair · approved draft 1 · `leaseforms.maintenance.new-components-for-repair@1`**

Each component replaced in connection with the Repair of {coveredItems} must be new and satisfy all requirements in the definition of Repair. Refurbished or reconditioned components do not qualify.

## New items for Replacement

**Exact wording approval · 23 December 2026.** The owner stated “I approve both drafts as written.” The [SQL release](../../cloud/feedback/replacement-release.sql) records `owner-2026-12-23-replacement-and-new-items` for Replacement draft 4 (`leaseforms.term.replacement@1`) and New Items for Replacement draft 1 (`leaseforms.maintenance.new-items-for-replacement@1`). The approval covers only these two texts.

**Replacement · approved draft 4**

Replacement means substituting another item for the entire item identified in the applicable allocation of responsibility. The substitute must be at least comparable in quality, capacity and functionality to the item being replaced, measured against that item’s original specifications when new. A refurbished or reconditioned item qualifies if it meets these requirements, unless an applicable provision of this Lease requires a new item.

**Owner decision.** A refurbished or reconditioned item meeting the Replacement minimums qualifies unless a separate provision requires a new item. No election is preselected.

**New Items for Replacement · approved draft 1**

Each Replacement of {coveredItems} must use a new item that meets all requirements in the definition of Replacement. Refurbished or reconditioned items do not qualify for these Replacements.

Bind the election to identified items. Check that the applicable definition is present. Flag missing scope for review. A requirement for HVAC units leaves other items unaffected. Replacing a component as part of a Repair does not itself trigger this provision.

| Review case | Expected result |
|---|---|
| Qualifying refurbished or reconditioned unit without a new-item requirement | Eligible |
| Same unit with a new-item requirement covering it | Ineligible |
| New unit below the original capacity requirement | Ineligible even when new |

## Trace one HVAC decision at a time

**Owner decision on classification.** When the allocated item is the HVAC unit, replacing a failed compressor to restore the unit is a repair regardless of price. Replacing the entire unit is a replacement. Check all three approved definitions together.

| Review case | Expected result |
|---|---|
| Restore the unit by changing the compressor at less than, equal to or more than the price of a new unit | Repair in all three cases |
| Substitute an entire unit under warranty at no charge | Replacement |
| Substitute a whole unit of comparable quality and functionality but materially lower capacity | Replacement that fails the minimum capacity requirement in the proposed definition |
| Substitute a unit that matches only the worn unit’s reduced output | Compare against the original specifications when new. Matching degraded performance alone is insufficient. |
| Repair exceeds a negotiated repair cost limit | Retain the repair classification and evaluate the limit separately |
| Restore an HVAC unit with a reconditioned compressor meeting all three minimums, even where whole-unit Replacement must use a new unit | Eligible component for Repair |
| Refurbished compressor matches worn output but falls below the original capacity requirement | Repair remains the classification. The component fails the minimum. |
| Compressor has a separate allocation | Resolve which allocation governs before classifying the work |

Routine filter changes qualify as Maintenance. No repair cost limit or allocation of excess costs has been selected.

Example for review only. Confirm equipment presence first. All paths below use `maintenance.features.hvac.` unless written in full.

| Decision | Example | Effect and check |
|---|---|---|
| maintain | Tenant | Routine work and cost. Check filter language separately. |
| repair | Landlord | Separate repair duty and cost. Do not inherit maintenance. |
| replace | Landlord performs and funds | Render replacement using the allocation object. Confirm who pays the contractor. |
| replace.recovery.method | direct-amortized | Choose direct, expense-pool or no recovery independently of the performer, subject to funding checks. |
| maintenance.hvacServiceAgreement | Yes | Include service terms and proof deadline. Turning service off must not remove applicable filter duties. |
| Neglect | Conditional wording | The linker checks drafting consistency. It cannot establish actual neglect or receipt. |

Direct @3 → @4 → @5 and pool @2 → @3 → @4 are explicit SQL parent chains. The first update in each adds neglect treatment and duplicate recovery controls. The second adds a 30-day payment period triggered by receipt of the invoice copy, evidence of landlord payment and itemized statement. Keep this separate from the general intervention deadline and service proof due after possession. Do not apply these changes retroactively.

## Profile selection versus publication

[Capital profile](../../leaseforms/profiles/maintenance/maintenance-capital-recovery-profile.json) entries are starting records. [Version selection](../../leaseforms/assembly/versions.py) resolves publications and lease pins. Numbering alone establishes no parent relationship. The current replacement validator requires landlord invoice funding, no interest and GAAP useful life for either recovery method. Earlier formulas need separate compatibility work before new use.

| Profile | Allocation | Direct | Pool |
|---|---|---|---|
| 0.4.0 | @2 | @1 | @1 |
| 0.4.1 | @2 | @2 | @2 |
| 0.4.2 | @2 | @3 | @2 |
| 0.4.3 | @3 | @3 | @2 |

Allocation @1 uses one replacement party. @2 and @3 use a generated replacement sentence. Their template text matches, but @3 disables the tenant-pays-contractor neglect qualifier. Compare rendered outcomes as well as text digests. Custom replacement uses the maintenance-and-repair support record and requires separate review.

## Remaining family map

See the [R107 worked example](maintenance-worked-example.md) for branch evidence and [profile slots](../../leaseforms/profiles/maintenance/maintenance-profile.json) for selection conditions. Paths below follow `maintenance.` except where specified.

| Issue | Decision or trigger | Assembly dependency |
|---|---|---|
| Heading and party lead-ins | Eligible children | Keep performance and expense terms with the selected items. Check the all-tenant fallback. |
| Interior | interior | Landlord or tenant. Distinguish general, feature and action profiles to avoid duplicated equipment. |
| Structure, roof and exterior | structure-roof-exterior | Party election includes foundation and base floor. |
| Systems | building-systems and `premises.multiTenant` | Landlord or tenant. Tenant single and multi are conditional scope branches. Preserve shared-feed boundaries. |
| Landscape | landscape | Either party handles ordinary maintenance. Keep tenant watering visible. |
| Equipment | features.{id}.{maintain,repair,replace} | [Action paths](../../leaseforms/assembly/maintenance_actions.py) apply to present features. Preserve priority over general terms. |
| Residual, smoke, filters and bulbs | Fixed or feature-dependent | Check [feature eligibility](../../leaseforms/assembly/maintenance_features.py) before treating an omission as an error. |
| Neglect and intervention | Nonperformance and cost terms | Reconcile with [capital recovery](../../leaseforms/assembly/maintenance_recovery.py) and prevent double billing. |
| Notice and liability | Landlord work | Retain notice, scope and liability qualifiers with the duties. |

## Released HVAC checks

[Linker](../../leaseforms/assembly/hvac_linker.py) inputs and [tests](../../tests/test_hvac_linker.py). Rule IDs omit `leaseforms.rule.hvac.`.

| Rule | Published check |
|---|---|
| `allocation@1` | Provide one HVAC allocation and the equipment priority provision. |
| `bespoke@1` | Review custom replacement terms for overlapping duties and duplicate recovery. |
| `deadline@1` | The selected revision requires the 30-day period after receipt of all three documents. |
| `direct@1` | Use only the direct amortization provision for landlord-funded reimbursement. |
| `filters@1` | Include the tenant filter provision for tenant maintenance. |
| `neglect@1` | Restore the referenced Tenant neglect provision. |
| `no-recovery@1` | Remove ordinary reimbursement when no recovery is elected. |
| `pool@1` | Link the elected expense pool to exactly one recovery provision. |
| `pool-exception@1` | Confirm an HVAC-specific exception in the selected expense pool. |
| `pool-terms@1` | Verify the matching Operating Expenses provision before relying on this allocation. |
| `scope@1` | Resolve HVAC scope before including equipment duties. |
| `service@1` | The elected HVAC service agreement requires confirmed equipment and tenant maintenance. |
| `service-omitted@1` | Remove the unelected service agreement. |

## Approved wording by SQL record

Expand a record to inspect the template. IDs omit `leaseforms.maintenance.`. Source references and required slots appear where supplied. Profile logic can add further conditions. Placeholders require rendering.

### maintenance-action-clauses.json

<details>
<summary>interior-landlord@action-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0116 · requires landlord-intro

<pre>The interior of the Leased Premises, including lights, windows, window glass, plate glass, doors, store fronts, floor surface and coverings, carpeting, interior walls, wall coverings, partitions and finish work, ceilings, bathrooms, kitchens, and fixtures in the Leased Premises or used in connection therewith, subject to the specific allocations below.</pre>

</details>

<details>
<summary>interior-tenant@action-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0139 · requires tenant-intro

<pre>The interior of the Leased Premises, including lights, windows, window glass, plate glass, doors, store fronts, floor surface and coverings, carpeting, interior walls, wall coverings, partitions and finish work, ceilings, bathrooms, kitchens, and fixtures in the Leased Premises or used in connection therewith, subject to the specific allocations below.</pre>

</details>

<details>
<summary>feature-priority@1</summary>

owner-2026-12-18-all-26

<pre>Specific equipment responsibilities. For the equipment listed below, the following allocations control over the general and residual maintenance, repair, and replacement duties in this section. The specific duties concerning smoke detectors, HVAC filters, and any HVAC service agreement, and the provisions concerning Tenant’s neglect or omission, continue to apply where applicable.</pre>

</details>

<details>
<summary>feature-allocation@1</summary>

owner-2026-12-18-all-26 · requires feature-priority

<pre>{feature}. {maintain} shall perform and pay for routine maintenance. {repair} shall perform and pay for repairs. {replace} shall perform and pay for replacement when necessary.</pre>

</details>

<details>
<summary>shared-feed-boundary@1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0147 · requires feature-priority

<pre>Shared feeds. The specific building systems allocations cover portions of pipes, lines, ducts, wires, cables, or conduits within the Leased Premises installed by or serving Tenant, but do not include feeder or bus pipes or lines provided by Landlord to serve more than one tenant, whether along the periphery or contained within the Leased Premises.</pre>

</details>

### maintenance-bespoke-support-clauses.json

<details>
<summary>feature-maintenance-and-repair@1</summary>

owner-2026-12-18-all-26 · requires feature-priority

<pre>{feature}. {maintain} shall perform and pay for routine maintenance. {repair} shall perform and pay for repairs.</pre>

</details>

### maintenance-capital-recovery-clauses.json

<details>
<summary>feature-allocation@2</summary>

owner-2026-12-18-all-26 · requires feature-priority

<pre>{feature}. {maintain} shall perform and pay for routine maintenance. {repair} shall perform and pay for repairs. {replacement}</pre>

</details>

<details>
<summary>direct-capital-recovery@1</summary>

owner-2026-12-18-all-26

<pre>{feature} replacement reimbursement. Tenant shall reimburse Landlord for the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement. Tenant shall pay that net amount, without interest, in equal installments over the full calendar months remaining in the initial term after the replacement is placed in service. The first installment is due with Base Rent for the first such month. If no full calendar month remains, no reimbursement is due under this provision. Future installments cease on earlier termination without acceleration and do not carry into an extension. The cost is recoverable only through these installments and is excluded from CAM and Operating Expenses.</pre>

</details>

<details>
<summary>expense-pool-capital-recovery@1</summary>

owner-2026-12-18-all-26

<pre>{feature} replacement recovery. Landlord may include in {pool} the equal monthly installments of the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement. The net cost is amortized without interest over {months} months beginning with the first full calendar month after the replacement is placed in service. Tenant shall pay only the share allocable to Tenant under the {pool} provision for installments attributable to the lease term. Unrecovered amounts do not accelerate at expiration or earlier termination. Landlord shall recover the cost only through this pool, with no direct reimbursement or duplicate charge through another expense pool.{exception}</pre>

</details>

<details>
<summary>direct-capital-recovery@2</summary>

owner-2026-12-18-all-26

<pre>{feature} replacement reimbursement. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Tenant shall pay only installments attributable to full calendar months within the initial term, due with Base Rent for each such month. Expiration or earlier termination does not shorten the amortization period or accelerate the unpaid balance. No installments carry into an extension. The cost is recoverable only through these installments and is excluded from CAM and Operating Expenses.</pre>

</details>

<details>
<summary>expense-pool-capital-recovery@2</summary>

owner-2026-12-18-all-26

<pre>{feature} replacement recovery. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Landlord may include in {pool} only the installments attributable to full calendar months within the lease term. Tenant shall pay only its allocable share of those installments under the {pool} provision. Expiration or earlier termination does not shorten the amortization period or accelerate the unpaid balance. Landlord shall recover the cost only through this pool, with no direct reimbursement or duplicate charge through another expense pool.{exception}</pre>

</details>

<details>
<summary>direct-capital-recovery@3</summary>

owner-2026-12-18-all-26

<pre>{feature} replacement reimbursement. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Tenant shall pay only the scheduled installments attributable to full calendar months within the Term, including any renewal or extension of this Lease that takes effect. Each installment is due with Base Rent for the applicable month. The amortization schedule continues without adjustment during any such renewal or extension. Upon expiration or earlier termination of this Lease, no further installments shall accrue, and the remaining unamortized balance shall not become due. The cost is recoverable only through these installments and is excluded from CAM and Operating Expenses.</pre>

</details>

<details>
<summary>feature-allocation@3</summary>

owner-2026-12-18-all-26 · requires feature-priority

<pre>{feature}. {maintain} shall perform and pay for routine maintenance. {repair} shall perform and pay for repairs. {replacement}</pre>

</details>

<details>
<summary>direct-capital-recovery@4</summary>

owner-hvac-neglect-recovery-exact-wording · parent leaseforms.maintenance.direct-capital-recovery@3

<pre>{feature} replacement reimbursement. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Tenant shall pay only the scheduled installments attributable to full calendar months within the Term, including any renewal or extension of this Lease that takes effect. Each installment is due with Base Rent for the applicable month. The amortization schedule continues without adjustment during any such renewal or extension. Upon expiration or earlier termination of this Lease, no further installments shall accrue, and the remaining unamortized balance shall not become due. The cost is recoverable only through these installments and is excluded from CAM and Operating Expenses.

Despite the installment and recovery limits above, if replacement is necessitated by the neglect or omission of Tenant or of any person for whom Tenant is responsible under the Tenant neglect provisions of this section, Tenant shall reimburse Landlord directly for the full invoiced replacement cost actually paid by Landlord, net of the proceeds, credits and reimbursements described above. Landlord shall credit against that amount all installments Tenant has already paid for the same replacement and shall cease billing installments for that replacement.</pre>

</details>

<details>
<summary>expense-pool-capital-recovery@3</summary>

owner-hvac-neglect-recovery-exact-wording · parent leaseforms.maintenance.expense-pool-capital-recovery@2

<pre>{feature} replacement recovery. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Landlord may include in {pool} only the installments attributable to full calendar months within the lease term. Tenant shall pay only its allocable share of those installments under the {pool} provision. Expiration or earlier termination does not shorten the amortization period or accelerate the unpaid balance. Landlord shall recover the cost only through this pool, with no direct reimbursement or duplicate charge through another expense pool.{exception}

Despite the installment and recovery limits above, if replacement is necessitated by the neglect or omission of Tenant or of any person for whom Tenant is responsible under the Tenant neglect provisions of this section, Tenant shall reimburse Landlord directly for the full invoiced replacement cost actually paid by Landlord, net of the proceeds, credits and reimbursements described above. Landlord shall credit against that amount all installments Tenant has already paid for the same replacement and shall cease billing installments for that replacement. Landlord shall remove the cost from {pool} and adjust previously billed charges to prevent duplicate recovery.</pre>

</details>

<details>
<summary>direct-capital-recovery@5</summary>

owner-hvac-recovery-deadline-exact-wording · parent leaseforms.maintenance.direct-capital-recovery@4

<pre>{feature} replacement reimbursement. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Tenant shall pay only the scheduled installments attributable to full calendar months within the Term, including any renewal or extension of this Lease that takes effect. Each installment is due with Base Rent for the applicable month. The amortization schedule continues without adjustment during any such renewal or extension. Upon expiration or earlier termination of this Lease, no further installments shall accrue, and the remaining unamortized balance shall not become due. The cost is recoverable only through these installments and is excluded from CAM and Operating Expenses.

Despite the installment and recovery limits above, if replacement is necessitated by the neglect or omission of Tenant or of any person for whom Tenant is responsible under the Tenant neglect provisions of this section, Tenant shall reimburse Landlord directly for the full invoiced replacement cost actually paid by Landlord, net of the proceeds, credits and reimbursements described above. Landlord shall credit against that amount all installments Tenant has already paid for the same replacement and shall cease billing installments for that replacement. Tenant shall pay the remaining balance within thirty (30) days after receiving a copy of the replacement invoice, evidence of Landlord’s payment, and Landlord’s itemized statement. The statement shall identify the neglect or omission that necessitated the replacement and show the calculation of the balance due, including all applicable proceeds, credits and reimbursements and all installments Tenant has already paid for the same replacement.</pre>

</details>

<details>
<summary>expense-pool-capital-recovery@4</summary>

owner-hvac-recovery-deadline-exact-wording · parent leaseforms.maintenance.expense-pool-capital-recovery@3

<pre>{feature} replacement recovery. Landlord shall amortize the invoiced replacement cost actually paid by Landlord, less warranty proceeds, insurance proceeds, rebates, and other credits or reimbursements attributable to the replacement, in equal monthly installments without interest over the replacement item’s estimated useful life determined in accordance with United States generally accepted accounting principles (GAAP). Amortization begins with the first full calendar month after the item is placed in service. Landlord may include in {pool} only the installments attributable to full calendar months within the lease term. Tenant shall pay only its allocable share of those installments under the {pool} provision. Expiration or earlier termination does not shorten the amortization period or accelerate the unpaid balance. Landlord shall recover the cost only through this pool, with no direct reimbursement or duplicate charge through another expense pool.{exception}

Despite the installment and recovery limits above, if replacement is necessitated by the neglect or omission of Tenant or of any person for whom Tenant is responsible under the Tenant neglect provisions of this section, Tenant shall reimburse Landlord directly for the full invoiced replacement cost actually paid by Landlord, net of the proceeds, credits and reimbursements described above. Landlord shall credit against that amount all installments Tenant has already paid for the same replacement and shall cease billing installments for that replacement. Landlord shall remove the cost from {pool} and adjust previously billed charges to prevent duplicate recovery. Tenant shall pay the remaining balance within thirty (30) days after receiving a copy of the replacement invoice, evidence of Landlord’s payment, and Landlord’s itemized statement. The statement shall identify the neglect or omission that necessitated the replacement and show the calculation of the balance due, including all applicable proceeds, credits and reimbursements and all installments Tenant has already paid for the same replacement.</pre>

</details>

### maintenance-feature-clauses.json

<details>
<summary>interior-landlord-general@feature-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0116 · requires landlord-intro

<pre>The interior of the Leased Premises, including lights, windows, window glass, plate glass, doors, store fronts, floor surface and coverings, carpeting, interior walls, wall coverings, partitions and finish work, ceilings, bathrooms, kitchens, and fixtures in the Leased Premises or used in connection therewith.{includedFeatures}</pre>

</details>

<details>
<summary>interior-tenant-general@feature-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0139 · requires tenant-intro

<pre>The interior of the Leased Premises, including lights, windows, window glass, plate glass, doors, store fronts, floor surface and coverings, carpeting, interior walls, wall coverings, partitions and finish work, ceilings, bathrooms, kitchens, and fixtures in the Leased Premises or used in connection therewith.{includedFeatures}</pre>

</details>

<details>
<summary>systems-landlord@feature-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0124 · requires landlord-intro

<pre>The following systems that are in the Leased Premises or used in connection therewith: {features}. This allocation applies to the identified systems (including the portions of pipes, lines, ducts, wires, cables, or conduits within the Leased Premises installed by or serving Tenant, but does not include feeder or bus pipes or lines provided by Landlord to serve more than one tenant, whether along the periphery or contained within the Leased Premises).</pre>

</details>

<details>
<summary>systems-tenant-single@feature-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0147 · requires tenant-intro

<pre>The following systems that are in the Leased Premises or used in connection therewith: {features}.</pre>

</details>

<details>
<summary>systems-tenant-multi@feature-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0147 · requires tenant-intro

<pre>The following systems that are in the Leased Premises or used in connection therewith: {features}. This allocation applies to the identified systems (including the portions of pipes, lines, ducts, wires, cables, or conduits within the Leased Premises installed by or serving Tenant, but does not include feeder or bus pipes or lines provided by Landlord to serve more than one tenant, whether along the periphery or contained within the Leased Premises).</pre>

</details>

<details>
<summary>smoke-detectors@feature-1</summary>

owner-2026-12-18-all-26 · word/document.xml#P0156 · requires tenant-residual

<pre>Smoke detectors. Tenant agrees to be solely responsible to check smoke detectors every thirty (30) days and notify Landlord immediately if smoke detectors are not functioning properly. Tenant shall replace batteries in smoke detectors as needed to insure they operate properly.</pre>

</details>

### maintenance-library.json

<details>
<summary>heading@1</summary>

owner-r107-baseline · word/document.xml#P0111

<pre>MAINTENANCE AND REPAIRS. </pre>

</details>

<details>
<summary>landlord-intro@1</summary>

owner-r107-baseline · word/document.xml#P0113

<pre>Landlord’s Duty to Maintain, Repair and Replace. Landlord shall, at Landlord’s own cost, maintain and make all necessary repairs and replacements to the following:</pre>

</details>

<details>
<summary>interior-landlord-general@1</summary>

owner-r107-baseline · word/document.xml#P0116 · requires landlord-intro

<pre>The interior of the Leased Premises, including lights, windows, window glass, plate glass, doors, store fronts, lifts, floor surface and coverings, carpeting, interior walls, wall coverings, partitions and finish work, ceilings, dock bumpers, levelers, truck and rail doors, bathrooms, kitchens, and fixtures in the Leased Premises or used in connection therewith.</pre>

</details>

<details>
<summary>structure-landlord@1</summary>

owner-r107-baseline · word/document.xml#P0120 · requires landlord-intro

<pre>The foundation, base floor, exterior walls, and roof of the Leased Premises.</pre>

</details>

<details>
<summary>systems-landlord@1</summary>

owner-r107-baseline · word/document.xml#P0124 · requires landlord-intro

<pre>The interior plumbing and pipes, electrical and gas systems (the foregoing expressly includes the portion of any pipes, lines, ducts, wires, cables or conduits contained within the Leases Premises installed by or serving Tenant, but does not include feeder or bus pipes or lines provided by Landlord to serve more than one tenant, whether along the periphery or contained within the Leased Premises), heating, ventilation, and air conditioning systems (“HVAC”), down spouts, fire sprinkler heads (if any), foam sprinkler system (if any), and in-rack sprinklers (if any) in the Leased Premises or used in connection therewith.</pre>

</details>

<details>
<summary>landscape-landlord@1</summary>

owner-r107-baseline · word/document.xml#P0128 · requires landlord-intro

<pre>All landscaping, including but not limited to the yard being mowed and the shrubbery trimmed. Provided, however, the Tenant shall be responsible for keeping the lawn and landscaping adequately watered. </pre>

</details>

<details>
<summary>tenant-intro@1</summary>

owner-r107-baseline · word/document.xml#P0136

<pre>Tenant’s Duty to Maintain, Repair and Replace. Tenant shall, at Tenant’s own cost, maintain and make all necessary repairs and replacements (with material of the same or better quality as that to be repaired or replaced) to the following:</pre>

</details>

<details>
<summary>tenant-residual@1</summary>

owner-r107-baseline · word/document.xml#P0154 · requires tenant-intro

<pre>All other items in the Leased Premises or used in connection therewith that Landlord is not expressly obligated to maintain, repair, or replace pursuant to the terms of this Lease, including but not limited to:</pre>

</details>

<details>
<summary>smoke-detectors@1</summary>

owner-r107-baseline · word/document.xml#P0156 · requires tenant-residual

<pre>Smoke detectors. Tenant acknowledges that Leased Premises is equipped with smoke detector(s) in good working order and repair. Tenant agrees to be solely responsible to check smoke detectors every thirty (30) days and notify Landlord immediately if smoke detectors are not functioning properly. Tenant shall replace batteries in smoke detectors as needed to insure they operate properly.</pre>

</details>

<details>
<summary>hvac-filters@1 · historical after publication of @2</summary>

owner-r107-baseline · word/document.xml#P0158 · requires tenant-residual

<pre>HVAC filters.  Tenant is responsible for changing HVAC filters regularly (at least every three months), and shall be responsible for any HVAC servicing fees if excessively dirty HVAC filters are present at any time. Tenant shall also be responsible for damage to HVAC systems caused by dirty or missing HVAC filters. </pre>

</details>

<details>
<summary>bulbs@1</summary>

owner-r107-baseline · word/document.xml#P0160 · requires tenant-residual

<pre>Light bulbs. Tenant is responsible for supplying and changing light bulbs as needed. </pre>

</details>

<details>
<summary>hvac-service-agreement@1</summary>

owner-r107-baseline · word/document.xml#P0163

<pre>HVAC Service Agreement. Tenant shall, at its own cost, maintain during the term of this Lease a semi-annual scheduled preventative maintenance service contract with a contractor acceptable to Landlord for the servicing of all HVAC systems and equipment within or servicing the Leased Premises (the “HVAC Service Agreement”). The HVAC Service Agreement must include all services reasonably suggested by the equipment manufacturer. A copy of the HVAC Service Agreement must be provided to Landlord within thirty (30) days of the Possession Date. In the event the HVAC Service Agreement is not timely provided by Tenant, then Landlord has the right, but not the obligation, to enter such a service contract and cause the completion of any applicable work, and the cost therefor will be charged to Tenant as Additional Rent. </pre>

</details>

<details>
<summary>neglect-and-cost-recovery@1</summary>

owner-r107-baseline · word/document.xml#P0166

<pre>Tenant’s Obligations, Neglect and Omissions. All maintenance, repairs, and replacements performed by or at the direction of Tenant shall be done in a good and workmanlike manner and in accordance with the terms of this Lease and applicable laws. Notwithstanding anything to the contrary herein, Tenant shall be responsible for any maintenance, repair, or replacement (with material of the same or better quality as that to be repaired or replaced) necessitated by the Tenant&#x27;s neglect or omission and that of Tenant’s agents, employees, invitees, licensees, or visitors. If Tenant fails to perform its obligations of maintenance, repair, or replacement hereunder, Landlord is authorized to come onto the Leased Premises, make such repairs, said Tenant shall thereupon reimburse and compensate the Landlord within thirty (30) days after rendition of a statement by the Landlord, for the total cost of such repair. Such cost shall be considered Additional Rent.</pre>

</details>

<details>
<summary>work-notice-and-liability@1</summary>

owner-r107-baseline · word/document.xml#P0168

<pre>Notice of Needed Maintenance, Repairs and Services. All requests for maintenance, repairs, and replacements that are the responsibility of Landlord under the terms of this Lease must be made in writing and delivered to Landlord in accordance with the notice provisions in this Lease. Tenant shall promptly notify Landlord of any work required to be performed by Landlord and Landlord is not responsible for any such work until Tenant notifies Landlord for the need thereof in writing. After receipt of such notice, Landlord will perform the required maintenance, repair, or replacement with reasonable diligence. Landlord’s liability for any defects, repairs, replacement, or maintenance for which Landlord is specifically responsible under this Lease shall be limited to the cost of performing the work. </pre>

</details>

<details>
<summary>all-tenant-no-landlord-items@1</summary>

owner-r107-baseline · word/document.xml#P0133 · requires landlord-intro

<pre>None. All items in the Leased Premises or used in connection therewith shall be maintained, repaired, and replaced by Tenant pursuant to the terms of this Lease.</pre>

</details>

<details>
<summary>interior-tenant-general@1</summary>

owner-r107-baseline · word/document.xml#P0139 · requires tenant-intro

<pre>The interior of the Leased Premises, including lights, windows, window glass, plate glass, doors, store fronts, lifts, floor surface and coverings, carpeting, interior walls, wall coverings, partitions and finish work, ceilings, dock bumpers, levelers, truck and rail doors, bathrooms, kitchens, and fixtures in the Leased Premises or used in connection therewith.</pre>

</details>

<details>
<summary>structure-tenant@1</summary>

owner-r107-baseline · word/document.xml#P0143 · requires tenant-intro

<pre>The foundation, base floor, exterior walls, and roof of the Leased Premises.</pre>

</details>

<details>
<summary>systems-tenant-single@1</summary>

owner-r107-baseline · word/document.xml#P0147 · requires tenant-intro

<pre>The interior plumbing and pipes, electrical and gas systems, heating, ventilation, and air conditioning systems (“HVAC”), down spouts, fire sprinkler heads (if any), foam sprinkler system (if any), and in-rack sprinklers (if any) in the Leased Premises or used in connection therewith.</pre>

</details>

<details>
<summary>landscape-tenant@1</summary>

owner-r107-baseline · word/document.xml#P0151 · requires tenant-intro

<pre>All lawn and landscaping maintenance, including but not limited to keeping the lawn and landscaping adequately watered, the yard mowed, and the shrubbery trimmed.</pre>

</details>

<details>
<summary>systems-tenant-multi@1</summary>

owner-r107-baseline · word/document.xml#P0147 · requires tenant-intro

<pre>The interior plumbing and pipes, electrical and gas systems (the foregoing expressly includes the portion of any pipes, lines, ducts, wires, cables or conduits contained within the Leases Premises installed by or serving Tenant, but does not include feeder or bus pipes or lines provided by Landlord to serve more than one tenant, whether along the periphery or contained within the Leased Premises), heating, ventilation, and air conditioning systems (“HVAC”), down spouts, fire sprinkler heads (if any), foam sprinkler system (if any), and in-rack sprinklers (if any) in the Leased Premises or used in connection therewith.</pre>

</details>

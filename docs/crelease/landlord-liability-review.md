# Limitation of Landlord’s Liability

**Owner direction.** Coordinate general liability, exclusions, exceptions and preservation of express remedies under Insurance, Indemnity and Liability → Limitations of Liability. Keep each independently identifiable. The Required Work cap and both limitations of recourse are omitted from standard content.

## Existing provision

**Approved drafting direction.** Use one prospective general liability provision across property configurations. Preserve both conditional renders of R107 P0233 for existing pins. Do not let occupancy select a negligence standard, business-loss exclusion or other risk allocation. Use actual scope and defined terms. See the approved general limitation below.

**Approved standard.** Preserve ordinary negligence liability. No standard exemption or election. Apply the reciprocal [causation principle](../architecture.md#guiding-principle) across the Clause Library. Any negotiated exemption requires separate review.

## Breach and remedies

**Approved drafting principle.** Apply the [reciprocal breach and cure principle](../architecture.md#guiding-principle) throughout the Clause Library. Keep specific limits, exclusions and remedies effective. Termination thresholds and exclusive remedies remain open.

**Breach · approved as written on 25 December 2026.** The owner approved draft 1 as the sole standard definition under `owner-2026-12-25-breach`. The [SQL release](../../cloud/feedback/breach-release.sql) pins `leaseforms.term.breach@1` to the exact text. It covers payment, affirmative duties and prohibited conduct without requiring negligence, materiality, damage or default. A notice triggering a duty affects when it is due. Notice starting cure does not itself postpone performance. Missing an option deadline alone is not a broken promise.

**Event of Default · approved as written on 25 December 2026.** The owner approved draft 1 as the sole standard definition under `owner-2026-12-25-event-of-default`. The [SQL release](../../cloud/feedback/event-of-default-release.sql) pins `leaseforms.term.event-of-default@1` to the exact text and requires the approved Breach definition. A separate designated event may qualify without a Breach. Apply the notice and cure conditions of each operative provision.

**Targeted live clause check.** `leaseforms.miscellaneous.force-majeure@1` can extend qualifying performance with prompt notice but excludes Tenant payments. Test against the adjusted deadline. Test late payment separately from fee grace and cure. `leaseforms.miscellaneous.acceptance-of-rent@1` distinguishes acceptance from waiver. A cured failure can leave compensable loss. No new election or template variation proposed. Check party-specific default labels and events independent of a Breach before releasing the second term. Live definition draft coverage remains unavailable.

Read-only check of live `leaseforms.default-remedies.landlord-default@1` and `tenant-default@1` shows distinct payment and nonpayment triggers and extended cure for qualifying diligent performance. Test each separately. `leaseforms.default-remedies.remedies@1` includes enforcement immunity, a limit to Landlord’s equity in the Leased Premises and a mortgagee notice and cure condition for specified Tenant remedies. Flag enforcement immunity for conflict with ordinary negligence. Review the source of collection separately from liability and damages, especially for partial premises. No change to these versions.

Read-only SQL review of `leaseforms.landlord-liability@1`, R107 P0233, approval `owner-r107-baseline`. SHA-256 `906f9301ef75cc00ee8f65f8b646e0f3bfc58f467f7875381482f0febf3bfcc1`. The runner found no structural issue for this version. The live definition draft and applicability tables remain absent. This is a targeted review of published text and rendered conditions, with no whole-agreement validation.

Both [HotDocs renders](../../standard/hotdocs.mjs) of `Is a Multi-Tenant Property@1` returned no issues. Both protect Landlord and its employees, directors, officers and agents against specified property losses including theft, injury to persons or property on the premises and construction damage. The first sentence reaches damages, Rent abatement and other relief. The exception for loss proximately caused by Landlord’s gross negligence or breach applies to this paragraph only.

Only the true branch extends the described location to the building or complex and expressly excludes business loss or interruption and damage caused by other tenants or persons there. A property flag alone does not establish the building, leased portions, exposure to other occupants or intended business-loss allocation. Verify the location and protected parties per claim. Keep business losses independent of occupancy unless expressly decided otherwise.

## General limitation draft 1

**Approved as written on 25 December 2026.** Draft 1 is the sole standard provision across configurations for direct damages claims. The [release](../../cloud/feedback/landlord-liability-release.sql) records `leaseforms.insurance.landlord-liability@1` under `owner-2026-12-25-landlord-liability`. Preserve both original renders of `leaseforms.landlord-liability@1` for historical pins only. Never combine these versions. No occupancy election. Breach and Rent are approved. Property remains a draft and blocks complete assembly.

> **Limitation of Landlord’s Liability.** Except as otherwise expressly provided in this Lease, Landlord shall be liable to Tenant for loss, damage or injury arising out of the condition, use, occupancy or operation of the Property only to the extent caused by Landlord’s Breach or by the negligence or willful misconduct of Landlord or any person for whose conduct Landlord is legally responsible.
>
> This limitation applies only to Tenant’s claims for damages against Landlord. It does not limit either party’s indemnification obligations or any right to reimbursement or abatement of Rent expressly provided in this Lease.

**Scope review.** Confirm Property covers all leased locations. A timely cure need not erase damages already caused. An Event of Default is unnecessary for this provision. An unrelated theft alone would not establish liability. A failure to repair a lock could support a claim to the extent it caused the loss. Resolve the security and enforcement waivers before selection. The approved provision does not independently release Landlord’s personnel or waive third-party claims.

## Limitation of Recourse

**Owner decision.** Omit both limitations of recourse from standard LeaseForms content. Neither protection for related persons nor a restriction on recovery against Landlord’s assets is a standard clause, election or template entry. Reserve both for negotiated departures. Do not add an affirmative statement expanding recourse. Apply the [standard inclusion test](../architecture.md#guiding-principle) across all families.

**Historical dependency.** Both restrictions appear in `leaseforms.default-remedies.remedies@1`. Preserve historical pins. Block unchanged reuse in new standard assemblies. Review the remaining remedies and mortgagee notice requirements separately before approving replacement text. Flag any negotiated recourse restriction for its impact on deposits, insurance, indemnity, reimbursement and collectibility after financing or sale.

**Required Work · owner decision.** Omit the [cost-of-performance cap](maintenance-retrospective.md#limitation-of-landlords-liability--draft-1) from the standard Clause Library. Reserve any such limitation for separate negotiation. Keep the approved general liability provision, notice, performance, reimbursement and abatement rights intact.

## Substantive review and disposition

1. **Standard decided, integration pending.** `leaseforms.indemnity-insurance.mutual-indemnity@1` addresses third-party claims subject to timely written notice. Its final sentence separately preserves responsibility for negligent or intentional conduct causing injury, death or property damage. The general paragraph could exclude a direct Tenant claim for ordinary negligence absent breach. Preserve liability to the extent caused by ordinary negligence or willful misconduct of Landlord or those for whom it is responsible. Distinguish the Tenant’s own losses from third-party defense and indemnity obligations. Check local law before release, including [New York’s statutory restriction](https://www.nysenate.gov/legislation/laws/GOB/5-321) where applicable.
2. **High, unresolved.** `leaseforms.miscellaneous.premises-security@1` states no security services are provided and separately waives theft and security claims without the general exception. Test unauthorized entry involving a broken lock after notice and a property with promised security. Retain the service fact separately from the allocation of loss.
3. **High, unresolved.** `leaseforms.services.service-interruptions@1` gives qualifying essential-service abatement express precedence. Preserve its triggers, duration and proration. Test an outage causing both business losses and abatement. Independently check `leaseforms.indemnity-insurance.mutual-waiver-of-subrogation@1` for insured losses. Removing an exclusion does not by itself determine recovery.
4. **Resolved for standard drafting.** Exclude the legacy cap embedded in `leaseforms.maintenance.work-notice-and-liability@1`. Review any negotiated cap for its effect on ordinary negligence, Breach, accrued loss after cure and nonmonetary remedies.

No changes to historical pins. Before assembly test both occupancy branches, mixed premises, missing occupancy, negligence without breach, breach without negligence, intentional conduct, insured losses and express remedies. Recheck all affected components together.

## Consequential damages

**Owner decision.** Omit the general waiver for both parties. No affirmative recovery provision or standard waiver election. Preserve existing pins. This decision does not resolve specific loss categories or authorize changes to approved clauses.

## Lost profits

**Owner decision · 26 December 2026 · DEC-LOST-PROFITS.** Option A. Omit any general exclusion of lost profits for either party from the Standard. No affirmative entitlement, new clause, definition, transaction election, rule or template entry. No change to existing pins or approval of specific surrender wording.

## Next review

**Surrender and Holding Over.** Decide whether the Standard should expressly mention Landlord's lost profits in the surrender provision. Compare retaining that reference with omitting the express reference without waiving recovery. Keep the third-party claim analysis separate.

- R107 P0461, `leaseforms.surrender-holdover.surrender-of-premises@1`, expressly includes Landlord's lost profits following failed restoration or surrender alongside succeeding-tenant claims. A general exclusion could conflict. Decide separately whether to retain that express reference. Test delayed delivery to a replacement tenant, rent already owed, overlap with holdover payments and third-party claims.
- R107 P0233, `leaseforms.landlord-liability@1`, conditionally addresses business interruption. Do not restore that occupancy distinction. Under the approved prospective `leaseforms.insurance.landlord-liability@1`, test a negligent outage and a cured repair Breach. Neither establishes profit loss automatically. Check service-specific limits, abatement, reimbursement, insured loss and shared causation independently. Compare identical facts across single, multi and mixed premises.
- R107 P0267 addresses claims against the condemning authority separately. Leave those and third-party indemnification outside this first-party decision.

**Five-library impact.** Keep the Clause Library decision separate from the surrender review. No new Defined Term, Transaction Element, Rule or Template entry for the omitted waiver. Review any negotiated exclusion against existing remedies before inclusion. Loss of use and business interruption remain open.

**Partial evidence.** Local R107 seed, approved release and review CLI sample (cc1618d3, 16 wording records, no matching sample text). Live review URL unavailable. These are scenario assessments, not executed assembly checks. [Biotronik](https://www.nycourts.gov/reporter/3dseries/2014/2014_02101.htm) illustrates contract-specific classification under New York law in a distribution dispute. Confirm governing lease law before release.

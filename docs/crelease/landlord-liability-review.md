# Limitation of Landlord’s Liability

**Owner direction.** Review the existing general provision first within Insurance, Indemnity and Liability → Limitations of Liability. Coordinate one section with independently identifiable general exclusions, Required Work damages cap, consequential and business losses, exceptions and preservation of remedies. Apply common exceptions once where effects coincide. Preserve specific differences explicitly. [Required Work draft 1](maintenance-retrospective.md#limitation-of-landlords-liability--draft-1) remains pending. No replacement text, elections or defaults approved.

## Existing provision

**Approved drafting direction.** Use one prospective general liability provision across property configurations. Preserve both conditional renders of R107 P0233 for existing pins. Do not let occupancy select a negligence standard, business-loss exclusion or other risk allocation. Use actual scope and defined terms. No replacement wording approved.

**Approved standard.** Preserve ordinary negligence liability. No standard exemption or election. Apply the reciprocal [causation principle](../architecture.md#guiding-principle) across the Clause Library. Any negotiated exemption requires separate review. Reconcile the gross-negligence exception in pending Required Work draft 1 with this decision before approval.

## Breach and remedies

**Approved drafting principle.** Apply the [reciprocal breach and cure principle](../architecture.md#guiding-principle) throughout the Clause Library. Keep specific limits, exclusions and remedies effective. Termination thresholds and exclusive remedies remain open.

**Breach · approved as written on 25 December 2026.** The owner approved draft 1 as the sole standard definition under `owner-2026-12-25-breach`. The [SQL release](../../cloud/feedback/breach-release.sql) pins `leaseforms.term.breach@1` to the exact text. It covers payment, affirmative duties and prohibited conduct without requiring negligence, materiality, damage or default. A notice triggering a duty affects when it is due. Notice starting cure does not itself postpone performance. Missing an option deadline alone is not a broken promise.

**Next decision.** [Event of Default draft 1](../../cloud/feedback/schema.sql), `leaseforms.term.event-of-default`, remains unapproved. Review it separately against the party-specific triggers below.

**Targeted live clause check.** `leaseforms.miscellaneous.force-majeure@1` can extend qualifying performance with prompt notice but excludes Tenant payments. Test against the adjusted deadline. Test late payment separately from fee grace and cure. `leaseforms.miscellaneous.acceptance-of-rent@1` distinguishes acceptance from waiver. A cured failure can leave compensable loss. No new election or template variation proposed. Check party-specific default labels and events independent of a Breach before releasing the second term. Live definition draft coverage remains unavailable.

Read-only check of live `leaseforms.default-remedies.landlord-default@1` and `tenant-default@1` shows distinct payment and nonpayment triggers and extended cure for qualifying diligent performance. Test each separately. `leaseforms.default-remedies.remedies@1` includes enforcement immunity, a limit to Landlord’s equity in the Leased Premises and a mortgagee notice and cure condition for specified Tenant remedies. Flag enforcement immunity for conflict with ordinary negligence. Review the source of collection separately from liability and damages, especially for partial premises. No change to these versions.

Read-only SQL review of `leaseforms.landlord-liability@1`, R107 P0233, approval `owner-r107-baseline`. SHA-256 `906f9301ef75cc00ee8f65f8b646e0f3bfc58f467f7875381482f0febf3bfcc1`. The runner found no structural issue for this version. The live definition draft and applicability tables remain absent. This is a targeted review of published text and rendered conditions, with no whole-agreement validation.

Both [HotDocs renders](../../standard/hotdocs.mjs) of `Is a Multi-Tenant Property@1` returned no issues. Both protect Landlord and its employees, directors, officers and agents against specified property losses including theft, injury to persons or property on the premises and construction damage. The first sentence reaches damages, Rent abatement and other relief. The exception for loss proximately caused by Landlord’s gross negligence or breach applies to this paragraph only.

Only the true branch extends the described location to the building or complex and expressly excludes business loss or interruption and damage caused by other tenants or persons there. A property flag alone does not establish the building, leased portions, exposure to other occupants or intended business-loss allocation. Verify the location and protected parties per claim. Keep business losses independent of occupancy unless expressly decided otherwise.

## Substantive review and disposition

1. **Standard decided, integration pending.** `leaseforms.indemnity-insurance.mutual-indemnity@1` addresses third-party claims subject to timely written notice. Its final sentence separately preserves responsibility for negligent or intentional conduct causing injury, death or property damage. The general paragraph could exclude a direct Tenant claim for ordinary negligence absent breach. Preserve liability to the extent caused by ordinary negligence or willful misconduct of Landlord or those for whom it is responsible. Distinguish the Tenant’s own losses from third-party defense and indemnity obligations. Check local law before release, including [New York’s statutory restriction](https://www.nysenate.gov/legislation/laws/GOB/5-321) where applicable.
2. **High, unresolved.** `leaseforms.miscellaneous.premises-security@1` states no security services are provided and separately waives theft and security claims without the general exception. Test unauthorized entry involving a broken lock after notice and a property with promised security. Retain the service fact separately from the allocation of loss.
3. **High, unresolved.** `leaseforms.services.service-interruptions@1` gives qualifying essential-service abatement express precedence. Preserve its triggers, duration and proration. Test an outage causing both business losses and abatement. Independently check `leaseforms.indemnity-insurance.mutual-waiver-of-subrogation@1` for insured losses. Removing an exclusion does not by itself determine recovery.
4. **Material, pending.** Decide separate treatment of contractual breach before extending exceptions to other components. A blanket breach exception could defeat the proposed cap for defective or late work. Do not repeat `leaseforms.maintenance.work-notice-and-liability@1` beside the new provisions. Check direct damages, express reimbursements and nonmonetary remedies separately.

No changes to historical pins. Before approval test both occupancy branches, mixed premises, missing occupancy, negligence without breach, breach without negligence, intentional conduct, insured losses and express remedies. Recheck all affected components together.

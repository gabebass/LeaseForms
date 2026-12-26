# LeaseForms product requirements and architecture

[Production deployment](production.md) joins the main-branch test workflow, keyless Cloud Run rollout, transactional schema and authorized library releases, SQL verification and a commit check before Vercel promotion. Library Development compares approved version IDs and evidence with SQL on every owner load. Topic completion and assembly are separate.

The owner-only [Decision Register](owner-decisions.md) stores append-only evidence in standard_owner_decisions. Each revision references a single predecessor with at most one successor. Backend initialization imports versioned history transactionally. The review runner reads SQL and identifies repository-only evidence. This register is separate from topic questions, approvals and published library content.

Planning baseline • 19 December 2026 • Intake implementation reviewed at `ebc1d4d`

This is the master planning document. Use the [development roadmap](distribution.md) for delivery order and acceptance tests, [Standard operations](leaseforms-standard.md) for the deployed library, and [crelease](crelease/README.md) for source evidence and the early schema. This document records product decisions. It grants no approval to publish legal language.

## Commercial lease offerings

**Owner decision · 24 December 2026.** Support three offerings.

| Offering | What the parties sign |
|---|---|
| Short-form commercial lease | An agreement identifying the parties, economics, premises, elections and exceptions. It incorporates a specific, permanently archived edition of LeaseForms Standard Terms by reference. This keeps detailed protections practical for routine and lower-dollar transactions. |
| Fully integrated standard lease | A single document containing the same transaction terms and the same edition of Standard Terms. For identical inputs, the two standard formats must have equivalent substantive effect. |
| Fully customized lease | A lease assembled from the approved libraries to reflect the negotiated transaction. |

**Required · 24 December 2026.** Use one structured representation of the parties’ legal and economic arrangement across all three offerings. Equivalent facts, elections and departures must produce equivalent obligations, including in a customized lease built from equivalent terms. Preserve substantive detail when simplifying execution. All formats use the same five libraries and authoritative SQL versions. Standards Publication and Archive is a publishing capability. Later playbooks govern edition composition and defaults.

Keep the transaction agreement, published terms, supplements and deviations, and exhibits separately identifiable. Distinguish fixed provisions, transaction facts, elections, conditional terms and negotiated or specialized additions. Use one resolved set of terms for both standard formats, preserving precedence and version pins. Support an abbreviated interview and responsibility schedules. Expose the same review by exception on the website, API and MCP.

Archive immutable editions with permanent identifiers, versions and dates, stable public URLs, downloadable PDFs, machine-readable content, fingerprints, exact clause and definition manifests, change logs and comparisons. Issue corrections as new editions. Existing transactions retain their original edition and modifications. Deliver the exact edition before signature, record delivery and acknowledgment, and retain an independent copy in the transaction package. See the [phased acceptance checks](distribution.md#commercial-lease-offerings-and-archive).

**Open decisions.** Consider starting with one broadly applicable edition and adding specialized supplements as justified. Consider permanent free access without a subscription, with fees for preparation, validation, comparison and enterprise services. Licensing, pricing, edition composition and access policy remain open. This decision approves no legal wording, defaults or deployment.

### Library requirements for all offerings

Apply these requirements during current library review, including retrospective review of every family beginning with Maintenance, Repairs and Services. Record metadata, publication suitability, missing dependencies, placement constraints and drafting gaps. Preserve approved wording and historical pins. Bring only substantive changes back for explicit wording approval.

| Library | Required information |
|---|---|
| Transaction Elements | Give each business election a permanent ID independent of clause wording and templates. For each item and portion or scope, record Maintenance, Repair and Replacement separately, with initial payer, recovery by duty and exceptions. Reuse those facts in interviews, operative schedules, prose, legal review, obligation summaries and property management integrations. |
| Clause | Classify operation as unconditional, fact-dependent, election-dependent, allocation-dependent, parameter-dependent, supplemental or bespoke. Record publication eligibility independently of legal approval and activation. Capture required facts, elections, definitions, companions, conflicts, allowed modifications and parameters, context and placement. Support direct and allocation-dependent wording for the same substantive rule. |
| Defined Terms | Distinguish standard substantive, transaction-specific, calculated, conditional and negotiated definitions. Identify any designated value in another document component by stable reference and verify its source. |
| Rule | Determine applicability, required elections, effective obligations, existing incorporation, required disclosures or overrides and rendering separately. An edition may contain alternatives activated by schedule or inactive conditional terms. Customized assembly can include only the elected alternative. |
| Template | Resolve stable semantic references to actual components, occurrences and locations at assembly. The [Building Systems Exclusion](crelease/maintenance-inventory.md#excluded-shared-feeds) must follow the allocation identified by “foregoing allocation”. Flag a missing or ambiguous target. |

### Operative schedules and informational summaries

Use tables across all three offerings when they improve clarity or review. Generate reusable Template Library tables from structured Transaction Elements. A table can be operative contract language. State each allocation once in its controlling schedule and explain its operation in related prose. Identify informational summaries separately and check them against the controlling terms. Validate completeness, consistency, dependent references and equivalent meaning across formats.

Cover basic terms, rent, responsibilities, expense recovery, utilities and services, insurance, renewals, notices and emergency contacts, and modifications to Standard Terms.

### Departures and approvals

Design the departure record now and implement it with assembly. Tie additions, replacements, deletions, partial modifications, election overrides, definition changes and limited exceptions to affected provision IDs and exact versions. Record scope, precedence and cumulative effect, preserving earlier revisions. Distinguish an ordinary permitted election from a departure.

Keep separate approvals for exact clause, definition, rule and template versions, complete standard editions and specific transactions. Require whole-edition review and approval of provisions, definitions, elections and their interactions before publication. Approval of individual components cannot authorize publication of an edition.

### Library drafting and review

**Adopted lifecycle requirement.** Every proposed addition, revision, retirement or replacement of library content shall undergo a documented review for consistency, completeness, dependencies and unintended consequences across all affected libraries before approval. The review shall identify affected versions, disclose limitations in coverage, preserve historical approvals and distinguish automated findings from matters requiring professional judgment.

Use the repository-managed [LeaseForms Library Drafting and Review skill](../.agents/skills/leaseforms-library-review/SKILL.md) in Draft, Review, Revise and Audit modes. Maintain the [drafting standards](crelease/drafting-standards.md) as decisions accumulate. Apply them across families and offerings. Record cited findings, significance, resolutions, disposition and evidence in the family record. Revalidate direct and indirect effects on substantive change. Require explicit exact-wording approval. No defaults during buildout.

Keep authoritative SQL retrieval read-only. Separate the reusable deterministic checks from the skill and CLI so the Agreement Review and Validation Engine can consume the same checks and regression cases. Trace both dependencies and consumers. Verify references, compatible selections, typed parameters, cycles, effective obligations, rule conflicts, version integrity and approved hashes. Use substantive analysis for ambiguity, omissions, unintended legal and economic effects, duplication and drafting recommendations. Preserve a human decision for material issues. Report unavailable sources, unmodeled dependencies and incomplete scenarios explicitly. Neither the skill nor a passing test grants approval or establishes legal sufficiency.

Library review concerns candidate and existing content. Whole-edition, transaction and modification review remain separate product workflows. Continue the deferred assembly and publication sequence.

### Agreement Review and Validation Engine

Share one engine across all five libraries and three offerings. Evaluate the complete effective agreement so people can review by exception. Include incorporated versions, elections, exhibits, supplements and cumulative departures. Review editions before publication, transactions before execution and substantive changes to drafts and executed agreements, including Word redlines, amendments, extensions, renewals and restatements.

Combine deterministic checks, AI-assisted substantive analysis and human disposition. Check consistency, completeness, omissions, unintended interactions, interpretive ambiguity, economic consequences, cross-references and jurisdiction-specific issues requiring legal review. AI supports professional judgment and cannot guarantee legal sufficiency.

Each finding identifies the issue, significance, affected provisions with citations and suggested resolutions. Record a human disposition for every material finding as resolved by revision, accepted intentional departure, inapplicable, referred for legal review or unresolved. Bind review evidence to exact versions. Each substantive change triggers revalidation of direct and indirect effects. Invalidate affected prior findings and approvals for current use while retaining their history.

Keep the executed Schedule of Modifications separate from the internal Modification Impact Report. The report tracks affected provisions, findings, dispositions and status. Keep internal review material out of the execution package.

## Library completion and selection policy

**No provision defaults during library buildout.** Across all families, define available alternatives, eligibility and requirements. Leave choices unselected until confirmed. Defer default selection to later playbook work. Treat earlier form preferences, including R108 settings, as historical context during this phase.

Complete library items for all families before document generation. For direct capital reimbursement, offer only C (GAAP useful life through effective renewals and extensions, root `direct-capital-recovery@3`). Retire A and B (roots @1 and @2) from active selection while retaining their publication evidence.

For eligible expense pools, offer only GAAP useful life (root `expense-pool-capital-recovery@2`). Keep fixed months (@1) available for history and existing pins. When the tenant HVAC service agreement applies, describe service in the interview as twice yearly. Evaluate filter duties separately. See the [maintenance inventory](crelease/maintenance-inventory.md).

Ask about individual landscaping responsibilities only for areas confirmed to be for the tenant’s exclusive use. On mixed sites, limit those questions to the exclusive portion. Review shared landscaping under Common Areas. Multi-tenant status alone does not establish scope. See the [landscaping review](crelease/maintenance-inventory.md#landscaping-scope).

Classify repair and replacement by the work performed on the item identified in the allocation. Neither the amount spent nor its ratio to replacement cost affects that classification. Evaluate any limits on repair costs separately, after classification.

The definition of Replacement itself requires at least comparable quality, capacity and functionality. Measure each against the original specifications of the item being replaced when new. Deterioration, failure and price do not lower these minimums.

Refurbished and reconditioned items meeting those minimums qualify. Offer a separate [new-item provision](crelease/maintenance-inventory.md#new-items-for-replacement) scoped to the specified items. When selected, it adds a condition without relaxing the minimums or changing responsibility.

For tenant-exclusive landscaping, use the Building Services allocation for irrigation water charges. Ask separately only when an exception applies. Keep the duty to water distinct from responsibility for the bill.

Across families, treat maintenance, repair and replacement as distinct, independently allocable duties wherever applicable. Never infer one allocation from another. For tenant-exclusive landscaping, offer the same three alternatives separately for repair and replacement. A assigns the duty to the landlord, B to the tenant, and C to the landlord except for damage caused by tenant negligence. See the [landscaping decisions](crelease/maintenance-inventory.md#landscaping-repair-and-replacement).

**Defined Terms Library.** Give each contractual defined term a stable identity, scope, approved alternatives, revision history and usage index. Use the Clause Library’s approval and publication infrastructure for legal wording. Link each meaning to its approved SQL provision version, whether standalone or embedded. Pin the applicable meaning and check for missing or conflicting definitions within scope. Pilot Maintenance, Repair and Replacement. Keep interview help separate from contractual wording.

For Repair, compare each replacement component with the original specifications of the component being replaced when new. Require at least comparable quality, capacity and functionality. Refurbished or reconditioned components qualify on the same terms. A new-item requirement for the whole item does not extend to its components during Repair. The separate optional New Components for Repair provision requires new components for the specified items when elected.

Offer [compliance with manufacturer recommendations](crelease/maintenance-inventory.md#maintenance-and-manufacturer-recommendations) as a separate provision for specified items. When selected, it binds the party responsible for Maintenance without changing who handles Repair or Replacement.

Classify [Shared Building Systems](crelease/maintenance-inventory.md#shared-building-systems) by service to two or more individual premises or any part of the Common Areas, regardless of location. Service to a Common Area alone qualifies. Identify branches serving only one individual premises separately. Determine Maintenance, Repair, Replacement and expense recovery independently. Shared status alone establishes no duty or right to recover expenses.

For confirmed Shared Building Systems, Landlord handles [Maintenance](crelease/maintenance-inventory.md#maintenance-of-shared-building-systems), [Repair](crelease/maintenance-inventory.md#repair-of-shared-building-systems) and [Replacement](crelease/maintenance-inventory.md#replacement-of-shared-building-systems) under separate sole standard provisions. Omit all three party elections. Treat any different allocation as a negotiated deviation. Under the sole standard [Initial Payment provision](crelease/maintenance-inventory.md#payment-and-expense-recovery), Landlord pays providers. Omit the payer election. Tenant reimbursement requires express lease language. Review each type of recovery independently. The [responsibility boundary](crelease/maintenance-inventory.md#shared-building-systems-responsibility-boundary) preserves Landlord’s work obligations despite contrary allocations and preserves express reimbursement terms. Suppress the all-tenant summary whenever Landlord retains work obligations. Apply the [Building Systems Exclusion](crelease/maintenance-inventory.md#excluded-shared-feeds) to all applicable Landlord and Tenant allocations, including single-tenant variants.

Apply the [sole standard work notice](crelease/maintenance-inventory.md#notice-of-required-maintenance-repair-and-replacement) to all Landlord Maintenance, Repair and Replacement obligations, including Shared Building Systems. Notice or actual knowledge triggers reasonable diligence, whichever comes first. Scheduled, routine and preventive Maintenance proceeds independently of notice.

Apply the [sole standard Failure to Notify provision](crelease/maintenance-inventory.md#failure-to-notify) to ordinary and emergency work notices. Isolate incremental damage and reasonable expenses caused by the missed notice. Preserve Landlord’s performance duties and any independent basis for liability. Keep reimbursement procedures separate.

The [sole standard tenant damage reimbursement procedure](crelease/maintenance-inventory.md#reimbursement-of-tenant-caused-damage) relies on a separate basis for responsibility and respects express exceptions. Trace each claim to the governing liability provision and prevent duplicate recovery across claims.

**Additional Rent · approved as written on 24 December 2026.** The [Defined Terms Library release](../cloud/feedback/additional-rent-release.sql) records `leaseforms.term.additional-rent@1` as a standard substantive definition. Keep express exclusions, payment rules and remedies separate.

“Additional Rent” means all amounts, other than Base Rent, that Tenant is obligated to pay to Landlord under this Lease, whether or not expressly designated as Additional Rent, except to the extent expressly excluded from Additional Rent under this Lease.

**Rent · approved as written on 24 December 2026.** The [Rent release](../cloud/feedback/rent-release.sql) records `leaseforms.term.rent@1`. Resolve Base Rent from the applicable fixed or scheduled provision. Preserve existing pins and review duplicate inline definitions before new assembly.

“Rent” means Base Rent and Additional Rent, collectively.

**Exclusions from Additional Rent · approved as written on 24 December 2026.** [Sole standard provision](../cloud/feedback/additional-rent-exclusions-release.sql). Distinguish the classification of funds held as security from that of an obligation paid from those funds. Keep enforcement separate.

Additional Rent shall not include any security deposit, any amount required to replenish a security deposit or any other refundable deposit or amount held by Landlord as security for Tenant’s performance of its obligations under this Lease.

The application of any such amount to the payment of an obligation under this Lease shall not alter the classification of the underlying obligation.

**Payment of Rent · approved as written on 24 December 2026.** The [sole standard timing provision](../cloud/feedback/payment-of-rent-release.sql) relies on the Base Rent schedule and any express deadlines for Additional Rent. Keep payment methods, receipt and remedies separate.

Tenant shall pay Base Rent in accordance with the payment schedule set forth in this Lease.

Tenant shall pay Additional Rent when due under the applicable provisions of this Lease. If no payment deadline is expressly provided, Tenant shall pay such Additional Rent within thirty (30) days after receiving a written statement from Landlord identifying the amount due and the basis for the charge, together with reasonable supporting documentation.

**Payment Methods · approved as written on 24 December 2026.** [Sole standard provision](../cloud/feedback/payment-methods-release.sql). The operative Payment Schedule (`leaseforms.rent.payment-schedule`) designates one or more methods. Keep selections independent of delivery instructions, receipt and enforcement. Support check, ACH, wire, electronic portal, certified funds, cash and negotiated alternatives without preselection. Communicate banking credentials separately from the executed Lease.

Tenant shall pay Rent using one or more of the payment methods designated in the Payment Schedule and in accordance with the applicable payment instructions provided by Landlord.

If more than one payment method is designated, Tenant may elect among the designated methods, subject to any contrary provision of this Lease.

Landlord shall provide Tenant with the information reasonably necessary to make payments using each designated payment method.

**Changes to Payment Instructions · approved as written on 24 December 2026.** [Sole standard provision](../cloud/feedback/payment-instruction-changes-release.sql). Resolve the applicable notice terms separately from the operative Payment Schedule. Distinguish protection against default from the date of receipt and any charge for late payment.

Landlord may change the payment address, account information or other payment instructions applicable to any designated payment method by providing Tenant with at least ten (10) days’ prior written notice in accordance with the notice provisions of this Lease.

Tenant shall be entitled to independently verify any change in payment instructions using previously established contact information for Landlord. Landlord shall reasonably cooperate with such verification.

Tenant shall not be in default for making payment in accordance with previously effective payment instructions before the effective date of the change or while awaiting verification of the revised instructions, provided Tenant has promptly requested and diligently pursued such verification.

No change in payment instructions shall add, eliminate or require a change in any designated payment method without the written agreement of Landlord and Tenant, except as otherwise expressly provided in this Lease.

**Receipt of Payment · approved as written on 24 December 2026.** [Sole standard provision](../cloud/feedback/receipt-of-payment-release.sql). Match the operative rows to methods designated in the Payment Schedule. A combined row does not authorize another method. Preserve the distinction between portal acceptance and successful processing.

Except as otherwise expressly provided in this Lease, payment shall be deemed received as follows:

| Payment method | Date of receipt |
|---|---|
| Cash | When delivered to Landlord or its authorized representative. |
| Check or certified funds | When delivered to Landlord or its authorized representative, subject to collection. |
| ACH or wire transfer | When funds are credited to Landlord’s designated account. |
| Electronic payment portal | When the designated portal confirms acceptance of the payment, subject to successful processing. |
| Other authorized method | As specified in the Payment Schedule. |

The mailing or initiation of a payment shall not, by itself, constitute receipt of payment.

Any payment subsequently dishonored, rejected, reversed or otherwise not successfully collected shall be deemed not to have been received, except to the extent such failure results from Landlord’s acts or omissions.

**Replacement of Dishonored Payments · approved as written on 24 December 2026.** [Sole standard replacement provision](../cloud/feedback/replacement-of-dishonored-payments-release.sql). Apply across payment methods. Keep charges and restrictions for repeated failures separate.

If any payment made by Tenant is dishonored, rejected, reversed or otherwise not successfully collected, Tenant shall replace the payment with certified or immediately available funds within three (3) business days after receiving notice from Landlord of the unsuccessful payment.

Landlord shall not resubmit or redeposit the unsuccessful payment without Tenant’s consent.

Tenant’s obligation to replace an unsuccessful payment shall not apply to the extent the payment failure results from Landlord’s acts or omissions. Tenant shall reasonably cooperate with Landlord in correcting any such payment failure.

Replacement of an unsuccessful payment shall not extend the original payment deadline or relieve Tenant of any otherwise applicable obligation under this Lease.

**Dishonored payment charges · approved as written on 24 December 2026.** Offer three mutually exclusive alternatives across methods with no preselection. Use the Transaction Element `rent.dishonoredPaymentCharge.treatment` for no charge, fixed charge or documented bank and processing costs. Require `rent.dishonoredPaymentCharge.amount` only for the fixed charge and show it in the operative Payment Schedule. For both charge alternatives, exclude the portion caused by Landlord, prevent duplicate charges on retries and apply applicable legal limits. Keep late charges and interest separate. The [SQL release](../cloud/feedback/dishonored-payment-charges-release.sql) associates the limitations with the fixed and actual cost alternatives only.

**Restrictions Following Repeated Dishonored Payments · approved as written on 24 December 2026.** [Sole standard provision](../cloud/feedback/repeated-dishonored-payments-release.sql). The restriction depends on Landlord’s written election and applies independently of any dishonored payment charge.

If two (2) or more payments made by Tenant are dishonored, rejected, reversed or otherwise not successfully collected within any consecutive twelve (12) month period, Landlord may, upon written notice to Tenant, require that all subsequent payments of Rent be made in certified or immediately available funds for a period of twelve (12) months following such notice.

Multiple unsuccessful attempts to collect the same payment shall constitute a single unsuccessful payment for purposes of this provision. Any unsuccessful payment attributable to Landlord’s acts or omissions shall be disregarded.

Upon expiration of the restriction, Tenant may resume using any payment method otherwise permitted under this Lease.

**Deductions and Offsets · approved as written on 24 December 2026.** [Sole standard provision](../cloud/feedback/deductions-and-offsets-release.sql). Account for express adjustments and permitted deductions when determining unpaid Rent. Preserve independent claims and reserve additional negotiated offset rights for separate provisions.

Except as expressly provided in this Lease, authorized in writing by Landlord or otherwise required by applicable law, Tenant shall pay Rent without deduction, offset or withholding.

Tenant’s obligation to pay Rent shall be independent of any claim Tenant may have against Landlord. Nothing in this provision shall limit Tenant’s right to pursue any claim or remedy otherwise available to Tenant.

**Late fees and interest · approved scope.** Determine eligibility separately for each unpaid obligation. Only overdue Base Rent qualifies for a late fee. All overdue monetary obligations of Tenant to Landlord qualify for interest except accrued interest. This includes overdue late fees, dishonored payment charges and security deposit obligations. Preserve the distinction between classification as Rent and eligibility for either charge.

**Late fee calculation · approved as written on 24 December 2026.** Offer five mutually exclusive choices with no default. Record the election in `rent.lateFee.method` and show it in the Payment Schedule. An explicit no-fee election requires neither input. A fixed fee requires `rent.lateFee.amount`, a percentage requires `rent.lateFee.percentage`, and the greater or lesser of those calculations requires both. Apply the percentage to the unpaid balance of the individual Base Rent installment when the fee first applies, accounting for partial payments. Assess at most one fee per installment and observe applicable legal limits. The [SQL release](../cloud/feedback/late-fee-calculation-release.sql) links the common calculation and limitations provision to the four fee-bearing alternatives only. Preserve historical pins to the combined late fee clause.

**Late fee timing · approved as written on 24 December 2026.** The [timing release](../cloud/feedback/late-fee-timing-release.sql) links all three alternatives to fee-bearing methods only. Omit timing for no fee. Otherwise require an explicit `rent.lateFee.gracePeriod` choice without a default. No grace uses the end of the due date. Calendar days start the following day. Business days start the first business day after the due date. Only the two grace options require a positive whole number of days (`rent.lateFee.graceDays`) in the Payment Schedule and the Effect of Grace Period companion. The grace period affects only late fee assessment. Keep the due date, interest, default and cure independent.

**Business Day · approved as written on 24 December 2026.** [Defined Terms Library release](../cloud/feedback/business-day-release.sql) under General Provisions → Deadlines. Resolve `leaseforms.term.business-day` consistently for grace periods, replacement of dishonored payments, extensions, rights of first refusal, estoppel certificates and further instruments. Review deadline extensions separately from day classification.

“Business Day” means any day other than a Saturday, Sunday or legal holiday on which national banking institutions are generally closed for business in the state in which the Leased Premises are located.

**Calendar Day and References to Days · approved as written.** The [Calendar Day definition](../cloud/feedback/calendar-day-release.sql) includes weekends and legal holidays. The [interpretation provision](../cloud/feedback/references-to-days-release.sql) applies Calendar Days to unqualified references to days.

**Computation of Time · draft 2 approved as written on 24 December 2026.** Use the [sole standard provision](../cloud/feedback/computation-of-time-release.sql) across families. Respect express exceptions. Exclude the triggering day and include the final day. Move forward deadlines and specified due dates, including Base Rent, to the next Business Day when necessary. Count advance requirements backward, moving a nonbusiness deadline to the preceding Business Day. Apply the 11:59 p.m. cutoff in the local time of the Leased Premises. Calculate any late fee grace period from the adjusted due date. Review Time Is of the Essence separately.

The [sole standard emergency notification provision](crelease/maintenance-inventory.md#emergency-notification) permits immediate telephone or other reasonably available notice for emergency response despite general delivery requirements. Written confirmation follows as soon as reasonably practicable. Keep work authorization and reimbursement separate.

The [sole standard Emergency Work Authorization](crelease/maintenance-inventory.md#emergency-work-authorization) applies to Landlord work including Shared Building Systems. Tenant may take immediate protective measures. Other Landlord work requires prior authorization, which may be oral in an emergency with subsequent written confirmation. Authorization creates no duty for Tenant to undertake the work. Reserve broader authority for negotiation.

Use the [sole standard reimbursement provision](crelease/maintenance-inventory.md#reimbursement-of-authorized-emergency-expenses) for reasonable and necessary expenses actually paid by Tenant within Landlord’s authorization. Landlord reimburses within 30 days after receiving the required documentation. Apply credits, prevent duplicate recovery and preserve independent Tenant payment obligations. The [separate protective measures provision](crelease/maintenance-inventory.md#emergency-protective-expenses) applies to immediate threats of injury or property damage from a condition for which Landlord is responsible when prior authorization was not reasonably practicable. It incorporates the same documentation, payment, credit and recovery terms. Permanent repairs and replacements require separate authorization.

For Maintenance and ordinary Repair of Shared Building Systems, offer inclusion in Base Rent, recovery through Common Area Maintenance or recovery through Operating Expenses where eligible. Make the elections independent and leave both unselected. A system's shared status does not establish CAM eligibility. Allocate mixed costs before applying the applicable share and prevent duplicate recovery. Address capitalized Repair expenses separately without reclassifying the work as Replacement or inferring recovery from either election.

For capitalized Repair of Shared Building Systems, offer no recovery or amortized recovery of Tenant’s allocable share under an express exception. Leave both unselected. Use net cost after credits and reimbursements, GAAP useful life, no interest, no acceleration on termination and no duplicate recovery. Keep the Replacement election independent.

For Replacement of Shared Building Systems, offer no separate recovery or amortized recovery of Tenant’s allocable share through one eligible CAM or Operating Expenses pool. Apply the same net-cost, useful-life and payment protections independently. Do not preselect either choice.

For all Shared Building Systems duties, exclude direct reimbursement of the full cost by an individual tenant from ordinary recovery. This covers Maintenance, Repair (including capitalized Repair) and Replacement. Offer only a fault-based exception for tenant-caused damage. Require a causal connection to negligence, willful misconduct or breach of the Lease. Causation alone is insufficient. For [tenant-caused damage](crelease/maintenance-inventory.md#tenant-caused-damage), limit reimbursement to attributable documented net costs. Credit prior payments and adjust all affected tenant billings. The 30-day payment period starts only upon receipt of the applicable invoice copies, evidence of Landlord’s payment and the required itemized statement. For the attributable amount only, this reimbursement obligation takes precedence over all ordinary expense recovery limitations, including Base Rent inclusion, no-recovery elections, exclusions, caps, proportionate shares and amortization. Apply ordinary terms to the remainder. Preserve the existing rules for dedicated equipment.

For tenant HVAC filter duties, use the [approved filter revision](crelease/maintenance-inventory.md#hvac-filter-duty). Apply manufacturer recommendations and actual operating and environmental conditions, with comparable commercial practices when recommendations are unavailable. Reserve fixed intervals for separately negotiated requirements. Do not supply a standard interval or default. The twice-yearly service agreement remains independent. The approved [HVAC Responsibility Boundary](crelease/maintenance-inventory.md#shared-and-dedicated-hvac-duties) limits both tenant duties to equipment and components serving exclusively the Leased Premises. Evaluate each component by what it serves. Landlord maintains shared portions wherever located. Clarify unknown service areas before allocating duties.

### Property, Building and Leased Premises

Treat the Property, each Building and the Leased Premises as distinct concepts. The Defined Terms Library records their meanings. Preserve the approved legal description and exhibit references in the Clause Library. The draft definitions do not supersede that language.

Record the facts in the Transaction Element Library. The [transaction schema](../leaseforms/schemas/crelease.schema.json) groups leased spaces by property and building under `premises.propertyScopes`. One Leased Premises may include whole buildings, portions of multiple buildings and separately leased outdoor areas. Keep building occupancy distinct from property occupancy. A single-tenant building can be on a multi-tenant property. The number of buildings, spaces or tenants alone does not establish the number of separate premises. Preserve legacy `premises.multiTenant` values without copying them to every building.

The Rule Library screens each property for multiple tenant premises, Common Areas or systems shared across buildings or properties. If all three are absent, omit Shared Building Systems questions and provisions. If any are present, inventory systems and apply the approved service test before asking about allocations. A system crossing two buildings exclusively serving one Leased Premises and no Common Areas does not qualify on that basis alone. Resolve unknown or contradictory evidence. Keep Maintenance, Repair, Replacement and expense recovery independent.

### Family classification

The [shared taxonomy](../cloud/feedback/taxonomy.json) defines 22 families and 108 topics. The [catalog resolver](../cloud/feedback/taxonomy.mjs) uses stable family IDs and family-qualified topic IDs. Keep IDs stable when labels change. Maintain one primary topic per clause and use related topics for additional discovery. SQL remains authoritative for wording, approvals and revision history.

| Library | Association |
|---|---|
| Clause | Resolve the existing clause stem, including legacy R107 identifiers. All revisions retain the same subject. Search also covers related topics. |
| Defined Terms | Associate a meaning with each applicable topic. Distinguish editorial review links from confirmed uses in approved provisions. |
| Transaction Element | Derive subjects from each field revision’s clause uses. Preserve interview order and existing field keys. Unbound elements need review. |
| Rule | Use the shared family and topic choices for new rules. Preserve stored scopes and approvals. Legacy aliases support discovery, but review ambiguous old scopes individually. |
| Template | Display associated subject coverage independently of inclusion and document order. Keep legal descriptions, parking, work and other exhibits attached to their substantive topics. |

Property coverage belongs to Insurance, Indemnity and Liability. Its premium allocation also appears under Operating Expenses and Recoveries. The attorney representation and conflict waiver belongs to General Provisions. Construction liens belong with improvements and title encumbrances with financing. Keep the combined compliance and property rules clause discoverable under both topics.

Maintenance, Repairs and Services covers physical upkeep and includes separate Janitorial Services and Pest Control topics. Utilities and Telecommunications covers supply, charges and interruptions. Use these family labels across the clause catalog and Rule Library. Preserve original source headings, field keys, clause identities and published history.

**Options and Preferential Rights** groups Renewal and Extension, Purchase and First Refusal under `leaseforms.options-and-preferential-rights`. Keep each right independently identifiable and preserve the underlying clause IDs, elections and approved text. Termination following default or casualty stays with Defaults, Remedies and Dispute Resolution or Casualty and Condemnation, respectively.

### Consolidated family assignments

- **Rent, Payments and Deposits** includes Deposit Terms. Keep deposit amounts and return obligations distinct from rent.
- **Defaults, Remedies and Dispute Resolution** includes Jury Trial Waiver. This grouping creates no default prerequisite.
- **Parties and Agreement** includes separate Landlord Signatures and Tenant Signatures topics, independent of signature placement.
- **General Provisions** includes Document Preparation, Representation and Conflicts, and Counterparts as separate topics.
- **Surrender and Holding Over** remains independent of Lease Term and Possession with related clause links.

Preserve published IDs and scope metadata. Map legacy rule names for discovery. Leave ambiguous combined rules for explicit review. Carry progress through one-to-one moves and retain evidence on split topics with owner review pending.

### Library Development

Use one review cycle per family across all five libraries. Within a topic identify each provision, its distinct commercial alternatives, revisions of each alternative, variable parameters and deal elections. Preserve the original source anchors and approval evidence. Review fixed obligations even when no interview question is needed. Identify each obligation's actor, scope, trigger, timing and exceptions.

The [owner dashboard](../app/admin/development/page.tsx) reads the common taxonomy and stores one independent stage per topic and library. Roll up topics into families. A topic closes only when each library is complete or explicitly excluded with evidence and no decision remains open. Show exclusions separately in topic detail. Link counts measure discovery, never approval, applicability or testing. Keep primary clause assignments distinct from related references. Count progress once per topic, regardless of how many versions exist.

Track review notes, outstanding decisions and edit revisions in SQL under the owner grant. Reject stale updates. These records do not publish content, alter approvals or activate rules. Until provision identities are complete, topic sign-off is a manual assessment of all provisions in the topic. Revisit it when source records change. Preserve review records through any future taxonomy consolidation by explicitly mapping old topic IDs before rollout.

### Rule Library organization

Manage named rules by clause family and topic. Select transaction elements from the published layout and retain their revisions with the approved rule. Keep editorial approval separate from activation in a particular workflow. Existing HVAC checks retain their native inputs and execution path.

## Project Overview

LeaseForms is a published commercial leasing standard, supported by software that enables people, AI agents and other software platforms to create, negotiate, verify and manage commercial leasing agreements.

We want to become the legal infrastructure that property management platforms can plug into, while maintaining our own direct customer experience.

**Mission.** Help landlords, tenants, brokers and lawyers understand what they are agreeing to, see what changed during negotiations and track their obligations after signing.

**Product ecosystem.** The LeaseForms Standard anchors the product plan. Lease Builder supports drafting, and Lease Checker helps reviewers identify potential conflicts and departures from the Standard. CLM Light brings together Lease Vault and Lease Assistant to track signed agreements, amendments and deadlines. LeaseForms Pro extends these workflows across a portfolio. See the [development roadmap](distribution.md) for delivery status.

**Distribution.** The website serves customers directly. LeaseForms MCP connects AI assistants to the Standard, and the LeaseForms API lets partners embed leasing capabilities in their software. We plan to offer MCP and the API independently, each available without a paid website subscription. All three channels share the same approved provisions and rules.

**Scope.** LeaseForms connects contractual terms to their source provisions. For example, a property manager could use LeaseForms to identify who must maintain an HVAC unit and which amendment changed that duty. The property management platform would schedule the work and handle accounting, collections and day-to-day operations.

## Guiding principle

**Distinguish standard terms from negotiated departures.** The availability of a commercially negotiated provision does not, by itself, justify its inclusion in the standard Clause Library. Reserve provisions that materially depart from generally applicable legal or economic responsibilities for negotiation unless they address a sufficiently recurring transactional need. Apply this test across all families, including optional alternatives. Preserve historical pins.

**Avoid unnecessary restatements of law.** Across the Clause Library, omit protections, rights or obligations already adequately established by applicable law unless the wording serves a material purpose. Examples include clarifying expectations, resolving uncertainty, allocating risk differently or establishing a contractual remedy. Verify the relevant law and factual assumptions before treating a provision as redundant. Preserve mandatory language and historical pins.

**Allocate responsibility by cause.** Throughout the Clause Library, each party should be responsible for losses to the extent caused by its negligence, willful misconduct or breach of the Lease, subject to expressly agreed risk allocations, insurance requirements, releases, waivers and limitations of liability. Ordinary negligence is the sole standard for prospective general Landlord liability. An exemption for ordinary negligence requires separate negotiation and jurisdictional review. Preserve prior approvals and pins. Omit both a general waiver of consequential damages and a general exclusion of lost profits for either party from the Standard. Neither omission creates an independent right of recovery. Review specific loss categories and express allocations separately.

**Breach and cure throughout the Clause Library.** Each party is responsible for damages to the extent caused by its breach of the Lease, subject to applicable contractual limitations, exclusions and remedies. Unless expressly provided otherwise, timely cure prevents the exercise of remedies conditioned on an uncured default while preserving liability for otherwise recoverable damages already sustained as a result of the breach. Use the separately approved sole standard definitions of [Breach](../cloud/feedback/breach-release.sql) and [Event of Default](../cloud/feedback/event-of-default-release.sql). Keep party-specific triggers and remedies in operative provisions.

**Use common wording across property configurations.** Throughout the Clause Library, use one provision wherever the substantive rights and obligations are the same. Use defined terms and factual applicability conditions for differences in physical configuration. Create a separate alternative only when a configuration changes the parties’ substantive rights or obligations. Preserve historical versions and pins. Apply this principle prospectively and during retrospective review. It does not authorize changes to approved text.

**Core drafting principle · state common rules once.** Across every family, place a recurring substantive rule or procedure in one generally applicable provision. Reference it by stable identity wherever it applies. Keep only the distinct trigger, scope, exception or additional protection in the specific provision. Make precedence explicit. Check that each reference resolves to the intended version, including through incorporated terms, without requiring duplicate wording.

During library review, identify duplication and compare substantive differences before consolidation. Preserve approved wording and historical pins until revisions are expressly approved. When a common provision changes, revalidate every dependent provision, schedule and effective agreement. [Shared systems damage](crelease/maintenance-inventory.md#tenant-caused-damage) illustrates how a specific fault test uses the general reimbursement procedure.

**LeaseForms is a published commercial leasing standard with software that enables people to use, negotiate and verify that standard.**

**The Clause Library is the authoritative foundation of the LeaseForms Standard. Standardization occurs at the provision level.** Parties may select and combine approved provisions to reflect their particular transaction while preserving the ability to identify, compare and verify each provision independently.

A retail lease and an industrial lease can use different approved alternatives and both retain standard wording throughout. Landlords, tenants, brokers and lawyers can focus negotiation on the choices that matter to their deal. Review wording, completeness and compatibility separately. A document can contain only approved wording and still omit a required provision or combine conflicting obligations.

Use this principle when designing the website, AI interview, document assembly and partner integrations. Each should make it easier to use the same approved provisions, understand a proposed change or verify each provision against its identified approved version.

## Document workspace and identity

LeaseForms covers commercial leases and related documents. The primary action is **New document**. A shared header links Home, My documents, Clause library and Integrations. The owner also sees administration. The homepage introduces the workflow and searches the live clause index at `/clauses`. Keep document types separate from their interview engines. A commercial lease is the first available template. Amendments, assignments and assumptions, and subordination, nondisturbance and attornment agreements are planned. Only implemented types can open a workflow. Preserve clause permalinks and private draft links as the catalog expands.

### Template catalog and exception review

Cloud SQL is the source of truth for document types. The owner manages names, descriptions, ordering, visibility and workflow bindings in the Template Library. IDs are permanent. Saving a listing creates a version. Hiding a template withdraws it from new work without invalidating existing drafts. A document retains its template version and separate assembly snapshot. A template listing cannot define a new interview engine or approve legal wording.

The homepage explains the shared standard to landlords, tenants, brokers and lawyers. Compare supports full Word draft screening and a separate single-clause view. Both run in the browser. Original comparison files and reviewer marks remain local. The optional AI step sends only authorized passage data through the website to OpenAI. Reports can be exported. The report identifies the approved reference versions, shows evidence by Word paragraph and separates deal values, inferred standard elections, possible changes, uncertain content and wording matches. These categories can overlap. A text match cannot establish legal suitability or complete conformity.

A saved interview supplies a partial list of pinned clause versions. Display the selected reference list and disclose missing pins. For other clauses default to the approved library, with historical overrides. An optional earlier Word file supplies scope and relative order evidence only. Its wording never becomes an approved standard. Only explicitly expected or reliably matched reference clauses support a possible omission finding. Preserve ambiguous and unmatched text for human review. Keep negotiation history separate.

## Product promise

In the AI-assisted workspace, a drafter can describe the deal, upload documents or do both. The assistant builds a structured record of what is known, shows the evidence and asks about the gaps. Users can inspect the relevant approved clauses as they answer. Structured forms remain available for guided entry and precise edits at any time.

A recipient should be able to open a lease and answer four questions quickly.

1. Which approved provision, alternative and version correspond to each passage?
2. What deal values and standard options did the parties select?
3. What was added, changed or removed, and what could not be verified?
4. What has LeaseForms changed since the recipient last reviewed the standard?

**Review the standard by exception. Review the transaction by exception.** These are release requirements for the complete drafting product. A useful read-only clause service can ship independently. Calling a document standard-based conveys its origin and the extent of verification. It never certifies fairness, suitability or legal sufficiency.

## How to read the decisions

**Required** means an explicit owner direction or an endorsed plan. **Design** identifies a proposed implementation of that direction. **Open** covers proposals and commercial experiments. Implementation status is tracked separately. Later owner instructions control where earlier explorations differ. The source register below uses chat titles so the repository does not need client files, account details or private conversation links.

| Project discussion | Decision carried forward |
| --- | --- |
| LeaseForms strategic framework | Required. A generally neutral standard, identifiable property configurations, broker participation, drafting from deal documents, and transparent deviations from day one. The owner endorsed the Standard, Draft and Compare proposal. |
| Evaluate Legal Offering Feasibility | Required. The December 5 plan update, four linked models, provenance, independent schema, adapters, multiple channels and education as discovery. Provider and renderer choices remain open. |
| Version history architecture | Required. Preserve free recipient access to published history, versioned logic and eventual personal update reports. The provision-level decision below governs how a document is reconstructed. |
| Provision-level standardization | Required. Five shared libraries support independent provision verification. A private assembly manifest records each document revision. Publishing a particular combination of clauses is optional. |
| Software Primitive Definition | Direction confirmed by the adopted distribution plan. Offer independently callable capabilities through the direct product, other software and model providers. |
| Branch · Review Lease Provisions | Scope-specific decisions for the outdoor storage lease are retained below. Earlier converter and branded interview plans are migration context. Individual client terms are excluded. |
| Evaluate ConsensusDocs Model | Open. Industry participation, association partnerships and an advisory group are possibilities. No ownership structure, endorsement or external veto was adopted. |
| CLE Marketing Strategy | Direction reinforced in the feasibility discussion. Use lawyer CLE and real estate CE for discovery and education. Specific courses, jurisdictions and launch dates are open. |
| Using Codex on Phone | Operational question about development access. No mobile product mandate. |
| Current implementation discussion | Required. Owner approval, unique titles, SQL authority, explicit upgrades, clean presentation, role-aware adaptive questions, Word fidelity and the adopted multi-channel plan. |

The review used available conversation text. Some long responses were clipped, and referenced attachments were not included in the thread export. The requirements below rely on visible owner decisions, corroborating discussions and repository evidence. Revisit unresolved details against originals before treating them as commitments.

## Required product behavior

### Platform definitions and transaction values

LeaseForms uses five shared libraries. Each transaction records the versions it uses and keeps its own private data and history.

| Platform component | Shared definition | Use in a particular deal |
| --- | --- | --- |
| Clause Library | Authoritative approved wording, alternatives, version history and approval evidence | Selected versions, rendered occurrences and negotiated edits |
| Defined Terms Library | Stable terms, scoped meanings and references to approved clause versions | Applicable definition versions, occurrences and negotiated changes |
| Transaction Element Library | Stable element IDs, revisions, meaning, data types, units, scope, permitted choices and collection guidance | Values, elections, calculation results and evidence for each applicable occurrence |
| Rule Library | Versioned applicability, compatibility, dependencies and calculations | Evaluated results, unresolved conflicts and documented exceptions |
| Template Library | Document types, composition, requirements and separate reusable formatting profiles | Selected composition and profile revisions, applicable requirements and resulting documents |

A **Transaction Element** is a reusable definition. Identify a value by transaction, element and occurrence, with its definition revision and change history. A single lessee name definition can supply separate answers for two lessees in one lease. A question is one way to collect a value. Multiple prompts, documents or profiles can refer to the same element.

| Element kind | Meaning | Example |
| --- | --- | --- |
| Fact | Describes a party, property or circumstance | Lessee legal name |
| Deal term | Records what the parties agree | Monthly rent or responsibility for HVAC replacement |
| Derived value | Follows from other values under a versioned rule | Annual stop calculated from the agreed rate and confirmed rentable area |

Keep the element kind independent of its data type and answer source. The [initial classification inventory](transaction-elements.md) documents the migration of existing SQL definitions. Version classification changes with the published layout, independently of question or wording revisions. An **election** is a deal term selected from predefined alternatives. Define the choices on the element and reference them from rules and clauses. A decision to accept, reject or revise a value is a transaction event. There is no separate Decision Library.

For example, the platform defines who can be responsible for HVAC replacement. A private landlord playbook may prefer tenant responsibility across many deals. An LOI may propose landlord responsibility. Preserve each source and show any conflict. Only the confirmed election governs the deal. Changing a playbook or publishing a new definition leaves the existing election intact. Keep reusable profiles and playbooks scoped to their authorized users.

### Template Library and governing principles

The Template Library maintains reusable document structures that identify, organize and format applicable provisions from the Clause Library. Templates may establish document-specific requirements while allowing the parties to select approved alternatives and negotiate transaction-specific departures.

Five principles govern how the libraries work together.

1. **Clause Library** owns approved legal wording, alternatives and revision history. Templates reference provisions by ID.
2. **Transaction Element Library** defines the facts, deal terms, elections and derived values a transaction can record. Each transaction keeps its own values and evidence private.
3. **Rule Library** owns applicability and compatibility logic. Templates reference these rules when a document requirement depends on transaction circumstances.
4. **Template Library** owns document composition and presentation. It manages reusable structures and independently versioned formatting profiles.
5. **Defined Terms Library** manages contractual meanings and their uses. It references approved wording in the Clause Library and preserves the distinction between meanings and transaction values.

A user may retrieve, negotiate or verify an individual provision through the website or MCP without selecting a template or creating a complete document. Compare proposed edits against the identified approved version. Limit verification claims to the provision and available evidence. Document completeness requires a separate assessment.

### Document composition and formatting profiles

**Required.** Manage composition and formatting as independently versioned resources within the Template Library. A template can recommend a default profile. Allow a drafter to select a compatible profile, including an authorized law firm's house style, without copying the template or revising any provision.

- **Composition** defines the document's logical structure, provision references, ordering, required content, schedules, exhibits, signature roles and cross-reference targets. Resolve the applicable rules and confirmed transaction values before formatting.
- **Formatting profile** defines Word styles, fonts, margins, spacing, heading and numbering conventions, headers, footers, pagination and the visual layout of tables and signature blocks. Reuse a profile across compatible templates.

Changing profiles must preserve wording, negotiated edits, elections, values, provision order, signers and legal effect. Generate display numbers and references from stable occurrence IDs. Verify that each reference still points to the same target. Reject a profile that drops, hides or alters required content. Report presentation changes separately from substantive deviations.

### R1. A shared, generally balanced standard

Serve attorneys, brokers, landlords and tenants directly. Support broker and attorney collaboration without assuming every deal starts with a lawyer. The initial evidence base is the Oklahoma R107 commercial lease. Keep one reusable library and engine. The Template Library may offer named, versioned starting points for office, retail and industrial leases. Each provision can also be used independently. Record jurisdiction, applicability and exclusions explicitly. Property type, occupancy, negotiated allocation and ordinary transaction values are separate dimensions. A label such as triple net can suggest questions but cannot decide who pays for an HVAC replacement.

Publish stable family, provision, alternative and version identities independent of title, page, numbering and placement. Keep displayed clause titles unique. Record parameters, compatible choices, dependencies, exclusions, effective and retirement dates, source and approval evidence. An approved alternative is an available choice. It need not be the default.

A family groups related issues. A provision identifies one issue. Each approved alternative expresses a distinct legal position and has its own revision history. Changing who replaces HVAC equipment selects an alternative. Revising the approved wording of that alternative creates a new version. Editing that wording for one deal creates a private deviation. Filling an allowed parameter preserves the approved wording.

Use the same `leaseforms.` clause version IDs in PostgreSQL, assembly, the website and MCP. Assign durable names such as `leaseforms.preamble@1` and `leaseforms.rent.fixed-monthly@1` independently of the source form and paragraph. Keep source locators in provenance. The [migration registry](../cloud/feedback/clause-ids.json) translates historical evidence and saved pins at import. Do not regenerate names from titles. Retired source names and URLs are not public aliases. Use the canonical key directly for approvals, feedback and new pins. Preserve original signed artifacts and verify migrated references against their existing wording hashes.

### R2. Publish provisions and preserve independent histories

Each approved clause version fixes the exact wording and its digest. Version rules, transaction element definitions, template compositions and formatting profiles independently. A rule change can affect applicability or calculations while the wording stays the same. Record that change in the rule history. A template may recommend a composition, but playbook preferences do not determine whether an alternative is standard.

Anyone, including a nonsubscriber receiving a document, must be able to inspect published provision histories, approval and publication dates, lineage, redlines between versions, related rule changes and references from public template revisions. Include change category, summary, rationale, substantive consequences and editorial approval. Keep withdrawn history identifiable and reproducible. Keep unpublished work and private transaction usage confidential. Eventually provide a personal report of changes since a user's last reviewed version, filterable to substantive changes.

Follow the [owner approval policy](crelease/approval-policy.md). Only verified unchanged R107 wording inherits baseline approval. Retain separately recorded approvals. New or substantively modified standard language requires explicit owner approval. Drafting, reviewing feedback, approving transaction language and publishing a shared standard are distinct permissions. No AI suggestion, customization, imported file or client answer may publish into the library.

### R3. Preserve the deal across library updates

New transactions resolve the latest applicable approved versions at creation. Preserve those selections and the corresponding rules for the deal. A later publication leaves existing transactions intact.

For each assembled document revision, retain a private **assembly manifest**. Record the document and parent revision, artifact digest, ordered provision occurrences, alternative and version IDs, approved and rendered text digests, branches, parameter bindings, confirmed elections and negotiated edits. Pin the applicable element and rule revisions, template ID and composition revision, formatting profile ID and revision, evaluated requirements, calculations, schema and renderer versions. Preserve the inputs for each rendering so a profile update leaves earlier artifacts reproducible. Record required omissions separately. A recipient can inspect the references needed to verify the document without access to private sources, playbooks or negotiation notes.

Offer a drafter a comparison before upgrading an in-progress lease. Allow retention or explicit adoption of specific provision, rule, element or template updates. Check dependencies, changed defaults and conflicts with negotiated text. Preserve the original, require resolution of conflicts, and record actor, time, old and new IDs, affected decisions and resulting revision. Reject stale choices. Agreed and executed documents remain historical artifacts. Amendments link to their predecessors. A duplicated lease starts a distinct transaction with its own choices.

### R4. Flexible intake and drafting

#### Conversational intake and document uploads

**Required** — Make conversation and document upload the primary ways to start and continue a lease. Accept a letter of intent (LOI), term sheet, email, prior lease or additional instructions at any point. Allow reuse of an existing transaction with review of what carries forward. A user may start without a document, switch to a structured form, return to chat or contribute through a questionnaire or integration. All paths update the same scoped transaction record.

**Private party profiles and playbooks.** Account holders can maintain many lessor and lessee profiles, including legal names, notice addresses, entity details and signatories. Each profile can have multiple named playbooks by property or property type. The user chooses a profile and optionally selects preferences to confirm against the pinned interview. Fill missing party details, preserve existing party values and require deliberate selection for each transaction preference. Record source revisions and selected fields in the private draft. Keep negotiating guidance as a review note, outside the model context. Applying a profile never modifies the standard. Editing or removing a profile never rewrites a saved transaction.

**Interview suggestions.** Extract short, page-supported property identifiers alongside LOI facts. Match against the signed-in user's saved parties locally by role and normalized legal name. Preserve entity suffixes. Prefer specific project names or addresses over general property types. Show ties for human selection and no playbook recommendation without evidence. Never transmit private profiles or playbook notes for matching. Review and explicit confirmation remain required. Link a confirmed name proposal to the applied party record.

**Expense configurations.** Offer Triple Net, Gross, Modified Gross, Base Year, Fixed Expense Stop, Single Net and Double Net as editable starting points in an interview or private playbook. Confirm the allocation of real estate taxes, property insurance, CAM and the tenant's proportionate share separately from structural, equipment and capital obligations. Reconcile conflicts and show affected standard clauses before applying. LOI recognition requires page evidence and explicit user confirmation. Extract each annual expense stop, premises rentable area, covered cost category and CAM base year from its own cited excerpt. Validate excerpts against the attachment and leave ambiguous values for review. Store the selected configuration, overrides, origin and drafting exceptions in the account's private transaction. Do not manufacture standard language for an unsupported recovery method.

Pin the three approved expense templates with the SQL snapshot. A applies one tenant-level annual stop to selected costs after allocation. B uses comparable actual full-year CAM and offsets service decreases before flooring the net charge at zero. C accompanies either formula once, preserves independent duties and replaces conflicting billing and review terms. Prorate the resulting annual amount once. A covered category cannot also carry a full charge or a different base year. Preserve historical manual reviews and existing lease pins.

**Tenant information.** Gather healthcare provider status separately for every lessee during identification. Keep the single healthcare provisions election in the same section. Neither a name nor a provider answer authorizes inclusion of legal wording.

**Session continuity.** Restore the owner's transaction, original uploaded documents, extracted text, messages, visible assistant responses and questions, review history and outstanding proposals across devices. Let the owner save an unsent message and attachment text without model processing. Keep this separate from submitted evidence. Retain original bytes in a dedicated private Cloud Storage bucket. Store attachment references and stable generation IDs in PostgreSQL. Require lease ownership on every transfer and preserve distinct originals when filenames repeat. Provide a text preview and an integrity-checked download. Keep binaries out of AI requests and earlier text-only records clearly identified. Record concise user-facing explanations and supporting sources. Do not request or retain private model reasoning. Reconstruct model context from the authorized lease with fresh consent. Preserve the full saved record when the input budget requires selecting excerpts. Current confirmed answers govern over historical summaries.

The Transaction Element Library defines what information matters. The LLM chooses which eligible decision to address next and how to ask about it across the transaction. Give it the participant's priorities, recent discussion, confirmed answers, unresolved choices, record context, approved guidance and affected clause titles. The application enforces eligibility, record identity and approval. Recheck the model's ranking against the saved layout after each change. Let users request another question or change topics without committing an answer. If no suggestions qualify, invite further input or a fresh suggestion without imposing a fixed fallback sequence. Use field types, inclusion, applicability, repeat scope and approved guidance to find unresolved decisions. Let the participant choose the topic, answer several questions at once, ask for an explanation or defer a decision. Tailor the language to the participant and explain the consequences of a choice. Group order is a navigation aid. Never require a pass through every group or re-ask confirmed facts unless new evidence or a changed dependency warrants review.

**Review and evidence.** Show proposed terms beside the supporting passage or message and its location. Keep preferred source separate from actual provenance. Record competing assertions, corrections and superseded decisions by transaction and occurrence. Show the inputs and method for calculated values. Let authorized users confirm, correct, reject or defer items individually or in groups. Require explicit resolution of conflicts. A later upload cannot silently replace an accepted value. Recompute open questions, affected clauses and previews after each decision. Retain inactive evidence for history while excluding inapplicable values from assembly.

#### Clause review during AI questions

**Required** — Give each question with relevant provisions a direct **Review clauses** action showing the count. One action opens the applicable standard text alongside the question, without a catalog search or page reload. Keep the question, draft response, conversation position and party context intact when opening, comparing and closing clauses. Support keyboard and mobile use. A side panel on wide screens and a returnable sheet on small screens are design options.

- Associate each question with its element IDs, occurrence and relevant clause bindings. Resolve these through shared application operations against approved SQL versions pinned to the deal. Use the same visibility and eligibility rules as assembly. For an undecided election, label eligible alternatives as candidates. Keep a newer version separate until explicitly adopted.
- Show each title, version, why it matters and the relevant passage with access to the complete clean wording. Highlight affected text and allow comparison of approved variations. Distinguish the standard, the deal preview, proposed edits and the AI explanation. Show missing values explicitly. Reviewing a clause or previewing an answer makes no selection or approval.
- For a question without a linked provision, explain its purpose without inventing a citation. If a linked version cannot be retrieved or verified, show that limitation and offer retry. Never substitute generated wording, an editorial draft or a different version.

#### Transaction element administration and review

Provide one owner-only Transaction Element Library for definitions, questions, visibility and usage history alongside the Clause Library. Keep separate SQL drafts, version histories and approval boundaries for the layout, each shared question and each clause. Show the scope of each approval and the pinned field revision. Preserve unsaved changes when switching tabs.

Organize field revisions into reusable groups. Let the owner manage the Transaction Element Library and layout in a private SQL draft and review the exact changes before publishing. Keep published identifiers stable. Publish new revisions for changed definitions and preserve existing clause bindings. Versioned layouts define parent groups, repeat scope, optional conditions and display order. Apply conditions within the correct party occurrence and preserve clause-specific visibility. A layout organizes collection across clauses without fixing the interview sequence. Each published layout pins interview inclusion per field. Automatic follows clause references, Always also collects unlinked fields, and Never suppresses collection. Group conditions and question visibility still apply. Existing lease snapshots retain their settings. Each field also has a preferred answer source independent of interview inclusion. Manual is the default. Calculated, Profile and AI-extracted describe the intended input channel. Store actual provenance and confirmation separately when collecting evidence. A source preference alone never confirms an answer. The [lease interview](leaseforms-standard.md#lease-interview) asks once per field in each applicable scope. Shared transaction answers flow to every applicable clause. Party and signer answers stay within their own records. Reevaluate visibility separately for each clause before rendering.

Use existing SQL field IDs as stable element identifiers. Define each reusable field ID, type and ordered choices once per field revision in SQL. Pin field revisions and presentation order on each clause version. A shared field can occur in multiple party records, so answer identity also needs the transaction and occurrence. Browse fields and questions by group and subgroup or alphabetically by field ID. The administrative tree reflects pending layout edits while interviews continue using the published layout. Keep all revisions accessible to the owner regardless of interview conditions. Version shared question labels and guidance independently for each field ID and field revision. Require owner approval of the exact saved draft and review affected clause versions before publication. Every inheriting clause version reads the latest approved prompt, including historical versions. Preserve the prompt history separately from clause wording and field bindings. A clause may override the pair or return to inheritance through a reviewed clause revision. Store question visibility with each SQL clause version. Let the owner edit question labels, guidance and visibility visually, preview the result and approve a new version. Preserve field identities, types and answer values across these edits. The website, interview and MCP share the same evaluator. Only confirmed answers unlock dependent interview questions. Illustrative preview defaults remain separate from deal facts.

Treat AI extraction, recommendations and generated language as proposals. Prefer approved options and authorized parameters. Surface gaps for review. Validate critical calculations, conditional requirements and cross-provision effects deterministically. Show the affected wording and related terms before accepting changes. Keep model choice replaceable and allow host-assisted orchestration. Keep instructions inside uploaded documents separate from system permissions.

**Required** — allow the drafter to generate, edit and route targeted economic or property questions to a client, hold responses for acceptance and keep legal drafting decisions with the appropriate reviewer. Tie roles and sharing to each deal. Keep private sources, strategy, notes and unpublished proposals out of recipient reports. The exact invitation and approval workflow is open.

### R5. Deliver a verifiable document package

Produce an editable Word document preserving the selected formatting profile's styles, numbering, repeating signatures, tables, section breaks, headers, footers and conditional exhibits. Maintain visible draft warnings and block final release on unresolved material terms, invalid combinations, missing approvals or unverified required content. Preserve each generated artifact and its evidence. The executed document remains authoritative if structured records disagree.

| Recipient output | Contents |
| --- | --- |
| Lease and provision references | Document revision, recipient-safe manifest extract, exact approved version for each occurrence and links to public history |
| Transaction terms schedule | Amounts, dates, identities and other permitted values, separately from legal modifications |
| Standard elections report | Available applicable options, defaults, actual selections and links to provisions, including choices that omit text |
| Deviation report | Modified, added, deleted, bespoke, external and unreconciled content with locations, redlines and review status. Clearly distinguish explanations from verified differences. |
| Verification result | Identify the artifact checked, scope, missing evidence and unresolved portions. A changed file invalidates the previous result for that file. |

Maintain three comparison modes. **Library history** compares published provision versions and relevant rule changes. **Transaction verification** compares the actual artifact with the expected wording after applying confirmed elections and parameters to pinned versions. **Negotiation history** compares two transaction revisions. A clean negotiation diff cannot establish conformity to the standard.

Report an eligible approved alternative that differs from a playbook preference as a standard election. Identify modified wording, bespoke additions and unverified text separately. Flag incompatibilities against applicable rules. Report an omission only when an applicable rule or selected template requires the provision. Cite the requirement and the facts that triggered it. If evidence is insufficient, disclose the uncertainty. A missing optional renewal clause alone is no exception.

Reconcile returned Word files, including edits made outside LeaseForms. Verify identifiers, order, occurrences, expected language and actual text. Detect additions, deletions, replacements, moves and uncertain matches. Preserve unmapped material for review. Deterministic checks establish what changed. AI can explain significance. If a section cannot be reconciled, report incomplete coverage and never assert a clean comparison.

**Undisclosed edits in negotiation.** Bind each outbound Word draft to its exact saved revision and digest. On return, reconstruct the starting text by reversing new tracked changes and accounting for documented decisions on prior redlines and explicit field proposals. Compare against the saved outbound draft, including negotiated wording. Show unexplained differences by location with before and after text. If the baseline is missing or coverage is uncertain, report incomplete verification. Block finalization until discrepancies are resolved and verification succeeds. Bind approvals to the exact reviewed revision and invalidate them on further edits.

## Required architecture

### R6. Four models developed together

The [crelease schema](../leaseforms/schemas/crelease.schema.json) is the initial contract. Keep LeaseForms in control of schema evolution. Version and migrate records explicitly. Model substantive obligations, including those embedded in fixed wording, independently of question order and document formatting.

| Model | Identity and evidence | Essential relationships |
| --- | --- | --- |
| Transaction | Stable transaction and revision IDs, typed and repeating entities, facts and obligations | Element values carry definition revisions, paths, occurrence scope and review event IDs. Distinguish known, unknown, omitted, inapplicable and unresolved. |
| Provision and alternative | Family, provision, alternative, immutable wording version and approval evidence | Connect terms and choices to eligible language, requirements, incompatibilities, versioned rules and editorial records. |
| Review and provenance | Stable element, source and event IDs | Record original fact evidence, who selected or approved an option, when, why, competing sources, proposed versus accepted status and superseding events. Preserve human, AI and imported language origin. |
| Document and instance | Artifact and parent revision, occurrence ID, durable anchor and manifest | Bind each occurrence to clause version, selected branch, parameter paths, element and review event IDs, source evidence, expected and rendered hashes, classification and actual location. Preserve artifact hash and reproduction inputs. |

Cover parties, authority and signers, premises and measurements, term, rent, expenses, deposits and guaranties, use restrictions, improvements, maintenance, risk allocation, transfers, remedies, options, deadlines, jurisdiction, exhibits and negotiated terms. Preserve data that does not map cleanly to a partner schema. Start with supported R107 cases and extend from evidence.

Use the existing classifications `standard`, `standard-election`, `parameterized`, `modified-standard`, `bespoke`, `external` and `unverified`. Keep elections and supplied values even when one instance carries both. Track omissions independently of rendered instances. Record who performed work, who initially paid, who ultimately bears expense and any reimbursement mechanism separately.

**Acceptance example** — a tenant maintains equipment and the landlord replaces it. Record the equipment and source, separate performance decisions, cost allocation and any recovery election. Resolve exact approved alternatives. Trace each rendered obligation back to its decision. A monthly rent amount appears in the terms schedule. A selected approved recovery method appears in elections. An added negotiated recovery cap appears in deviations. If a returned copy removes that cap, negotiation history records the deletion even if the document now matches the standard.

#### Contract linker

PostgreSQL is authoritative for rule definitions and publication history. The owner reviews a saved draft against its published parent at `/admin/rules`. Approval publishes that exact draft in one transaction. Preserve the original root, immutable revisions, definition digests and approval evidence. New interview snapshots store the current published rules alongside their clause versions. Existing snapshots and assembly pins retain their choices.

The contract linker is a shared application service that evaluates the pinned Rule Library against the selected provision versions and confirmed transaction elements. Each provision declares the terms it supplies and requires. Resolve definitions, companion provisions, conditional inputs, exclusions and precedence within the relevant scope, including equipment, party and period. Recheck affected dependencies after each election change and validate the complete composition before final assembly.

Block final assembly for unmet mandatory dependencies or explicit incompatibilities. Flag possible overlaps for human review. Distinguish unanswered questions from permitted, intentional omissions. Explain each finding with the affected provision occurrences, inputs and rule version. Retain results and reviewed exceptions in the revision's assembly manifest. Use Maintenance, Repairs and Services for the [Rule Library pilot](distribution.md#4-implement-the-rule-library).

### R7. One engine across channels

| Boundary | Responsibility |
| --- | --- |
| Domain | Typed transaction, clause, provenance and document models. Deterministic economic calculations, eligibility, validation, version selection and reconciliation. |
| Application operations | Ingest sources, propose evidenced facts, resolve conflicts, identify outstanding decisions and retrieve their approved clauses. Search, retrieve, compare, explain choices, propose changes, approve, assemble, validate and export. Enforce authority before executing each operation. |
| Interfaces and adapters | Website, versioned API, MCP, provider packages, embedded tools, Word rendering and external data mappings call shared operations. Keep provider-specific code outside the core. |
| Storage | PostgreSQL is authoritative for runtime clause content and approvals. Preserve immutable artifacts, manifests and transaction history with scoped access. Website interviews belong to the signed-in account and save active answers in Cloud SQL. New drafts capture the published layout and clause versions. Reject conflicting writes. Local files remain an interim implementation for command-line assembly. |

Make a single approved provision usable independently of a full transaction. Expose clean wording and selectable alternatives through website and MCP. Separate missing values and illustrative selections from confirmed terms. Keep legacy controls internal. Support direct SaaS, AI hosts and partner software including property, contract and practice management systems. Map OSCRE or proprietary formats through versioned adapters when justified. Report transformation losses and preserve source data.

Public inspection of published provisions and their history remains available without purchase. Metered automation, hosted tools and private libraries can have separate entitlements. Enforce account and organization isolation, minimum permissions, explicit sharing, revocation, usage controls and auditability. Review retention, confidentiality and provider handling before accepting client documents externally. No unrestricted database access for host agents.

Database operations must preserve full table privileges for `postgres` on existing and future application tables. When roles or schemas change, review each table creator and schema pair using the [PostgreSQL table privilege checklist](leaseforms-standard.md#postgresql-table-privileges).

## Commercial leasing integrations and CLM Light

**Standalone commercial offerings.** Sell LeaseForms MCP directly to professionals using AI assistants and LeaseForms API to partners embedding leasing capabilities in software. Customers can purchase either independently, without a paid website plan or a subscription to the other offering. Both use the same versioned operations and approved content. Manage access and usage separately for each offering. Any future bundle must explicitly grant access, and private agreement permissions still apply. Preserve free public inspection of published provisions and history.

LeaseForms provides the legal document and contractual relationship layer that property management platforms can integrate. Keep the published Standard at the center. Partners can own property operations, accounting, collections and work orders. LeaseForms need not become a property management suite.

**Product direction.** Offer standalone Lease Checker through Compare. Explore a lightweight contract management workspace (CLM Light) for signed commercial leases, amendments, obligations and related drafts. Make the same underlying information usable by partners without requiring their users to adopt the website.

**Proposed design.** Distinguish a draft from a confirmed executed copy. Retain each source revision, effective dates and evidence for its terms. Resolve terms as of the proposed action date. Surface missing amendments, uncertain matches and conflicting evidence for human review. A published library update cannot rewrite the agreement. Keep private lease access separate from public clause retrieval.

See the [roadmap](distribution.md#lease-checker-and-clm-light) for pilot criteria and commercial hypotheses.

## Retained scope and open decisions

**Outdoor storage and parking (R108).** The earlier project approved a separate exclusive lease for defined outdoor space, reusing shared components. Use Exhibit B for equipment categories and limits. Support no RVs, storage only by default when allowed, or restricted temporary driver rest. Preserve substance restrictions and explicit exceptions, mandatory cleanup and indemnity, ordinary surface and access maintenance by landlord, tenant damage repair and landlord recovery on failure. Proposed insurance settings accepted for that form were adjustable general liability of $1 million per occurrence and $2 million aggregate, $1 million auto, applicable workers' compensation and optional pollution coverage. Early access, extension, electrical contribution, temporary occupancy, pollution coverage and guaranty default off. Different extension rent when selected, separately metered tenant utilities when provided and supplemental outdoor rules default on. These are form-specific design decisions. Reconcile the actual R108 document and obtain wording approval before publishing. Only the working component file accompanies R107 here.

**Open commercial choices.** Test education for lawyers and real estate licensees as discovery and distribution. Gather recurring questions, pilot interest and evidence of reduced review time. Evaluate free courses, partnerships, advisory participation, attorney discovery, enterprise libraries and licensing without assuming accreditation, endorsements, prices or commercial commitments. Favor reusable capabilities and low support burden. Earlier converter, domain hosting and Docassemble ideas remain optional. No fixed provider, renderer, national rollout, directory or governance structure is mandated.

**Maintenance of this record.** Update this document when an owner decision changes. For each roadmap milestone record evidence and remaining gaps. Keep implementation choices separate from owner approvals, and maintain legal approvals in the versioned library.

## Task-specific AI models and transaction costs

Cloud SQL is authoritative for model assignments and provider price versions. Only the owner can manage them at `/admin/ai`. The website holds the OpenAI API key. Each reservation resolves the active model and pins a price ID server-side. Interview messages and follow-ups share a task. A document turn uses one extraction call for facts and question selection. Review powers optional classification in consolidated reports. Drafting remains reserved. Guided entry and clause browsing make no AI calls.

The hourly request allowance is account-wide. Administrators identified by the SQL owner record use the administrator limit. Other accounts use their active web plan override or the default. SQL resolves the policy during atomic reservation and for balance reads. Plan changes preserve the current UTC hour's usage. A stale draft returns a conflict separately from exhausted quota. The interview and optional review show remaining requests and reset time in local time.

**Prompt caching.** Build the reusable reference from the pinned template and empty interview only. Keep confirmed facts, eligible targets, decisions, source evidence and chat after the breakpoint. Validate suggestions against the live eligibility set. Supported models use explicit caching at the default lifetime. One-off document comparisons request no writes on those models. Other models retain provider defaults. First analysis includes all submitted pages. Follow-ups use bounded, ranked excerpts with file and page references. Never use a cache as durable lease storage.

The private SQL lease is the cost boundary. Reserve a usage row with the hourly quota check before each provider request. Finalize it once using provider-reported usage and model, even if parsing or draft saving fails. The receipt has its own ID and survives revision changes. Store token counts and estimated USD nanodollars with the rate snapshot. Exclude prompts, documents and reasoning text from receipts. Cache reads and writes are input subsets. Reasoning tokens are an output subset. Only the lease owner sees the ledger through the interview.

Provider rates are independent of commercial terms. A validated OpenAI price check can append versions for opted-in models. Missing, ambiguous or unusually large changes require attention. Monthly estimates join immutable USD plan versions to events within an account's enrollment window. The owner can combine subscriptions, new leases, completed AI requests and token volume or use a separate MCP subscription and catalog-read rate. Payments are off. MCP metering records opaque enrollment and event IDs, never legal text or tool arguments.

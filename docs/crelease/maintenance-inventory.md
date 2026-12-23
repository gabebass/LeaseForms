# Maintenance, Repairs and Services decision inventory

Owner review draft | 23 December 2026 | Code baseline `fa9e64c`

The original maintenance snapshot covers 43 approved records from five maintenance libraries and 13 released HVAC rules. SQL controls publication. Direct reimbursement is decided. Other classifications remain proposals. Existing lease pins, profile defaults and wording stay unchanged.

## Janitorial Services and Pest Control

Both topics reference the existing approved clause `leaseforms.janitorial-pest@1` (R107 P0180), in addition to the 43 records inventoried below. The transaction element `Party Responsible for Janitorial Services` assigns both duties together. The tenant retains the separate rubbish containment and disposal duty. Separate topic labels do not authorize separate elections. Review whether independent allocations are needed before changing the element or wording.

The four former Building services groups belong to Utilities and Telecommunications. Keep system repairs here and supply charges there.

## Owner decisions and remaining questions

1. **Direct reimbursement.** Keep three economic choices distinct in the inventory. Direct @1 spreads net cost over the remaining full months of the initial term. @2 uses GAAP useful life with payments limited to the initial term. @3 continues scheduled installments through effective renewals and extensions. **Owner decision.** Offer only C (root @3, current @5) for new selections. Retire A (@1) and B (@2) from active choices. Keep these records accessible as history. Pool recovery is a separate decision.
2. **Pool recovery.** Pool @1 uses an explicit month count. @2 uses GAAP useful life. Decide separately whether fixed months should be offered for new deals. A pool election needs an eligible pool and a compatible exclusion or exception.
3. **Service.** The approved service provision says semi-annual. Confirm the interview frequency before mapping conflicting source labels. Keep filter changes separate from the service contract.
4. **Scope.** Preserve unresolved watering cost, landscape repair and replacement scope, and responsibility for excluded shared feeds. An exclusion alone does not assign the other party a duty.

## Trace one HVAC decision at a time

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
<summary>hvac-filters@1</summary>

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

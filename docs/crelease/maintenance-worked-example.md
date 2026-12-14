# R107 maintenance and repairs through the four models

R107 uses the same maintenance section for both worked leases. Four `Landlord` or `Tenant` elections assign responsibility by property system. A separate property-type answer changes the scope of the tenant’s building-systems clause, and a separate HVAC election controls whether a preventive service contract is required. The two fictional scenarios below trace those decisions from the component export to review.

The [machine-readable examples](maintenance-examples.json) contain two legacy-source bundles conforming to the [crelease schema](../../leaseforms/schemas/crelease.schema.json). They include the exact projected clause text, source anchors, clause version candidates, obligation records, decision events, and branch outcomes. Paragraphs such as P0147 identify locations in the uploaded Word template.

## 1. Canonical transaction

**Single-tenant lease.** Select `Tenant` for interior, structure/roof/exterior, building systems, and landscape. Set `Is a Multi-Tenant Property` and `Include Lessee HVAC Service Agreement` to false. Tenant performs and pays for ordinary interior, structure, and systems maintenance, repair, and replacement. Tenant also performs and pays for ordinary landscape maintenance, including watering. The HVAC service contract is omitted. The filter duty and dirty-filter cost rules still apply.

**Multi-tenant lease.** Select `Tenant` for interior and building systems, `Landlord` for structure/roof/exterior and landscape. Set the property-type and HVAC service answers to true. Tenant performs and pays for interior work and covered systems work. Landlord performs and pays for structure work and ordinary landscape maintenance. Tenant still waters the landscape. The watering proviso assigns performance without independently specifying its cost, so the example leaves that cost field unresolved. The tenant undertaking for building systems expressly excludes certain landlord-provided shared feeder or bus pipes or lines. The exclusion alone does not establish who must perform or pay for that shared work.

The four exact component names and their effects are:

- `Party Responsible for Interior Repairs` selects P0116 for landlord or P0139 for tenant. The selected item and its lead-in supply three separately addressable obligations: maintain, repair, and replace.
- `Party Responsible for Roof and Exterior Repairs` selects P0120 or P0143. The set includes the foundation, base floor, exterior walls and roof, as well as the assigned party’s performance and cost.
- `Party Responsible for Electric Plumbing and HVAC` selects P0124 or P0147. The text covers more than the component name suggests, including gas, down spouts and specified sprinklers. P0124 always contains the shared-feed wording. P0147 contains it only when the multi-tenant flag is true.
- `Party Responsible for Lawn Maintenance` selects P0128 or P0151. The example models the specified lawn and landscaping maintenance and the watering assignment. Broader landscape repair or replacement remains a scope interpretation because the shared lead-ins describe all three acts and the landscape items focus on maintenance.

Both scenarios retain the tenant’s residual duties, smoke detector checks and battery changes, filter changes at least every three months, bulbs, and the neglect override. P0166 authorizes landlord intervention following tenant nonperformance and charges the repair cost as Additional Rent, payable within 30 days of the landlord’s statement. P0168 requires prompt written notice for landlord-assigned work and ties landlord performance and its liability limit to that scope. These terms derive from fixed text and remain visible in the model even when no interview answer supplies them.

## 2. Versioned clause family

Both examples use `r107.maintenance`. Each substantive fragment has a stable proposed variant ID and a source-captured version. Versions such as `r107.maintenance.systems-tenant-single@source-1` and `r107.maintenance.systems-tenant-multi@source-1` share the same family and originate at P0147. They differ because the multi-tenant variant includes the nested parenthetical. The lead-ins at P0113 and P0136 supply the actor, duties and expense language for their respective items. A complete clause comparison must retain that context. The assembly also pins both the source fingerprint and each projected text digest.

P0131 is an explicit four-way conjunction. It includes P0133 only after all four answers are `Tenant`. An unanswered or unresolved allocation should block an unattended generation decision. It cannot silently become an all-tenant election or be filled by inferring the other party from the absence of an item.

## 3. Decisions and provenance

Each fictional election stores the exact component name and export line, the supplied answer, the normalized value, the premises scope and a confirmation event. Confirmation here represents the parties’ assumed instruction for the example. Clause approval remains a distinct event.

In the multi-tenant bundle, the building-systems decision and the property-type decision both link to the three systems obligations and to instance `multi-p0147`. In the single-tenant bundle, those same inputs are linked, and the nested parenthetical is recorded as intentionally omitted. The single-tenant “None” instance cites all four allocation decisions. Fixed duties cite their source paragraphs and add no fictional interview elections.

The HVAC service agreement shows why source provenance matters. The component’s interview help describes **quarterly** maintenance. P0163 says **semi-annual** and gives 30 days from possession to provide a copy. The multi-tenant example projects the actual clause text and represents its interval as six months. It records the discrepancy as a blocking exception pending confirmation of the intended cadence. The dialog also hides the HVAC election for landlord-assigned systems, while P0161 tests only the boolean. A previously true hidden answer therefore requires a runtime fixture and an explicit review check during migration.

## 4. Rendered instances and review exceptions

### Single-tenant clause projection

- The landlord list contains P0133, beginning “None. All items in the Leased Premises or used in connection therewith shall be maintained, repaired, and replaced by Tenant pursuant to the terms of this Lease.”
- The tenant list contains P0139, P0143, P0147 and P0151. P0147 flows directly from “electrical and gas systems” to “heating, ventilation, and air conditioning systems” without the shared-feed parenthetical.
- The manifest records deliberate omission of the agreement at P0163. It still contains the actual filter language from P0158.
- Review the broad tenant allocation, including the roof and structural replacement obligation. No missing landlord item or HVAC contract is raised merely because the selected branches omit them.

### Multi-tenant clause projection

- The landlord list contains P0120 and P0128. P0128 states that “the Tenant shall be responsible for keeping the lawn and landscaping adequately watered.”
- The tenant list contains P0139 and P0147. Its systems parenthetical excludes “feeder or bus pipes or lines provided by Landlord to serve more than one tenant.” The manifest records the omission of P0133, the tenant roof item and the tenant landscape item.
- P0163 adds the preventive contract at the tenant’s cost, the acceptable-contractor requirement, copy deadline and potential landlord procurement as Additional Rent. Review the cadence discrepancy and confirm the equipment actually covered by the service contract, especially shared equipment and the effect of the residual clause.
- Review who performs and pays for the excluded feeder or bus infrastructure elsewhere in the lease. Preserve the express exclusion while that allocation is unresolved.

### Returned-text comparison

The machine-readable comparison probe simulates deletion of the shared-feed exclusion from the multi-tenant P0147 instance. Its observed text digest differs from the expected projection with the same confirmed elections. The manifest-style finding flags the deletion for review, even though the rest of the text still matches. In a published flow, a verified edit to an approved baseline would classify as `modified-standard`. These examples use captured source candidates, so the instances remain `unverified` and the probe reports a departure from the captured text.

The worked projections exercise R107’s text branches and omit formatting-dependent numbering and pagination. Actual HotDocs assembly, hidden-answer behavior, and approval of a published clause baseline remain open.

# crelease native maintenance slice

The maintenance section assembles from a native [versioned clause library](../../../leaseforms/clauses/maintenance/maintenance-library.json) and [assembly profile](../../../leaseforms/profiles/maintenance/maintenance-profile.json). The runtime takes confirmed maintenance decisions and premises type as input. It reads the library and profile at runtime. The original DOCX, HotDocs, and the migration inventory are source evidence outside that runtime path.

## Generated examples

- [Single-tenant preview](single-tenant.md) and [manifest](../../../tests/fixtures/crelease/single-tenant.manifest.json). All four groups are assigned to the tenant. The tenant systems wording omits the shared-feed parenthetical, and the HVAC service agreement is omitted.
- [Multi-tenant preview](multi-tenant.md) and [manifest](../../../tests/fixtures/crelease/multi-tenant.manifest.json). The landlord handles structure and landscape. The tenant handles interior and covered building systems. The systems clause includes the shared-feed exclusion, and the HVAC service agreement is included.
- [Returned multi-tenant draft](multi-tenant-returned.md) and [review report](../../../tests/fixtures/crelease/multi-tenant.review.json). The returned draft removes the shared-feed exclusion. Review raises a blocking `shared-feed-exclusion-deleted` finding at the `tenant-systems` slot. The report includes the expected clause version, the original property-type and systems elections, the removed text, and the exact before-and-after comparison.

The library holds 20 source-derived clause versions. The profile keeps the single- and multi-tenant systems variants in the same lease structure, with separate landlord and tenant lead-ins. The manifests pin the exact input, profile, library and output digests, and record which slots were selected or omitted. The owner approved the unchanged R107 wording under the [baseline policy](../approval-policy.md). The multi-tenant example also carries a release blocker for the semi-annual clause versus quarterly source guidance. Release approval is independent of whether a returned draft matches its baseline.

## Premises features

The [feature-aware input](../../../tests/fixtures/crelease/feature-aware.input.json) records what equipment serves the premises and where that information came from. An equipment schedule, site inspection or confirmed party instruction can supply the evidence. Each fact has a catalog ID and a status of `present`, `absent` or `unknown`. A missing entry is unknown. A present feature can record whether it serves only the premises or is shared. These facts supplement the responsibility elections. A confirmed overhead door and a confirmed tenant interior election together control whether the door is named in the tenant's interior allocation.

The [feature-aware preview](feature-aware.md) includes the fictional warehouse's confirmed loading docks, dock bumpers, overhead doors, electrical systems, HVAC and fire sprinkler heads. It skips named plumbing and in-rack sprinklers because they are recorded absent. The shared downspouts stay out of the automatic list and the [manifest](../../../tests/fixtures/crelease/feature-aware.manifest.json) raises a blocking allocation review. The existing multi-tenant shared-feed exclusion remains in the tenant systems variant. The source-derived interior and residual allocations still carry broad language. Omitting a named item from a list does not establish a negotiated exclusion from those clauses.

The [feature-aware profile](../../../leaseforms/profiles/maintenance/maintenance-feature-profile.json) defines the equipment catalog, the list parameters and the gates for feature-dependent clauses. Confirmed absence of HVAC suppresses the filter and service-contract clauses. An elected service contract without confirmed applicable HVAC raises a conflict. Unknown and shared features require review before final assembly. A feature's existence does not attest to its condition. The [draft clause variants](../../../leaseforms/clauses/maintenance/maintenance-feature-clauses.json) therefore omit the legacy operability acknowledgment from the smoke detector clause while preserving the maintenance duties.

Supply `transaction.premises.maintenanceFeatures` to select the feature-aware profile. The original examples continue to use the source-reproduction profile. The initial catalog covers the named specialty interior items, equipment systems and smoke detectors. Asset counts, serial numbers, per-asset assignments, and location and condition schedules are outside this first slice.

## Separate elections by feature

Select `transaction.maintenanceAllocationMode = "per-feature"` for the [per-feature profile](../../../leaseforms/profiles/maintenance/maintenance-actions-profile.json). Each confirmed, individually applicable feature requires three distinct confirmed decisions, using paths such as `maintenance.features.hvac.maintain`, `maintenance.features.hvac.repair` and `maintenance.features.hvac.replace`. Each action can select either party. The [per-feature clause records](../../../leaseforms/clauses/maintenance/maintenance-action-clauses.json) assign the performer and cost to the elected party. A cost split or reimbursement arrangement requires additional drafting and model fields.

The [HVAC example](hvac-split.md) assigns routine maintenance and repairs to the tenant and necessary replacement to the landlord. The specific equipment allocation takes precedence over the general and residual clauses. The separate tenant filter and neglect provisions still apply. The shared-feed boundary remains in the multi-tenant section. Unconfirmed or shared equipment follows the feature review gates. The [input](../../../tests/fixtures/crelease/hvac-split.input.json) provides an evidence reference for each election, and the [manifest](../../../tests/fixtures/crelease/hvac-split.manifest.json) ties each rendered action to its decision. The example uses draft language and fictional elections.

## Capital replacement funding and recovery

The [four HVAC replacement examples](capital-replacement/examples.md) use `maintenanceAllocationMode = "per-feature-with-recovery"` to separate the replacement performer, invoice payer and recovery method. The [capital recovery profile](../../../leaseforms/profiles/maintenance/maintenance-capital-recovery-profile.json) selects one recovery route per feature from the [versioned recovery clauses](../../../leaseforms/clauses/maintenance/maintenance-capital-recovery-clauses.json). Both recovery routes use equal monthly installments over the replacement item's estimated useful life determined in accordance with GAAP. Direct reimbursement v3 covers installments attributable to full months within the Term, including any renewal or extension that takes effect. Pool recovery covers the tenant's allocable share of installments attributable to full months within the lease term. The lease term controls the collection window. Expiration or earlier termination leaves the amortization period intact and carries no acceleration. The clauses apply to net eligible cost without interest. Actual invoice scheduling and the rest of the expense section are outside this slice.

CAM is the pool for costs defined as common area maintenance. An Operating Expenses provision may be broader and may incorporate CAM if the lease says so. This model keeps the pools distinct and requires explicit eligibility for the selected route. R107 excludes expenses that would be capitalized from CAM at P0091. Routing a capital item to an excluded CAM pool, or to a pool that incorporates that exclusion, raises `cam-capital-exclusion-conflict` unless that pool has an express, evidenced exception for the feature. A separate Operating Expenses pool uses its own policy. The working example uses a limited HVAC exception there and retains the general CAM exclusion. Review the actual expense provision and exception together before approval.

## Bespoke equipment replacement

The [bespoke HVAC draft](capital-replacement/bespoke-hvac-split.md) keeps routine maintenance and repairs with the tenant. A separate deal-specific clause assigns the first $5,000 of documented net replacement cost to the landlord and the excess to the tenant. The [deal input](../../../tests/fixtures/crelease/capital-replacement/bespoke-hvac-split.input.json) stores that wording in `bespokeClauses` with the equipment replacement path, premises scope, drafter, and evidence. For the same feature, the assembler accepts either this bespoke clause or a standard replacement election. The clause is identified as `bespoke` in the [manifest](../../../tests/fixtures/crelease/capital-replacement/bespoke-hvac-split.manifest.json) and has no standard clause version ID.

The [review report](../../../tests/fixtures/crelease/capital-replacement/bespoke-hvac-split.review.json) flags approval as pending even when the returned text matches the original draft. A reviewer can record approval with the commands below after reviewing the text. Approval is tied to the exact draft inputs. Editing the draft makes its approval stale. Approving bespoke wording clears its own release blocker. Ordinary clause and profile approvals still follow their existing rules. The CLI records the reviewer and approval reference supplied by the operator.

```powershell
$fixture = "tests/fixtures/crelease/capital-replacement/bespoke-hvac-split.input.json"
$out = Join-Path ([System.IO.Path]::GetTempPath()) ("crelease-bespoke-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $out | Out-Null
python -m leaseforms.assembly.maintenance assemble "$fixture" "$out/draft.md" "$out/draft.manifest.json"
python -m leaseforms.assembly.maintenance review "$out/draft.manifest.json" "$out/draft.md" "$out/review.json"
# After the owner approves the exact draft, record the owner decision and evidence reference.
python -m leaseforms.assembly.maintenance approve-bespoke "$fixture" hvac-replacement-split "$out/approved.input.json" --reviewer "owner" --evidence "approval-reference"
python -m leaseforms.assembly.maintenance assemble "$out/approved.input.json" "$out/approved.md" "$out/approved.manifest.json"
```

## Bespoke placement and clause replacement

Start with the manifest from a preview and identify the `slotId` where the wording belongs. Add a record to the input's `bespokeClauses` with its text, drafter, evidence reference, and a `scopeId` equal to the lease or premises ID. Use a `placement` object with that `slotId` and one of these positions:

- `before` or `after` inserts wording next to a selected standard clause. The standard clause stays in the draft.
- `replace` substitutes the wording for a selected standard clause. Set `replacesClauseVersionId` to the exact selected version from the manifest. A different version or an omitted anchor requires a placement decision before the draft can assemble.

The [placement example](bespoke-placement-preview.md) inserts a maintenance-contact clause and replaces the repair-notice clause. Its [input](../../../tests/fixtures/crelease/bespoke-placement.input.json) shows both placements. The [manifest](../../../tests/fixtures/crelease/bespoke-placement.manifest.json) preserves the displaced version and text, and the [review report](../../../tests/fixtures/crelease/bespoke-placement.review.json) lists each bespoke clause for approval. If a returned draft moves the clause to another position, review flags the change. A change to the placement in the deal input makes the recorded approval stale.

Placement works with selected slots in the maintenance, CAM, and combined CAM and Operating Expenses previews. Expense previews with bespoke wording include stable clause markers and can use the same `review` and `approve-bespoke` commands. Use the `targetPath` workflow above for a bespoke equipment replacement that leaves the feature's separate maintenance and repair duties in place.

## Standalone bespoke provisions

The [staging-yard draft](bespoke-staging-yard-preview.md) puts a deal-specific access provision at the end of the preview under **Additional Provisions**. It uses a section destination rather than a clause slot, and the manifest records it as bespoke without a clause family or standard version.

- **Placement needed.** The [undecided input](../../../tests/fixtures/crelease/bespoke-staging-yard/undecided.input.json) uses `"placement": {"position": "undecided"}`. The wording appears in the [review queue](../../../tests/fixtures/crelease/bespoke-staging-yard/undecided.review.json), and final assembly is blocked until a location is selected.
- **Placed and awaiting approval.** The [placed input](../../../tests/fixtures/crelease/bespoke-staging-yard/placed.input.json) uses `"placement": {"position": "section", "sectionId": "additional-provisions"}`. Its `effects` list describes how the bespoke wording supplements the existing repair-notice clause. For each effect, record the affected `slotId` and exact `clauseVersionId`, a `relationship` of `supplements`, `limits`, or `overrides`, and a short `description`. An empty list means the provision stands on its own. The [pending review](../../../tests/fixtures/crelease/bespoke-staging-yard/placed.review.json) shows the wording, section destination, effect description, and affected clause text together.
- **Approved.** The [fictional sign-off](../../../tests/fixtures/crelease/bespoke-staging-yard/approved.input.json) uses the same `approve-bespoke` command with clause ID `temporary-staging-yard`. The [approved manifest](../../../tests/fixtures/crelease/bespoke-staging-yard/approved.manifest.json) records the reviewer and the exact draft reviewed. Changing the wording, placement, or effect makes that sign-off stale. A returned draft that changes the affected clause or section also raises a review finding. Other release checks continue to apply.

## Common-area cost eligibility

The [three CAM examples](cam/examples.md) separate building occupancy from shared-cost participation and billing. A confirmed absence of shared costs omits CAM. Confirmed shared costs may be billed at a confirmed fixed share or included in Base Rent. Missing or contradictory elections produce an unresolved outcome instead of a silent omission. The [native clause records](../../../leaseforms/clauses/common-area-costs/cam-library.json) hold the separately billed and Base Rent variants. The [CAM profile](../../../leaseforms/profiles/common-area-costs/cam-profile.json) maps each billing outcome to its clause version. They are draft records for the CAM billing rule. The broader allowed-expense, audit and reconciliation provisions remain outside this slice.

A CAM capital-cost exception addresses cost eligibility. It cannot activate separate CAM on its own. A capital recovery election directed to CAM also requires an active separate CAM charge. Building-specific Operating Expenses keep their own eligibility and allocation decisions.

## CAM and building Operating Expenses together

The [combined example](combined-expenses/cam-and-operating.md) uses one lease transaction with two separate elections and expense pools. The CAM election assigns 20% of specified shared park costs. The Operating Expenses election assigns 25% of eligible building utilities, property insurance and real estate taxes using 10,000 rentable square feet divided by 40,000. Each clause has its own version, evidence and allocation in the [manifest](../../../tests/fixtures/crelease/combined-expenses/cam-and-operating.manifest.json). Changing the CAM treatment to Base Rent leaves the independent building-expense election available.

The [Operating Expenses clause](../../../leaseforms/clauses/operating-expenses/operating-expense-library.json) excludes common-area costs, Base Rent inclusions and costs otherwise billed to or directly paid by the tenant. The [Operating Expenses profile](../../../leaseforms/profiles/operating-expenses/operating-expense-profile.json) pins its library and recovery rule version. The model flags any common-area item submitted to the building pool. A mixed invoice must be allocated and documented before billing the eligible portion under each provision. This slice validates the lease election and renders the language. Actual invoice allocation and reconciliation remain outside it.

## Reproduce the previews and review

Run these commands from the project directory with Python 3. The [test fixtures](../../../tests/fixtures/crelease/) hold the JSON inputs and expected outputs. The commands write fresh results to a temporary directory.

```powershell
$dir = "docs/crelease/maintenance-native"
$fixtures = "tests/fixtures/crelease"
$out = Join-Path ([System.IO.Path]::GetTempPath()) ("crelease-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $out | Out-Null
python -m leaseforms.assembly.maintenance assemble "$fixtures/single-tenant.input.json" "$out/single-tenant.md" "$out/single-tenant.manifest.json"
python -m leaseforms.assembly.maintenance assemble "$fixtures/multi-tenant.input.json" "$out/multi-tenant.md" "$out/multi-tenant.manifest.json"
python -m leaseforms.assembly.maintenance assemble "$fixtures/feature-aware.input.json" "$out/feature-aware.md" "$out/feature-aware.manifest.json"
python -m leaseforms.assembly.maintenance assemble "$fixtures/hvac-split.input.json" "$out/hvac-split.md" "$out/hvac-split.manifest.json"
python -m leaseforms.assembly.maintenance assemble "$fixtures/capital-replacement/operating-expenses.input.json" "$out/operating-expenses.md" "$out/operating-expenses.manifest.json"
python -m leaseforms.assembly.maintenance assemble-cam "$fixtures/cam/shared-park.input.json" "$out/shared-park.md" "$out/shared-park.manifest.json"
python -m leaseforms.assembly.maintenance assemble-expenses "$fixtures/combined-expenses/cam-and-operating.input.json" "$out/cam-and-operating.md" "$out/cam-and-operating.manifest.json"
python -m leaseforms.assembly.maintenance review "$out/multi-tenant.manifest.json" "$dir/multi-tenant-returned.md" "$out/multi-tenant.review.json"
Write-Output $out
python -m unittest discover -s tests -v
```

The demo renders anchored Markdown. HTML comments mark the stable clause slots. Review compares returned Markdown against the original trusted manifest and profile, using exact text within each slot. It can identify absent, unexpected, edited or reordered clauses. A missing or damaged marker needs alignment before comparison. The review report records blocking findings without changing the returned draft.

For a future approved release, publish each edited text under a new version ID, attach approval evidence and the approved text digest, and pin the version in a separately approved profile. Final assembly rejects unapproved versions, unapproved profiles and any selected blocking rule. DOCX rendering and review of returned Word files can be added as adapters to these same library and manifest contracts.

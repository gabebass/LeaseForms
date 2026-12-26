# LeaseForms project handoff

Standing owner instruction · On explicit approval of exact Standard clause wording, follow the [drafting skill publication procedure](.agents/skills/leaseforms-library-review/references/publication.md) through deployment and fresh live SQL verification in the same session unless the owner limits or defers release.

Local test setup · [Python tests](README.md#python-tests) now run with `npm run test:python` using a dedicated virtual environment and disposable SQL with the approved expense and CAM release. All 79 Python and 53 Node tests passed in the [first automated production run](https://github.com/gabebass/LeaseForms/actions/runs/52004022115). Cloud Run and Vercel both verified commit 166c7fd.

Production · 26 December 2026 · [Library Development](https://leaseforms.vercel.app/admin/development) includes Production Synchronization. Independent SQL readback verified all 40 release files (54 versions) and three companion revisions. All 162 earlier rows retained, 219 total. [Owner Decision Register](https://leaseforms.vercel.app/admin/decisions) contains 80 records including DEC-PUBLISH-2026-12-26. See the [deployment runbook](docs/production.md) and the [latest production runs](https://github.com/gabebass/LeaseForms/actions/workflows/production.yml) for current rollout status. No assembly migration.

## Resume here

**Approved Clause Library principles.** Use [common wording and responsibility based on causation](docs/architecture.md#guiding-principle) across families. Ordinary negligence is the sole standard for prospective general Landlord liability. Preserve historical renders. No negligence election.

**Owner decisions.** Omit both the general consequential damages waiver (DEC-CONSEQUENTIAL) and the general exclusion of lost profits for either party (DEC-LOST-PROFITS). **[Next review: Surrender and lost profits](docs/crelease/landlord-liability-review.md#next-review).** Review R107 P0461, `leaseforms.surrender-holdover.surrender-of-premises@1`. Decide whether to retain the express reference to Landlord's lost profits after failed restoration or surrender. Separate succeeding-tenant claims and check overlap with holdover payments. Loss of use and business interruption remain open. The owner omitted the Required Work damages cap and both limitations of recourse from the standard Clause Library. Preserve historical pins and check bundled notice and remedies clauses before new assembly.

[General Limitation of Landlord’s Liability](cloud/feedback/landlord-liability-release.sql), [Breach](cloud/feedback/breach-release.sql) and [Event of Default](cloud/feedback/event-of-default-release.sql) draft 1 are approved as written as the sole standards. Fourteen targeted Node tests passed locally. Property remains a draft. Reconcile security and enforcement waivers. Published to SQL. Assembly integration remains pending.

Use the [LeaseForms Library Drafting and Review skill](.agents/skills/leaseforms-library-review/SKILL.md) for every library change. The [review requirement](docs/architecture.md#library-drafting-and-review) and [six milestones](docs/distribution.md#library-drafting-and-review-milestones) are adopted.

**Maintenance retrospective complete, implementation open.** [Findings](docs/crelease/maintenance-retrospective.md) cover 11 topics across five libraries. Verified live SQL read-only twice. The earlier inventory found 44 relevant versions covering 29 of 52 mapped roots and 13 HVAC rules. That snapshot predates the December 26 rollout. Definition drafts and applicability now exist in SQL. Local releases cover all 52 roots. 18 Node and 30 Python tests passed. No production change or legal edit.

After the liability review, resume **Time Is of the Essence** under General Provisions → Deadlines. Apply the skill to the [roadmap](docs/distribution.md#computation-of-time) and approved SQL records. Complete the libraries family by family before resuming generation or existing-document migration.

1. Review the existing Time Is of the Essence sentence in `leaseforms.miscellaneous.deadlines@1` as a standalone provision. [Computation of Time draft 2](cloud/feedback/computation-of-time-release.sql) is approved as the sole standard provision. Preserve historical pins and keep day definitions, computation, grace periods and cure distinct. Published to SQL. Assembly integration remains pending.
2. Offer [three landscaping alternatives](docs/crelease/maintenance-inventory.md#landscaping-repair-and-replacement) separately for repair and replacement. Exact wording and implementation remain pending. Individual questions apply only to tenant-exclusive areas. Irrigation charges follow Building Services unless an exception applies.
3. Verify twice-yearly HVAC interview guidance and template coverage. Legacy generation profiles still flag the quarterly source conflict. Keep generation deferred.
4. Record decisions and evidence for each of the five libraries. Verify normal, conflicting, incomplete and exceptional cases before closing a topic. Obtain explicit approval for substantive wording changes under the [approval policy](docs/crelease/approval-policy.md).

## Decisions and constraints

The [three lease offerings](docs/architecture.md#commercial-lease-offerings) share one structured agreement. Apply the [library requirements](docs/architecture.md#library-requirements-for-all-offerings) now across all families, starting with a retrospective Maintenance review. Capture permanent elections, scoped allocations, classification, publication eligibility, dependencies, placement and gaps. Design departures now. The [phased roadmap](docs/distribution.md#phased-milestones-and-acceptance-checks) defers assembly, operative tables, playbooks, the full Agreement Review and Validation Engine, edition approval and archive publication. No defaults or new legal wording approved by this planning decision.

The owner approved [HVAC filter revision 2](docs/crelease/maintenance-inventory.md#hvac-filter-duty) as written. No standard or default fixed interval applies. Fixed intervals require separate negotiation. Fourteen targeted tests passed locally. The [operator release](cloud/feedback/hvac-neglect-release.mjs) was published on 26 December 2026. The separate twice-yearly service agreement remains unchanged.

The [inventory](docs/crelease/maintenance-inventory.md) records the approved definitions and optional requirements. Repair and Replacement are independent of cost. Qualifying refurbished or reconditioned items and components must meet the comparison against original specifications when new.

Landlord performs Maintenance, Repair and Replacement of Shared Building Systems and pays providers initially. Review recovery separately for each duty and for capitalized Repair. Ordinary recovery never charges one tenant the entire shared cost directly. The approved [tenant damage exception](docs/crelease/maintenance-inventory.md#priority-of-tenant-caused-damage) overrides ordinary limits for attributable fault-based expenses, with documentation and a 30-day payment deadline.

Do not ask for or assign provision defaults during library buildout. Defer them to playbooks across all families.

- Direct reimbursement C is the only active choice. Use GAAP useful life through effective renewals and extensions. A and B remain historical.
- The owner chose GAAP useful life only for expense pools and twice-yearly tenant HVAC service independent of filters. The 26 December backend includes fixed-month retirement. Six catalog and seven Standard tests passed. Nine approved records matched the inventory through the authenticated clause service.
- The [taxonomy](cloud/feedback/taxonomy.json) covers 22 families, 108 topics and 540 topic-library reviews. These are coverage totals. Read saved progress from SQL. Surrender and Holding Over remains independent.
- The local dashboard tracks clauses, transaction elements, rules, templates and defined terms. Its review stages do not approve legal text. New cross-family rules are library-only until explicitly integrated. The HVAC linker already evaluates its 13 native rules.
- Follow the [architecture](docs/architecture.md) and [eight roadmap waves](docs/distribution.md#7-extend-across-the-remaining-families). LeaseForms is the commercial leasing standard and legal layer for partners. Website, standalone MCP and API share the same core.

## Production and verification

**24 December 2026 · local verification.** All 74 Node tests, two premises schema tests and TypeScript passed. The [boundary release](cloud/feedback/hvac-responsibility-boundary-release.sql) passed dependency, exact wording and replay checks. The preview distinguishes shared equipment, dedicated downstream components and unknown scope. The last authenticated SQL check matched all three expense versions and hashes and found no Shared Building Systems releases. The December 26 rollout supersedes this snapshot and included both shared damage revisions.

**Applicability.** The Rule Library preview and [premises schema](docs/architecture.md#property-building-and-leased-premises) cover multiple buildings and separate property occupancy. Twelve Node tests, two schema tests and TypeScript passed. Property, Building and Leased Premises definitions are drafts. Interview and document integration are pending.

**Defined terms.** The fifth library at `/admin/terms` supports owner drafts and history. Eight targeted tests and TypeScript passed. Schema and backend deployed. Shared clause publication, usage links, version pins and linker checks remain open.

The 22-family release was promoted to [LeaseForms](https://leaseforms.vercel.app) with Vercel deployment `dpl_86td1fmEKx99BkmrikDJ62x1sosk` and Cloud Run revision `leaseforms-standard-feedback-00058-jib` in us-central1. The default backend served all 146 clause groups and 13 expected HVAC rule digests. Public headings and owner sign-in redirects passed.

Local SQL tests covered owner permissions, review persistence, concurrency and taxonomy moves. Desktop and mobile component checks used simulated saves. All seven postgres privileges verified on topic progress, term drafts, applicability, owner decisions and the migration ledger. Signed-in production UI verification remains open. See [operations](docs/leaseforms-standard.md). Avoid creating test reviews in production.

## Switching computers

On an existing checkout inspect `git status -sb`, then fast-forward a clean main with `git pull --ff-only origin main`. For a new checkout clone the repository and run `npm ci`. Follow the [README](README.md) and operations guide for local setup. Local credentials, databases and desktop Codex threads do not travel with Git. Check newer commits and deployment state before relying on the release snapshot above.

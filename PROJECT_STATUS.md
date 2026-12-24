# LeaseForms project handoff

Updated 23 December 2026 · [GitHub main](https://github.com/gabebass/LeaseForms/tree/main)

## Resume here

Complete the commercial leasing standard family by family before resuming document generation or existing-document migration. Resume at **Maintenance, Repairs and Services → Building Systems** in the [owner dashboard](https://leaseforms.vercel.app/admin/development). Read the [decision inventory](docs/crelease/maintenance-inventory.md) alongside the approved SQL records.

1. Decide who arranges [Replacement of Shared Building Systems](docs/crelease/maintenance-inventory.md#replacement-of-shared-building-systems), then consider invoice payment and expense recovery separately. The owner approved the definition and separate sole standard provisions assigning Maintenance and Repair to Landlord. Omit both party elections.
   Offer [three landscaping alternatives](docs/crelease/maintenance-inventory.md#landscaping-repair-and-replacement) separately for repair and replacement. Exact wording and implementation remain pending. Individual questions apply only to tenant-exclusive areas. Irrigation charges follow Building Services unless an exception applies.
2. Verify twice-yearly HVAC interview guidance and template coverage. Legacy generation profiles still flag the quarterly source conflict. Keep generation deferred.
3. Record decisions and evidence for each of the five libraries. Verify normal, conflicting, incomplete and exceptional cases before closing a topic. Obtain explicit approval for substantive wording changes under the [approval policy](docs/crelease/approval-policy.md).

## Decisions and constraints

The owner approved Maintenance draft 2 and Compliance with Manufacturer’s Recommendations draft 1 as written. The owner approved Repair draft 3 and New Components for Repair draft 1 exactly as written. Qualifying refurbished and reconditioned components are allowed. Compare each component with its original specifications when new. The approved whole-item provision remains unchanged.

Replacement draft 4 allows refurbished or reconditioned items with at least comparable quality, capacity and functionality against the original specifications when new. The owner approved draft 4 and the [optional new-item provision](docs/crelease/maintenance-inventory.md#new-items-for-replacement) draft 1 exactly as written.

Classify repair and replacement independently of cost. Changing a failed compressor to restore the allocated HVAC unit remains a repair at any price. Address repair cost limits separately. See the [review cases](docs/crelease/maintenance-inventory.md#trace-one-hvac-decision-at-a-time).

Do not ask for or assign provision defaults during library buildout. Defer them to playbooks across all families.

- Direct reimbursement C is the only active choice. Use GAAP useful life through effective renewals and extensions. A and B remain historical.
- The owner chose GAAP useful life only for expense pools and twice-yearly tenant HVAC service independent of filters. Fixed-month retirement is local, pending deployment. Six catalog and seven Standard tests passed. Nine approved records matched the inventory through the authenticated clause service.
- The [taxonomy](cloud/feedback/taxonomy.json) covers 22 families, 108 topics and 540 topic-library reviews. These are coverage totals. Read saved progress from SQL. Surrender and Holding Over remains independent.
- The local dashboard tracks clauses, transaction elements, rules, templates and defined terms. Its review stages do not approve legal text. New cross-family rules are library-only until explicitly integrated. The HVAC linker already evaluates its 13 native rules.
- Follow the [architecture](docs/architecture.md) and [eight roadmap waves](docs/distribution.md#7-extend-across-the-remaining-families). LeaseForms is the commercial leasing standard and legal layer for partners. Website, standalone MCP and API share the same core.

## Production and verification

**Session close · 23 December 2026.** All 72 Node tests, two premises schema tests and TypeScript passed locally. Both shared duties passed exact wording and dependency checks. Production SQL publication and signed-in verification are pending.

**Local applicability work.** The Rule Library preview and [premises schema](docs/architecture.md#property-building-and-leased-premises) cover multiple buildings and separate property occupancy. Twelve Node tests, two schema tests and TypeScript passed. Property, Building and Leased Premises definitions are drafts. Interview and document integration are pending. Verify production privileges for `standard_applicability_rules` at rollout.

**Local only.** The fifth library at `/admin/terms` supports owner drafts and history. Eight targeted tests and TypeScript passed. Apply the updated schema and deploy the backend before the website. Verify production privileges on `standard_term_drafts` and owner access. Shared clause publication, usage links, version pins and linker checks remain open. Follow the [release order](docs/distribution.md#shared-building-systems-release-order). Production publication is pending.

The 22-family release was promoted to [LeaseForms](https://leaseforms.vercel.app) with Vercel deployment `dpl_86td1fmEKx99BkmrikDJ62x1sosk` and Cloud Run revision `leaseforms-standard-feedback-00058-jib` in us-central1. The default backend served all 146 clause groups and 13 expected HVAC rule digests. Public headings and owner sign-in redirects passed.

Local SQL tests covered owner permissions, review persistence, concurrency and taxonomy moves. Desktop and mobile component checks used simulated saves. Still verify the signed-in production dashboard and production database privileges for `standard_topic_progress`. See [operations](docs/leaseforms-standard.md). Avoid creating test reviews in production.

## Switching computers

On an existing checkout inspect `git status -sb`, then fast-forward a clean main with `git pull --ff-only origin main`. For a new checkout clone the repository and run `npm ci`. Follow the [README](README.md) and operations guide for local setup. Local credentials, databases and desktop Codex threads do not travel with Git. Check newer commits and deployment state before relying on the release snapshot above.

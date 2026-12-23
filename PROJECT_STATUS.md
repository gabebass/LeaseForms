# LeaseForms project handoff

Updated 23 December 2026 · [GitHub main](https://github.com/gabebass/LeaseForms/tree/main)

## Resume here

Complete the commercial leasing standard family by family before resuming document generation or existing-document migration. Start with **Maintenance, Repairs and Services → HVAC** in the [owner dashboard](https://leaseforms.vercel.app/admin/development). Read the [decision inventory](docs/crelease/maintenance-inventory.md) alongside the approved SQL records.

1. Resolve expense pool recovery with the owner. Should new leases offer a fixed month count as well as GAAP useful life? The current validator supports GAAP useful life only. Direct reimbursement is already settled separately.
2. Confirm preventive service frequency against the semiannual approved wording. Keep filter duties separate. Then address watering costs, landscaping scope and excluded shared feeds.
3. Record decisions and evidence for each of the four libraries. Verify normal, conflicting, incomplete and exceptional cases before closing a topic. Obtain explicit approval for substantive wording changes under the [approval policy](docs/crelease/approval-policy.md).

## Decisions and constraints

- Direct reimbursement C is the only active choice. Use GAAP useful life through effective renewals and extensions. A and B remain historical.
- The [taxonomy](cloud/feedback/taxonomy.json) covers 22 families, 108 topics and 432 topic-library reviews. These are coverage totals. Read saved progress from SQL. Surrender and Holding Over remains independent.
- The dashboard tracks clauses, transaction elements, rules and templates. Its review stages do not approve legal text. New cross-family rules are library-only until explicitly integrated. The HVAC linker already evaluates its 13 native rules.
- Follow the [architecture](docs/architecture.md) and [eight roadmap waves](docs/distribution.md#7-extend-across-the-remaining-families). LeaseForms is the commercial leasing standard and legal layer for partners. Website, standalone MCP and API share the same core.

## Production and verification

The 22-family release was promoted to [LeaseForms](https://leaseforms.vercel.app) with Vercel deployment `dpl_86td1fmEKx99BkmrikDJ62x1sosk` and Cloud Run revision `leaseforms-standard-feedback-00058-jib` in us-central1. The default backend served all 146 clause groups and 13 expected HVAC rule digests. Public headings and owner sign-in redirects passed.

Local SQL tests covered owner permissions, review persistence, concurrency and taxonomy moves. Desktop and mobile component checks used simulated saves. Still verify the signed-in production dashboard and production database privileges for `standard_topic_progress`. See [operations](docs/leaseforms-standard.md). Avoid creating test reviews in production.

## Switching computers

On an existing checkout inspect `git status -sb`, then fast-forward a clean main with `git pull --ff-only origin main`. For a new checkout clone the repository and run `npm ci`. Follow the [README](README.md) and operations guide for local setup. Local credentials, databases and desktop Codex threads do not travel with Git. Check newer commits and deployment state before relying on the release snapshot above.

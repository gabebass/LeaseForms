# LeaseForms Standard prototype

The Next.js site reads the canonical HVAC replacement clauses from a generated
catalog. It provides stable links for each draft version and shows the
library wording, a sample lease preview, and changes between available
versions of the same clause.

## Update the clause catalog

Edit the source clause records in `leaseforms/clauses/maintenance` and preserve
any existing version IDs and wording once those versions have been shared.
Add a new version ID for each revision. Rebuild the catalog with
`npm run catalog`. Review the generated catalog and commit it with the source
changes. The exporter is `scripts/export_standard_catalog.py`. The Vercel build
consumes the committed catalog and requires Node.js without a separate Python
build step.

The latest sample wording comes from the Python assembly examples. Historical
previews are labeled illustrations and use fictional deal terms. Each public
clause variant can have an Explanation. Set its explanation in
`scripts/export_standard_catalog.py` and run `npm run catalog` to publish it
with the catalog. A blank explanation hides the section. Direct reimbursement
also shows the v2 and v3 payment outcomes for the same fictional HVAC replacement.

## Run locally

Run `npm ci`. Copy `.env.example` to `.env.local`, set a random `AUTH_SECRET`,
and run `npm run dev`. The reader and editor demo accounts work in development
when `LEASEFORMS_DEMO=1`. They store feedback in `.standard-local`.

## Hosted feedback

Next.js runs on Vercel and calls a service in Cloud Run over HTTPS. The
production Vercel project authenticates using short-lived Google identity tokens.
Cloud Run IAM restricts access to the federated service account. The service
connects to Cloud SQL PostgreSQL using the Cloud SQL mount. Data and
credentials stay server-side.

Visitors can create a prototype account or optionally use Google if configured.
Each comment, question, and revision request is tied to a canonical clause
version ID. Authors and editors can see pending feedback. An editor can publish
or hide it from the selected version's discussion. The prototype uses an
editor role that must be assigned by a database operator. For the native
account, the operator can set `standard_accounts.moderator` to `true` for the
approved username in PostgreSQL. If Google sign-in is enabled, approved
editor addresses can instead be set in `STANDARD_MODERATORS`.

The public interface labels current and earlier language as draft. Editing
draft wording and managing version publication are repository operations in
this prototype.

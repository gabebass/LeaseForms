# LeaseForms Standard

## Authoritative clause library

PostgreSQL in project leaseforms, instance leaseforms-standard, database
leaseforms_standard is the runtime source. The authenticated Cloud Run service
leaseforms-standard-feedback returns a single database snapshot per request.
GET /catalog supplies public fields to Next.js and feedback validation.
GET /clauses supplies the original library contracts to Python. Neither reader
falls back to repository wording. A database outage therefore blocks reads.
Assembly profiles still pin clause IDs. Adding a new version does not silently
change the contractual wording selected by a profile.

The service reads standard_clause_libraries, standard_clause_versions,
standard_clause_approvals and standard_clause_notes. Use Manage clauses to draft, review and publish revisions. Publication records the owner account, base version, exact wording digest and approval time in one transaction. A missing or mismatched approval renders the version as draft.
Ordinary public catalog entries include drafts. Keep private deals out of these
tables. Notes are optional and include stable URLs and digest-bound samples.
The website groups variants by variantId or ID before @. It reads live on
each request. Refresh the page after an edit. No build or seed upload is needed.

## Owner editor

Sign in with the account linked by UUID in standard_clause_owner and open
/admin or Manage clauses on a clause page. A fresh sign-in grants an eight-hour
editor session. Moderator privileges do not grant editing rights. Revoke access
by removing the owner binding, which also invalidates linked editor sessions.

Save draft keeps one private draft per variant. Review changes compares the
saved text with its base. Approve and publish appends an immutable public version.
Concurrent edits require reloading the saved draft. Approving a version does not
retarget existing assembly profiles. Keep all template fields and their counts.
Discard draft removes only the unpublished copy. The publication log links each
new version to its base, approver and reviewed draft revision.

## Migration and local testing

The original clause JSON and catalog notes are historical inputs only. Run
npm ci and npm --prefix cloud/feedback ci. For a new database, set PGHOST,
PGDATABASE, PGUSER and PGPASSWORD using a secure connection, then run
npm run sql:migrate. The transaction verifies the full snapshot and records
initial-v1. Repeating it leaves existing SQL edits alone. Do not clear the
migration marker or rerun it to publish changes.

For isolated development run npm run sql:local in a separate terminal.
It serves persistent PGlite PostgreSQL on 127.0.0.1:8791. Set
LEASEFORMS_LOCAL_SQL=1 for Python and leave hosted endpoint variables unset.
Run node --test tests/catalog.test.mjs cloud/feedback/clauses.test.mjs and
python -m unittest discover -s tests. The SQL integration test uses a separate
in-memory database. Use npm run dev for the website.

For hosted assembly, the default endpoint uses the current gcloud identity.
Run gcloud auth login with an authorized Cloud Run invoker account or provide
a short-lived LEASEFORMS_ID_TOKEN. For another service, set LEASEFORMS_CLAUSE_API
and supply a matching token. No database password belongs on Vercel or in the
assembly workspace.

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

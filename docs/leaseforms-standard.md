# LeaseForms Standard

[Product requirements and architecture](architecture.md) | [Development roadmap](distribution.md)

LeaseForms is a published commercial leasing standard with software that enables people to use, negotiate and verify that standard.

## Authoritative clause library

PostgreSQL in project leaseforms, instance leaseforms-standard, database
leaseforms_standard is the runtime source. The authenticated Cloud Run service
leaseforms-standard-feedback returns a single database snapshot per request.
GET /catalog supplies public fields to Next.js and feedback validation.
GET /clauses supplies the original library contracts to Python. Neither reader
falls back to repository wording. A database outage therefore blocks reads.
Profiles select the applicable original clause and responsibility rules.
New leases resolve that selection to its latest approved publication. The
publication inherits the exact alternative it was edited from. A shared
heading does not make different equipment or occupancy provisions interchangeable.

## Rule Library

Deploy the feedback service with [schema.sql](../cloud/feedback/schema.sql) and [rules.mjs](../cloud/feedback/rules.mjs) before deploying the owner page or using the new Python HVAC linker. An authenticated GET /rules initializes the schema and returns published history. Check the 13 HVAC roots and their original digests against [the pre-migration fixture](../tests/fixtures/hvac-rules-v1.json). Verify the [table privileges](#postgresql-table-privileges) on standard_rule_versions and standard_rule_drafts in the target environment. The schema imports the original baseline once without attributing it to an owner session. Rerunning it preserves later releases.

Production migration verified on 23 December 2026. The application initialization transaction created both rule tables in public under the existing leaseforms_feedback service configuration. The postgres schema and table privilege checks passed. All 13 baseline definitions and digests matched, and the clause snapshot across 51 libraries remained unchanged.

Use Administration → Rule Library as the clause owner. Select an HVAC rule, edit the conditions, outcome and message, then save a draft. All conditions in a group must match. A list of version IDs accepts any listed version. Review the changes and choose **Approve and publish** to publish that saved revision. Stale, modified or unauthorized approvals fail. Discard removes only the draft. To reverse a publication, save and approve another revision under the same root.

The Python linker reads published rules from /rules once per assembly context. It rejects missing or corrupt rule data. There is no runtime file fallback. The local SQL service supports read-only verification. The admin page uses the authenticated feedback service. New web lease snapshots include published rule definitions. The Python linker performs validation, and the existing web clause update screen remains clause-only.

## Drafting and version review

Use one stable transaction.id per lease, even when revisionId changes. Run the
existing assembly commands. A first run with a new ID and no previous manifest
starts a new lease. Keep the .leaseforms directory beside the input files.
It holds each lease's selected version IDs, text digests and start time.
The manifest also carries a portable copy. No lease data is uploaded by the
review page.

For a pre-upgrade draft or one moved to a new folder, supply its existing
manifest using --baseline on the first run. Use a separate working folder for
each lease. Without a saved record or manifest, a draft is indistinguishable
from a new lease. Do not recreate a historical lease from just its inputs.

Open /updates and select the latest section manifest. Compare the original
and proposed templates. Leave unchecked items unchanged. Download decisions,
then reassemble to fresh output paths, for example

```powershell
python -m leaseforms.assembly.security_deposit assemble lease.json draft2.md draft2.json --baseline draft1.json --decisions lease-decisions.json
```

Alternatively append --accept-version followed by an exact offered version ID
for each update to accept. Stale decisions fail. A normal rerun retains the
lease's selected versions and reports available updates. Keep prior output
files and manifests for historical review. Final assembly locks the lease
record. Agreed, executed, signed and amended records are read-only. Review
returned documents against their original manifests. Independent approvals,
allocation checks and bespoke replacement rules remain in force.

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
Concurrent edits require reloading the saved draft. Approving a revision updates new leases only. Keep all template fields and their counts.
Discard draft removes only the unpublished copy. The publication log links each
new version to its base, approver and reviewed draft revision.

## Cross-family rule administration

Apply the feedback schema and deploy the service before updating the owner UI. Verify the privileges below for `standard_library_rules`. The owner registry lists native HVAC rules alongside library-only rules. Select a family and a topic from the shared taxonomy. Conditions match published text, dates, choices or boolean values. The draft holds revision zero until approval appends an immutable numbered publication with its scope and field bindings. Recheck the scope, message and conditions before approving. A changed field binding requires the draft to be saved again.

Verify that the owner can list families and published elements, and that the executable snapshot still contains only the native HVAC rules. Test publication with an isolated database. Library-only approvals do not activate document checks.

## PostgreSQL table privileges

On Cloud SQL instance `leaseforms-standard`, connect to database `leaseforms_standard`.
The application role `leaseforms_feedback` creates tables in `public`. The
`postgres` account has all seven PostgreSQL 16 table privileges on the 12
application tables verified on 2026-12-19. We also verified the defaults on a
new table and rolled back its creation. Ownership stays with the creator.

### Checklist for new roles and schemas

1. Identify the role that actually executes `CREATE TABLE` after any `SET ROLE`.
   A login that only reads or writes rows needs no change to creator defaults.
   Check every migration runner and application startup path that creates tables.
2. Before creating tables, run the following as the creating role in the target
   database. Repeat for **each creator and schema pair**, replacing
   `leaseforms_feedback` and `public` throughout. Role membership alone does
   not inherit another creator's defaults.

   ```sql
   ALTER DEFAULT PRIVILEGES FOR ROLE leaseforms_feedback IN SCHEMA public
     GRANT ALL PRIVILEGES ON TABLES TO postgres;
   ```

3. Check that `postgres` has schema access. If needed, have the schema owner
   run `GRANT USAGE ON SCHEMA public TO postgres;` with the target schema.
   Defaults only affect newly created objects. For existing or moved application
   tables, have their owner grant access explicitly, for example
   `GRANT ALL PRIVILEGES ON TABLE public.standard_clause_versions TO postgres;`.
   Check sequence permissions separately if the new tables require them.
4. Verify using the real creator role in a fresh session. Substitute the target
   schema throughout the query. Expect the intended database and creator,
   `schema_access = true` and `all_table_privileges = true`. Run the rollback
   even if the check fails.

   ```sql
   BEGIN;
   CREATE TABLE public.leaseforms_privilege_probe (id integer);
   SELECT current_database(), current_user,
          has_schema_privilege('postgres', 'public', 'USAGE') AS schema_access,
          bool_and(has_table_privilege(
              'postgres', 'public.leaseforms_privilege_probe', privilege_name
          )) AS all_table_privileges
   FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE',
                     'TRUNCATE', 'REFERENCES', 'TRIGGER']) AS p(privilege_name);
   ROLLBACK;
   ```

5. Record the verified creator, schema and migration in this section.
   Recheck after a database rebuild or change in the deployment identity.

See [PostgreSQL default privileges](https://www.postgresql.org/docs/16/sql-alterdefaultprivileges.html).

<a id="shared-field-library"></a>

## Transaction Element Library

Open [Transaction Element Library](https://leaseforms.vercel.app/admin/fields) and select **Definition**. Filter by classification in grouped or alphabetical view. Select **Fact**, **Deal Term** or **Derived Value** for each new element. Save, review and approve the layout. A classification change preserves clause bindings and question revisions. A derived value can still be entered manually.

The [initial inventory](transaction-elements.md) maps all 128 definitions. Apply the updated `cloud/feedback/schema.sql` before using the updated API. Its idempotent seed in `standard_element_baseline` supplies classifications for layouts published before migration. Verify the application role's default grants give `postgres` access to this table. New publications store a complete `element_kinds` map in `standard_library_publications`. New interviews snapshot these classifications. Existing interviews keep their original snapshots. Re-save and review any private layout draft created before migration. The existing field keys, database names, admin endpoint and URLs remain compatible.

Run `node cloud/feedback/fields.mjs` after the visibility migration with the same PostgreSQL environment. The default transaction rolls back. Use `--apply` to commit. The marker `shared-fields-v1` makes reruns verify the existing library. Local SQL startup applies this step automatically. In Cloud SQL the application role `leaseforms_feedback` created the objects in `public`. Verification confirmed table privileges for `postgres`.

Each row in `standard_field_definitions` defines a field ID and immutable revision with its type and ordered answer options. Each row in `standard_clause_fields` pins one revision and position per clause version. The initial migration verified 210 bindings and 127 definitions against the existing snapshots, including field order. The migration stops on conflicting definitions.

Use this query to list fields and the clauses that reference them.

```sql
SELECT d.field_id, d.revision, d.field_type, d.options,
       array_agg(c.version_id ORDER BY c.version_id) FILTER (WHERE c.version_id IS NOT NULL) AS clauses
FROM standard_field_definitions d
LEFT JOIN standard_clause_fields c ON (c.field_id,c.field_revision)=(d.field_id,d.revision)
GROUP BY d.field_id,d.revision
ORDER BY d.field_id,d.revision;
```

The SQL insert trigger inherits the parent's ordered references on publication. For new clauses an importer can supply an ordered JSON object such as `{"Lessor Type":1,"Lessor Name":1}` under `metadata.hotdocs.fieldRefs`. Supply compatible visibility rules separately. The trigger resolves the shared definitions into the frozen `fields` snapshot used by existing clients. Omit the snapshot when changing references. Conflicting snapshots are rejected. Use a new field revision and a new reviewed clause version for type or choice changes. Labels and guidance come from shared questions unless overridden. Visibility remains per clause. Separate deal intake work is needed to store answers by party and occurrence.

## Field groups

Run `node cloud/feedback/field-groups.mjs` after the shared fields migration. The default is a rollback. Use `--apply` to commit. The `lease-groups-v1` migration verifies its original layout on reruns. Local SQL startup applies it automatically. In Cloud SQL the `leaseforms_feedback` creator in `public` was verified to grant full table privileges to `postgres` for the new tables and view.

The same command applies the naming migration `group-names-v1`. It changes only the three affected labels and five repeat IDs and updates their bindings in one transaction. The group names are Transaction, Attorney and Spouse. Use `Lessors`, `Lessees`, `Guarantors`, `Signers for Lessor Entity` and `Signers for Lessee Entity` for repeat arrays. The [source mapping](../standard/repeat-ids.json) connects these IDs to the original template tokens. SQL resolves field IDs through `standard_resolve_fields` and projects original token names through `standard_template_fields` for template metadata. Signed wording, source evidence and checksums stay unchanged.

The [lease layout seed](../cloud/feedback/lease-groups.mjs) defines 17 top-level groups and 20 subgroups. `standard_field_groups` holds reusable revisions. `standard_field_group_members` assigns ordered field revisions. `standard_field_group_layout` places groups in a tree and specifies optional conditions on the parent record. Insert members before placing a group. Reuse existing revisions in new layouts or create new group revisions for membership changes. Each field has one home in `lease@1`. The five dialog fields identify repeat collections. Security deposit and the repeatable rent schedule are reserved and have no input fields yet.

```sql
SELECT group_path, repeatable, condition_field, expected, field_id, field_type
FROM standard_grouped_fields
WHERE layout_id = 'lease@1'
ORDER BY sort_path, field_position;
```

To evaluate group conditions, pass confirmed values and arrays of party records. Missing answers cannot unlock a conditional group. Empty reserved groups are skipped. A repeat group without rows is marked `needs_rows`. Each occurrence path uses one-based indices for the supplied snapshot. Persist stable record IDs separately when saving transactions. Group visibility complements the clause question rules and never asserts a legal election.

```sql
SELECT * FROM standard_active_groups('lease@1', '{
  "Lessors": [
    {"Lessor Type":"Individual","Lessor Marital Status":"Married"},
    {"Lessor Type":"Entity","Signers for Lessor Entity":[{},{}]}
  ]
}'::jsonb)
WHERE group_id IN ('landlords.spouse','landlords.signers');
```

This returns the spouse group for landlord 1 and separate signer occurrences for landlord 2. The SQL function stores no answers. Clause previews and MCP retain their clause-specific question flows.

## Original documents

In **My leases**, select a document in Conversation and choose **Save for later** or **Analyze LOI**. This stores the original before processing the message. A completed upload stays in **Lease documents** even if analysis fails or the attachment is later removed from the composer. Review extracted text or download the original for its full formatting. Past text-only uploads have no recoverable original. Reattach the actual file to retain it. No automatic deletion or self-service purge is provided.

Set `LEASE_DOCUMENT_BUCKET` on the Cloud Run service to a dedicated private Google Cloud Storage bucket in us-central1. Enforce uniform bucket access and public access prevention. Grant the service identity bucket-scoped Object Creator and Object Viewer. Keep resumable upload URLs on the service. Never log them or expose them in a response. The site uses authenticated server actions and transfers 512 KiB chunks. The current limit is 5 MB per file and 100 document slots per lease. Unfinished slots are reclaimed on a new upload after 24 hours. Changing the bucket requires migrating retained objects and reconciling generation IDs first.

`public.lease_documents` stores the lease ID, original name, byte length, SHA-256 and pinned object generation. The UI checks the downloaded bytes before review or download. Database backups protect metadata separately from file storage. Verify [postgres privileges](#postgresql-table-privileges) after rollout. Keep original objects for retained leases and include both storage systems in recovery or deletion procedures. Removing a composer attachment does not delete an original.

## Conversational intake

Create or reopen a draft under **My leases**. Start with a message or attach a searchable PDF, DOCX or UTF-8 TXT file. Extraction runs in the browser. Inspect the text before consenting and submitting. Files are limited to 5 MB, 40 PDF pages and 60,000 extracted characters. Scans need transcription. DOCX uses main document text, which may omit headers, graphics or revision context. Check tables, missing pages and reading order manually.

The website needs a server-only `OPENAI_API_KEY` in the Vercel Production environment. Redeploy after setting it. Configure assignments and rates in the owner-only AI Model Management page. The four former Vercel model settings are ignored. Changes take effect on the next reservation. Reopen a draft to refresh disabled controls. Models must support structured outputs through the Responses API. Without a key, guided entry and topic-based clause review remain available. Use synthetic inputs first. Check provider retention, organization permissions and confidentiality before processing client material.

Before leaving, click **Save for later** to keep an unsent message and extracted file text. Wait for the saved timestamp. To discard it, remove the attachment, clear the message and select **Clear saved draft**. Submitted turns save automatically on success. Sign in with the same account and open the same lease under **My leases**. **Conversation history** shows messages, saved questions, short explanations when available, source passages and review events. Older exchanges can only show questions previously recorded. The model never receives unsent drafts on a separate request.

With consent, the server sends extracted text, the current message, prior conversation and source context, field choices and transaction answers to OpenAI with `store: false`. Review [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data) for retention outside the app. The authenticated owner's SQL draft stores extracted text, file names, conversations, proposed facts, source excerpts and decisions. Original binaries go to private Cloud Storage when saved or submitted. The model receives extracted text only. Long histories are retained in SQL while the model receives selected relevant excerpts, review information and recent exchanges within the request budget. The combined saved answers and intake data are limited to 900,000 serialized bytes in the conversation workflow. The draft retains this history across sessions. There is no automatic purge or separate source removal in this release. Requests are capped at 30 attempts per account per UTC hour and 80 saved turns per draft.

The assistant ranks up to four possible follow-ups per message or upload. Only one eligible question appears at a time. Its scope identifies the party or signer when relevant. The app checks visibility, unanswered fields and pending or deferred proposals again after edits. Accepting terms or reopening a draft does not call the model. With the composer empty and consent selected, **Suggest a question** or **Ask another question** requests a fresh ranking using the current deal and counts as one AI request. You can also type your preferred topic or skip to the guided form.

Each proposal can be accepted, corrected, rejected or deferred. Verify the citation and the meaning of the extracted value. The application checks that the excerpt occurs in the supplied text. It cannot establish that the model interpreted it correctly. Check the guided form for conditional fields, repeated signers and omitted decisions. New party names add separate records. Correct existing parties in the guided form. The assistant collects HVAC decisions separately from form fields. They require review before assembly. Earlier drafts retain the clauses available when created.

**Review clauses** opens the relevant saved SQL versions from an AI question or term. The topic browser offers independent review. Candidates and previews are examples using the pinned wording and current answers. Reviewing them does not change the deal. Use Escape or Close to return to the draft response.

## Lease interview

Open **My leases** at `/interview`. Sign in or register, name a lease and start the interview. Only the signed-in owner can list or resume a draft. Sign back in with the same account on another device. The public clause catalog remains available without signing in.

Wait for **Saved to your account** before closing the tab. **Save now** triggers an immediate save. The website stores active answers in Cloud SQL and no longer downloads or opens JSON files. Changes to conditional questions can hide answers. Hidden answers are excluded from saves and previews. Review outstanding decisions such as security deposit and maintenance separately.

The private `/leases` endpoint trusts the IAM-authenticated website to supply the verified session subject. Keep it private. Deploy the service before the website. Service initialization creates `lease_interviews` in the application schema. Verify the [postgres privileges](#postgresql-table-privileges) on this table. Each draft pins its initial published interview snapshot and retains the latest active answers with party and signer IDs. A revision mismatch prevents an older tab from overwriting newer edits. Compare the newer version in another tab before discarding any unsaved edits.

For assisted intake, run `python -m leaseforms.intake.guide --lease` to list unresolved questions. The optional `--confirmed-answers evidence.json` takes a separate map of field IDs to records such as `{"value":false,"evidenceRef":"LOI section 2"}`. For repeated groups the value is an array of maps with the same record format and optional unique `_recordId` strings. The guide preserves evidence for active answers and uses the same rules as the browser.

## Managing fields and groups

Under **Transaction Element Library > Definition > Answer source**, choose Manual, Calculated, Profile or AI-extracted. Save and approve the layout to apply it to new interviews. Non-manual preferences appear beside visible questions or repeating groups and pass through to assisted intake. A preference does not fetch, calculate, extract or verify an answer. Interview inclusion alone controls whether a prompt is eligible. A Manual field set to Never stays blank in the browser.

The SQL map `standard_library_publications.answer_sources` holds non-default choices by field ID (`calculated`, `profile`, `ai`). An absent entry means Manual. The approved lease@2 layout retains Manual throughout. Both party collections, their names and types, Property Address and State of Property use Always. Matter Number, Attorney Initials and Attorney Facsimile Number use Never. All other 116 fields use Automatic.

Under **Transaction Element Library > Definition > Interview inclusion**, choose how to collect a field, save the draft, review the changes and approve the layout.

- **Automatic** asks when a clause references the field and its question is visible.
- **Always** also asks for fields without a clause reference, using the approved shared question or the field label. Group conditions and explicit question visibility still apply.
- **Never** skips the prompt. The assisted interview can use a separately evidenced value. This setting supplies no calculation or default. Check that required values have another source before publishing.

The SQL column `standard_library_publications.interview_inclusion` stores only `always` and `never` overrides by field ID. Missing entries mean Automatic. Publishing an inclusion change alone preserves field revisions and clause bindings. New interviews use the published settings. Saved drafts keep their original snapshot.

Sign in as the clause owner and open [Transaction Element Library](https://leaseforms.vercel.app/admin/fields) from **Clause Library**. Select a field revision to open its editor. Changes stay in place when switching tabs.

| Tab | What you can change or inspect | Approval scope |
| --- | --- | --- |
| Definition | Type, answer choices and group assignment. Historical definitions are read-only. | The entire field and group layout |
| Question | Shared label and guidance or a specific clause override | The shared question for that field revision, or the full clause draft for an override |
| Visibility | Published group conditions, dependent questions and the selected clause version's rules | Group conditions use the layout draft. Clause rules use the full clause draft. |
| Usage & History | Field revisions, question publications and linked clause versions | Read-only |

Use **Groups** to manage the hierarchy, including empty groups. The grouped field list reflects pending layout changes. A new field gets its own shared question after layout approval. Shared question or clause publication can change the references behind a saved layout draft. Save the layout again and review it if prompted.

 Search by field, group, shared question or clause version. Use the group editor to move fields, set their order, nest groups and choose a parent condition. A repeating group needs one repeat collection field unless it is empty. Move the fields and subgroups elsewhere before removing a group from the layout. Published IDs are stable. A new field must belong to one group and starts with its ID as its question.

Save draft captures all pending field and group edits together. Review changes shows proposed definitions, placement and conditions and identifies clause versions that retain the previous field revision. Approval creates a new numbered layout and copies the latest approved shared prompt into each changed field revision. Private prompt drafts remain on their original revision. Bindings on approved clauses stay pinned. Adding a field does not add a merge token to a clause or change assembly. The owner can edit the shared question separately.

The service initializes `standard_library_drafts` and `standard_library_publications` through `cloud/feedback/schema.sql`. On Cloud SQL these tables were created in `public` by `leaseforms_feedback` and verified for full `postgres` access. The most recent publication by `sequence_number` identifies the current layout, with `lease@1` as the initial layout. Query `standard_grouped_fields` using that layout ID. The earlier field group migration verifies its initial layout only.

## Shared questions

Select **Question** in the Transaction Element Library. Older shared question links open the same field revision here. **Grouped** follows the working layout and field order. Expand the group headings or search by group, field ID, question text or clause ID. Matching branches open automatically. Draft counts include descendants. **Alphabetical** lists all field IDs in order. Switching views preserves the selection and edits. All revisions remain available regardless of interview conditions. Empty groups are omitted. Save a private draft and review the previous and proposed text, guidance and usage list. Only the owner can approve. A changed draft, base revision or usage list requires another review. Question history retains each publication. To restore earlier text, copy it into a new draft and approve it.

Each field revision starts with its existing field ID as the label and no guidance. The latest approved pair applies to every clause version bound to that field revision, including older versions. A local override replaces both values. Edit a question inside a clause to create an override or select **Use shared question** to resume inheritance. Both changes require a new approved clause version. Visibility changes alone keep inheritance intact. Shared approval never republishes clause wording, changes field choices or edits a lease.

Run `node cloud/feedback/question-library.mjs` after the group name migration with the PostgreSQL environment described below. The default transaction rolls back. Apply with `--apply`. The migration marker is `shared-questions-v1`. Local SQL startup applies it automatically. Cloud SQL creator `leaseforms_feedback` in `public` was verified to grant full table privileges to `postgres` for both tables and the view.

- `standard_question_drafts` stores one private draft per field revision.
- `standard_question_versions` stores immutable history with publication time, owner and draft identifier for approved changes.
- `standard_clause_questions` resolves current shared text and indicates local overrides. The catalog returns shared questions separately from local rules. The website, intake and MCP apply the override first. Assembly snapshots remain unchanged.

## Clause question visibility

In **Clause Library**, choose a configurable clause and open **Questions**. Choose an existing field, edit its label and guidance, then choose **Always**, **When conditions match** or **Never**. Conditions within a group must all match. Alternative groups let any group match. Only existing elections in this clause can drive a condition. Check the preview for unanswered details and omitted wording, especially after hiding a question. Reset restores the selected question from the base version.

**Save draft** stores private changes in `standard_clause_drafts.questions`. Review the changes and explicitly approve to publish a new clause version, even for changes to questions alone. Existing versions retain their rules. Optional `prompts` entries contain `label` and `help` under each stable field ID. Changes to field IDs, types, allowed answers and assembly conditions require separate development and review.

The SQL column `standard_clause_versions.metadata` contains `hotdocs.visibility` alongside the imported field definitions. Version 1 lists preview elections and maps every question ID to alternative answer sets in `when`. Each set requires all listed parents to be visible and their values to match exactly. An empty object matches unconditionally. An empty list hides the question. Missing answers cannot satisfy a condition, including a condition requiring false.

```json
{
  "Lessor Type": [{}],
  "Lessor Marital Status": [{"Lessor Type": "Individual"}],
  "Include Spouse on Lease": [{"Lessor Type": "Individual", "Lessor Marital Status": "Married"}]
}
```

After the clause import and key migration, run `node cloud/feedback/visibility.mjs` from the repository root with the same PostgreSQL environment for a dry run. Add `--apply` to commit. Local SQL startup applies this step automatically. The migration checks combinations of existing elections against the preview and fills only missing definitions. Publications inherit the base version's metadata. Preserve historical rules when adding a revision with new dependencies. Clauses without configurable fields need no rules.

The website and Python adapters use the same [evaluator](../standard/hotdocs.mjs). The website filters sample answers before rendering. For interview use, run `python -m leaseforms.intake.guide --clause leaseforms.preamble@1` and optionally supply `--confirmed-answers answers.json` with records such as `{"Lessor Type":{"value":"Entity","evidenceRef":"loi-page-1"}}`. The caller retains inactive answers separately. The guide returns only active confirmed answers and unresolved questions. Repeating groups use one representative set of answers. The standalone office preset has its own transaction-level questions. See [MCP](mcp.md) for host integration.

## Migration and local testing

The original clause JSON and catalog notes are historical inputs only. Run
npm ci and npm --prefix cloud/feedback ci. For a new database, set PGHOST,
PGDATABASE, PGUSER and PGPASSWORD using a secure connection, then run
npm run sql:migrate. The transaction verifies the full snapshot and records
initial-v1. Repeating it leaves existing SQL edits alone. Do not clear the
migration marker or rerun it to publish changes.

Complete a fresh database by applying `cloud/feedback/schema.sql` (also used by the service), then running `node cloud/feedback/import-r107.mjs`. Run `node cloud/feedback/rekey.mjs` with the table owner to verify the key migration in a rolled-back transaction. After taking a backup, run `node cloud/feedback/rekey.mjs --apply`. The migration takes exclusive locks and checks the complete catalog before committing. The marker `leaseforms-ids-v1` prevents repeat application. Keep the original seed IDs and owner evidence unchanged for reproducible imports. New database rows and manifests use canonical IDs. Historical manifests retain their original file contents.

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

## Checking AI usage

Deploy the API first. Check that schema startup creates `public.lease_ai_usage` and that postgres inherits full table privileges through the creating role's defaults. Then release the website. Send a fictional message, analyze a fictional LOI, sign out and reopen the draft. Verify actual returned models and totals in AI usage. Older untracked requests cannot be reconstructed.

Use **Provider rates** in `/admin/ai` to add OpenAI model IDs or enter manual prices in USD per million tokens. Reassign tasks before deactivating a model. The first web AI reservation after 24 hours or **Check OpenAI pricing** reads the [official Markdown table](https://developers.openai.com/api/docs/pricing.md). This is an activity-triggered check. There is no scheduled background job. The parser requires the standard short-context header, 272,000 input threshold and complete input, cached, 30-minute write and output prices. It does not infer missing columns. A model with following enabled accepts changes of at most 25% per component. Larger changes can be approved by the owner. Disable following to retain custom rates. Failure preserves the last good rates. Unknown models, unsupported tiers, long contexts and missing usage are unpriced. Historical receipts remain unchanged. Replaying a receipt cannot duplicate its cost.

**Plans** creates permanent commercial versions with independent USD prices. A web enrollment uses a lease owner ID. MCP uses an opaque partner reference. The first plan in effect in a UTC calendar month sets that month's full subscription fee without proration. Other fees use event-time terms. A new lease means a created interview. Completed AI calls count input plus output once. An MCP unit is a metered catalog retrieval. Use a new plan and reassign for prospective changes. Ending an enrollment does not void earlier usage. No payment is collected. The monthly report excludes unassigned charges and withholds margin for unpriced usage.

The deployment adds ai_models, ai_prices, ai_tasks, ai_settings, ai_admin_log, commercial_plans, commercial_terms, commercial_mcp_reads and the commercial_statement view. Verify postgres privileges for all nine and compare the pre-release usage records after rollout. Stage the backend before publishing the website. Keep the existing API key private.

## Document templates

Deploy the API before the website. Schema startup seeds the four original listings once, using permanent codes and revision 1. Verify postgres privileges on document_template_versions and the document_templates view. Check lease_interviews.template_code and template_revision against the composite foreign key, and compare existing revision IDs and snapshot data before and after migration.

Use Admin / Template Library to create or edit a listing. Save takes effect immediately. Load an earlier version for editing and save it to publish a new version. Use Hidden for retirement. New document reads the current catalog from GET /templates and rechecks eligibility and version on creation. Existing templates whose workflows are not implemented should stay planned or hidden.

## Comparing Word drafts

Use Compare / Full document or follow the comparison link from a private interview. Select the corresponding approved versions, including earlier releases if needed. Mark expected clauses and optionally choose an earlier copy to help detect omissions and order changes. Generate the report, check source paragraphs and download HTML or print to PDF before leaving. Single clause remains available through the adjacent tab. Local comparison sends no file contents. Optional AI review sends selected excerpts. Keep exported files private, including comments, notes and headers.

Only unencrypted .docx is supported. Limits include 12 MB per archive, 16 MB of selected XML, 600,000 text characters, 4,500 nonempty paragraphs and 60,000 characters in one paragraph. Review uses inserted text and excludes deleted and moved-from runs. Paragraph numbers count XML paragraphs including blanks. Verify formatting, automatic numbering, embedded material, cross-references, tracked revisions, signature pages and images in Word.

The comparison matches word sequences against approved alternatives, normalizes spacing and substitutes identifiable field values before redlining. It limits election combinations and matching work. It cannot prove the origin of a draft, verify a missing optional provision, infer agreement from silence or certify legal equivalence. Check all inferred fields and possible exceptions. An unmatched heading or attachment may be routine, while a free-text answer may contain negotiated obligations. Scope from earlier files is heuristic. Use the reference list and review uncertain content against the original document.

### Optional AI review

Choose **Set up AI review** in the generated report. Sign in and select a private document for usage tracking, or follow its comparison link for automatic association. Expand passages to preview draft wording, the candidate baseline with inferred values, terms, elections and uncertainty. Each authorization sends one batch to OpenAI through LeaseForms, up to eight body passages and 24,000 serialized characters. The request excludes original files, filenames, other document parts, saved answers and chat. Review omissions, oversized passages and excluded content manually.

The server reserves the Review assignment and price from SQL. No fallback model is used. Provider usage is recorded even if an answer fails validation. Check **AI usage** in the transaction before retrying. A quotation must occur in the corresponding draft text. Verify the interpretation independently. AI suggestions never approve changes or replace local findings. Download the report to preserve them before leaving the page.

### AI request limits

Open **AI Model Management > Request limits**. Default and administrator allowances start at 30 per UTC clock hour. Each web plan can override the default. Blank inherits and zero blocks reservations. Valid values range from 0 through 1,000,000. The SQL administrator setting takes priority over web plans. Changes use the dashboard revision check and history log. Pricing, payment terms and MCP reads are independent.

One reservation consumes one request across all private documents even if the provider later fails. The interview and comparison panel refresh the account balance after requests, on focus and at the hourly boundary. Guided entry and local comparison require no allowance. Existing counters are preserved on deployment and when limits change.

### Prompt cache performance

In AI Model Management, select **Caching**. Filter by month, task or model. Hit rate counts measured requests with any cached tokens. Reuse divides total cache reads by input tokens. The report compares each priced receipt with ordinary input pricing using its saved rates. Net savings equal read tokens times the difference between ordinary and cached rates, less written tokens times the difference between write and ordinary rates. Negative results indicate extra cost. Unpriced requests are excluded from money totals.

The [OpenAI caching guide](https://developers.openai.com/api/docs/guides/prompt-caching/) describes the explicit breakpoint on supported GPT-5.6 and later models. Use the default 30-minute write rate. The application still sends the reference on every turn. Later requests select up to 6,500 serialized characters of prior source excerpts within 24,000 characters of history. Review original documents for omitted context. These limits do not change stored evidence.

### Tenant information

Layout lease@3 adds a per-lessee Yes/No question with Always inclusion and places the existing healthcare election once under Tenants. The published layout uses a nonrepeating parent with repeatable lessee details and a separate healthcare subgroup. Existing drafts retain their saved layout. The one-time publication uses the Transaction Element Library and shared question revision workflows in a single transaction. Do not rerun on later layouts.

### Reusing parties and preferences

Open My documents > Party profiles & playbooks, or expand that panel in a saved document. Create a landlord or tenant, or use Save from document to capture an existing party. Review notice details and authorized signers. Give playbooks distinct names. Add a property description, guidance and individual preferences. Adding a field from a lease preloads its current answer when available.

In a document choose the profile, optionally choose a playbook and check each preference to copy. Confirm and apply writes the approved values to the current draft. Matching uses the party role and trimmed, case-insensitive legal name. Check the identity before confirming. Duplicate matches are blocked. Existing details and signer lists take priority. Resolve hidden or incompatible fields before retrying. Review guidance and the fields applied under Applied profiles and guidance. Normal AI consent covers applied answers. Unapplied library data and private guidance stay outside prompts.

Cloud SQL party_profiles stores one revision-guarded JSON record per user-owned profile, including up to 50 playbooks and 50 signers. Profile and draft revisions are checked independently. Removing the profile deletes its saved playbooks but leaves transaction copies and application history intact. Verify postgres privileges on party_profiles after installation.

### Interview profile suggestions

Analyze a letter of intent or enter a party name during intake. A matching legal name and role can surface a private profile in the conversation. Enter a project name, street address or property type in the playbook property field. The latest analyzed attachment can supply quoted property clues. Earlier interviews may only have the original address and project proposals. Verify the source and party details, select a playbook if multiple match, check desired preferences and confirm. Applying a suggested party also confirms the corresponding pending name. Dismiss hides a suggestion for the current turn in this tab. Manual selection stays available.

### Expense shortcuts

Open **Expense shortcuts** in a document or add one to a private playbook. A cited LOI suggestion opens the same editor. The seven choices establish working assumptions. Review the actual allocations and share provision before confirming. A playbook shortcut requires its own checkbox. Conflicting individual preferences and changes that would discard dependent answers are blocked. Review outstanding proposals separately.

| Starting point | Tax | Property insurance | CAM |
| --- | --- | --- | --- |
| Gross | Landlord | Landlord | Landlord |
| Single Net | Tenant | Landlord | Landlord |
| Double Net | Tenant | Tenant | Landlord |
| Triple Net | Tenant | Tenant | Tenant |
| Modified Gross | Choose | Choose | Choose |
| Base Year | Increases | Increases | Increases over actual CAM base year |
| Fixed Expense Stop | Above combined threshold | Above combined threshold | Above combined threshold |

NNN, Base Year and Fixed Expense Stop initially include the proportionate share definition in the shortcut editor. Gross excludes it. Confirm the actual share for each lease, including 100% when applicable. For a per-foot stop confirm the rentable area of the premises. A flat annual amount applies to the premises. One threshold covers the combined allocated costs. CAM can instead use an actual calendar base year. Review partial operations, missing invoices and unusual items before confirming a base. No increase is payable without a full supportable base or written substitute.

Open Expense shortcuts to change an active formula. Clear conflicting initial estimates or prior base years before switching. The new formulas share one administration clause with a 60-day statement period and 30-day settlement provisions. Standalone Common Areas version 2 corrects the audit threshold to five percent (5%). Older snapshots keep their original text and manual drafting flags. Review assembly accepts the saved intake history or an explicit expensePlan with corresponding confirmed answers.

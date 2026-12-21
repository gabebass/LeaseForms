# LeaseForms development roadmap

19 December 2026 • [Master requirements and architecture](architecture.md) • Intake reviewed at `ebc1d4d`

## Guiding principle

**LeaseForms is a published commercial leasing standard with software that enables people to use, negotiate and verify that standard.**

When prioritizing work, ask which part of the [guiding principle](architecture.md#guiding-principle) it advances. Can participants more easily use approved language, negotiate a specific choice or verify what changed? State how a user can demonstrate that benefit in the milestone's acceptance tests.

## Delivery priorities

**Current milestone — adaptive follow-up across the transaction.** The model ranks open questions across eligible topics and party records. The application rechecks those choices on every review. Extend testing to competing documents and more complex deals. The [conversation](../app/interview/conversation.tsx), [LOI reader](../app/interview/upload.ts), [server action](../app/interview/chat-actions.ts) and [review rules](../standard/intake.ts) implement the first workflow. Compare the model's extraction with synthetic source passages and the manual path before using client material. The [intake requirements](architecture.md#conversational-intake-and-document-uploads) and [clause review requirements](architecture.md#clause-review-during-ai-questions) govern this work.

Continue the reproducible standard configuration and hosted read-only MCP pilot in parallel. Neither complete Word assembly nor a hosted MCP launch is a prerequisite for testing intake. Keep independent release criteria for the library and a verified lease.

## Current implementation

The local SQL fixture returned 143 clause groups, 154 versions and 46 displayed families. These counts include 44 R107 source families and two additional expense families. Counts describe the reviewed snapshot, not release criteria.

| Workstream | Evidence in the repository | Remaining gap |
| --- | --- | --- |
| Shared Standard and catalog · R1, R7 | **Working.** [SQL snapshot](../cloud/feedback/clauses.mjs), [catalog](../cloud/feedback/catalog.mjs), [website](../app/library.tsx) and [assembly reader](../leaseforms/assembly/library.py). Dynamic index, unique display titles, search and variations. The [lease field layout](leaseforms-standard.md#field-groups) assigns all 127 field IDs to 37 groups in Cloud SQL. Nested party conditions and repeated signatories passed SQL checks. The [Transaction Element Library implementation](../app/admin/fields/manager.tsx) combines definitions, shared questions, local overrides, visibility and history. Browser checks cover tab switching, historical revisions, redirects and independent approval flows. The owner editor supports field revisions, group placement, ordering, parent conditions and repeat collections. SQL and browser tests cover draft review, publication and unchanged clause bindings. The [grouped interview](leaseforms-standard.md#lease-interview) and intake CLI share visibility and answer handling. Account drafts retain party and signer IDs across sessions. The current editor supports approved Automatic, Always and Never inclusion settings for new interviews. The assisted interview can use evidenced inputs for Never fields. The [element editor](../app/admin/fields/manager.tsx) publishes source preferences with the layout. The [interview](../standard/interview.mjs) carries those hints to web and assisted intake. [SQL tests](../cloud/feedback/admin.test.mjs) cover validation, approval, pinned snapshots and reset. Automatic calculation and additional extraction providers still require verification. Private profiles support explicit lookup and confirmation. Coverage of remaining assembly decisions is open. The [shared SQL definitions](leaseforms-standard.md#transaction-element-library) links 127 definitions to 56 clause versions in Cloud SQL. [Tests](../cloud/feedback/fields.test.mjs) cover rollback, ordered references and historical pins. | Cross-channel parity tests and explicit configuration identity. SQL, assembly, the website and MCP share canonical clause keys. The [migration test](../cloud/feedback/rekey.test.mjs) covers rollback and related records. The [lease tests](../tests/test_lease_versions.py) check historical pins. Production verification found 154 canonical IDs with matching approvals after 138 key changes. |
| Publication and history · R1, R2 | **Partial.** [Owner workflow](../cloud/feedback/admin.mjs) and [database](../cloud/feedback/clauses.sql) support drafts, approval evidence, new versions and lineage. [Visual question editing](../app/admin/questions.tsx) supports private drafts, preview and exact approval of labels, guidance and conditions. [Publication tests](../cloud/feedback/admin.test.mjs) verify historical rules and reject cycles. The [shared question library](leaseforms-standard.md#shared-questions) gives 127 field definitions independent prompt history. SQL and browser tests cover exact approval, two-clause inheritance, local override and reset. [Question navigation tests](../tests/question-navigation.test.mjs) cover published order, nested search, drafts and alphabetical browsing. Reader comparison and version-specific feedback exist. | Independent immutable standard releases, versioned logic, editorial rationale and impact, withdrawal handling, public reverse lookup, personal review history. |
| Version retention · R3 | **Partial.** [Lease selection](../leaseforms/assembly/versions.py) and [updates](../app/updates/updates.tsx) preserve pins, offer revisions and import explicit choices. | Local lease records and uploaded manifests do not provide a hosted history, configuration upgrade or conflict-aware negotiation merge. |
| Delivery channels · R7 | **Working locally.** [Standard operations](../leaseforms/standard.py) and [stdio MCP](mcp.md) search, retrieve, list variations, compare rendered text and suggest related clauses. | Related results are heuristic. A selected wording diff cannot verify an entire standard. The authenticated internal service is not an externally supported API or remote MCP offering. |
| Transaction and intake · R4, R6 | **Partial.** [Four-model schema](../leaseforms/schemas/crelease.schema.json), [office preset](../leaseforms/intake/presets/office.json), [question selection](../leaseforms/intake/guide.py) and [examples](crelease/README.md). [SQL visibility](leaseforms-standard.md#clause-question-visibility) drives website previews, clause intake and MCP. [Cross-channel tests](../tests/test_standard.py) cover changing party types and evidence requirements. | Persist revisions, evidence and participant permissions. Connect full R107 to canonical decisions. Extend extraction, adaptive follow-up and proposal review to more documents, repeated records and cross-source conflicts. |
| Assembly · R5, R6 | **Partial.** [Native maintenance](../leaseforms/assembly/maintenance.py), [deposit](../leaseforms/assembly/security_deposit.py), expense and bespoke modules coexist with the [full R107 review draft](crelease/r107-sql.md). | Full draft consumes source-style answers, emits Markdown and lists included versions and issues. It lacks complete per-occurrence verification and finished DOCX output. |
| Compare · R2, R5 | **Partial.** [Anchored maintenance review](crelease/maintenance-native/README.md), [bespoke tests](../tests/test_bespoke_placement.py) and clause redlines demonstrate pieces. | No comprehensive elections and deviations package for every family, returned Word reconciliation, or general negotiation timeline. |
| Workspace and partner delivery · R4, R7 | **Account drafts implemented.** [My leases](../app/interview/page.tsx) supports account-owned SQL drafts with autosave. [Tests](../cloud/feedback/leases.test.mjs) verify isolation, snapshot retention and stale write rejection. | Invitations, shared workspaces, hosted tools, partner adapters, licensing and organizational isolation remain open. |

The earlier baseline review at `a945350` used local PostgreSQL, 65 Python tests, nine Node tests and a real stdio client calling all five tools. It did not exercise a hosted MCP server or Word round trip.

**Original documents.** [Storage](../cloud/feedback/documents.mjs) keeps private originals with SQL lease references. [Lease documents](../app/interview/documents.tsx) provides review and verified downloads. [Tests](../cloud/feedback/documents.test.mjs) cover maximum size, stale drafts, isolation, duplicate retries and incomplete transfers. [Operations](leaseforms-standard.md#original-documents) covers retention and access. Earlier text-only uploads require the source file to be uploaded again.

**Session continuity.** [History](../app/interview/history.tsx) shows saved messages, displayed questions, source text and decision events. [Context selection](../standard/history.ts) includes prior uploads and older exchanges within a bounded request. [Tests](../tests/history.test.mts) cover older sources, partial context, unsent draft exclusion and legacy questions. Local Chrome testing covered saving an unsent attachment, resuming, review and reload. Retention and source deletion controls remain open.

**First intake implementation.** The [saved lease](../cloud/feedback/leases.mjs) retains extracted text, messages, cited proposals and review events under the existing owner and revision checks. The [SQL snapshot](../cloud/feedback/interview.mjs) pins approved equipment alternatives for new drafts. The guided form remains available. [Intake tests](../tests/intake.test.mts) cover evidence rejection, corrections, party identity and equivalent HVAC decisions with a message or an LOI. [Lease tests](../cloud/feedback/leases.test.mjs) cover isolation, quotas and saved history. A local Chrome check used synthetic TXT, DOCX and searchable PDF inputs and simulated OpenAI responses. It checked comparison, keyboard dismissal, unsent text, separate decisions and reopening. A live synthetic PDF check extracted eight terms with citations. Independent replacement and reimbursement decisions persisted on reload. The original HVAC follow-up was scripted. The revised [planner](../standard/intake.ts) uses ranked model suggestions and explicit requests for another question. [Tests](../tests/intake.test.mts) cover invalid targets, pending and deferred decisions, order changes and separate party records. Broader model accuracy and conflict handling need more coverage. See [setup and limits](leaseforms-standard.md#conversational-intake).

## Delivery sequence and exit checks

### Transaction Element Library migration · R1–R4, R6–R7

Adopt the [five shared components](architecture.md#platform-definitions-and-transaction-values) during the intake and reference release work below. **Implemented.** The [editor](../app/admin/fields/manager.tsx) and [classification inventory](transaction-elements.md) cover all 128 existing definitions. The [SQL migration](../cloud/feedback/schema.sql) supplies the baseline and subsequent layouts publish complete classification maps. [Admin tests](../cloud/feedback/admin.test.mjs) and the [128-element test](../cloud/feedback/tenant-healthcare.test.mjs) check approval, preserved bindings, counts and snapshot isolation. Local browser checks cover filtering, reloading a draft, approval and responsive layouts.

1. Extend the inventory to equipment choices and expense configurations outside the current SQL field definitions. Map each to a fact, deal term or derived value. Record type, unit, occurrence scope and permitted alternatives separately. Preserve existing identifiers, bindings, approvals and saved answers.
2. Manage elections as choices on deal terms. Keep their eligibility, dependencies and calculations in versioned rules. Retain review events as transaction history. No separate Decision Library is planned.
3. Use the same definitions in guided and AI intake, playbooks, assembly, comparison and MCP. Record the applicable definition revision, source, confirmation and occurrence for each transaction value. Pin the relevant elements, rules, clauses and template in each standard release.

**Exit check** — Use the same HVAC replacement element in two leases. Apply a private playbook preference in one and confirm a different LOI election in the other. Verify the appropriate wording in each, preserve both histories after a definition revision and confirm that neither deal changes the shared default. Check that two lessees retain distinct names and that changing a stop rate recalculates only the affected deal's annual stop.

### 1. Start a conversation from an LOI or message · R3, R4, R6, R7

1. Extend saved deals with revisions, source locations, competing assertions, decision events, permissions and pinned versions. Map existing answers to typed transaction elements with stable party and signer IDs. Keep existing drafts, CLI inputs and manifests readable.
2. Accept a synthetic LOI and free-form instructions in either order. Keep uploads private to the authorized deal. Check access, retention and provider handling before processing client documents. Treat document contents as evidence only. Report unreadable passages and allow manual entry.
3. Propose terms with supporting excerpts. Let the drafter accept, correct, reject or defer them. Validate types, dependencies and calculations in the application. Ask a focused follow-up about an unresolved issue, with **Review clauses** on that question from the first working example.

**Exit** — A synthetic LOI assigns routine HVAC maintenance to the tenant but leaves replacement open. Confirm maintenance and ask to resolve remaining HVAC duties. Verify that the model can ask about replacement without repeating the settled term. Request a different topic while replacement is open and check that the assistant follows that preference. Open the relevant approved alternatives directly from the question, compare the wording and return with a partially typed answer intact. Respond in ordinary language about both responsibility and reimbursement. Confirm the two decisions independently and trace each to evidence and the affected clause. Repeat from conversation alone and verify identical selections for identical confirmed inputs.

### 2. Expand evidence review and adaptive follow-up · R3, R4, R6

Add term sheets, correspondence, prior leases and reuse of previous deals. Support batch confirmation and corrections. Preserve source locations and distinguish extracted values, profile information, calculations and user decisions. Refresh open issues after each new source or changed answer.

**Exit** — An email conflicts with the LOI rent. Show both passages and ask which governs. Rejecting the proposed change preserves the confirmed deal. Accepting a correction records the decision and refreshes dependent amounts and questions. Reopen the deal and recover the evidence, including inactive answers. Test repeat parties, nested signatures, options, expenses, absent equipment and missing evidence.

### 3. Synchronize the workspace and clause recommendations · R1, R3, R4, R7

Keep conversation, editable terms, unresolved issues and the lease preview synchronized. Explain eligible approved variations and show the wording affected by a proposed decision before acceptance. Use the same element and clause operations for the website and authorized host integrations.

**Exit** — Test zero, one and multiple relevant provisions, an unavailable version and a new publication during an older draft. Compare displayed wording and version IDs with the pinned approved SQL records. Verify that AI explanations and proposed changes remain distinct from approved text. On mobile and by keyboard, open and close review without navigation, lost input or implicit approval. Switching between form and chat preserves the same confirmed answers.

### 4. Route focused questionnaires to participants · R4, R6, R7

Generate an editable questionnaire for unresolved issues within a participant's authority. Let the drafter review it before sharing, reserve legal decisions for the designated reviewer and hold replies for acceptance.

**Exit** — A broker, landlord, tenant and attorney see only authorized questions and evidence. Resolve a conflict, regenerate the questionnaire and verify that settled questions disappear. Trace accepted changes to affected provisions. Rejected replies leave confirmed terms unchanged.

### 5. Complete Word assembly and verification · R1–R6

Expand the reference configuration across the supported R107 scope. Exercise Word formatting early with numbering, conditional sections, schedules, repeating parties, signatures and exhibits. Preserve native decision evidence through formatting. Resolve or visibly block annual rent without source wording, the landlord-only broker spelling discrepancy, HVAC service frequency ambiguity, incomplete schedules and exhibit references. Require owner approval for substantive changes.

**Exit** — generate, reopen and inspect representative Word leases with the published baseline and recipient package. Return a document edited outside the platform and detect changed, inserted, missing, reordered and unmapped content. Check text and layout separately. Verify historical reconstruction after an upgrade. Never mark an incomplete draft final.

### 6. Complete collaborative review and delivery · R2–R5, R7

Connect the intake workspace to negotiation, redlines and Word downloads. Include personal changes-since-review reports. Keep access to a single clause independent of a deal.

**Exit** — complete a synthetic transaction from intake through negotiation and download. Reopen the original, inspect changes and confirm a recipient can verify the published baseline without seeing private notes. Measure time to identify deviations and the number of missed exceptions.

## Parallel workstreams

### A. Publish and reproduce one reference baseline · R1–R3, R5–R6

**Proposed first example** — an office configuration limited to maintenance, equipment replacement, expense recovery and a deposit. Reuse the [worked example](crelease/maintenance-worked-example.md) and [native profiles](../leaseforms/profiles). Mark its scope as partial. Do not advertise it as a complete standard lease.

1. Define a release record and immutable snapshot of clause IDs, hashes, alternative roots, element revisions, template revision, parameters, rules, defaults, dependencies, schema and renderer references. Add publication, withdrawal, approval, category, rationale and impact records. Keep imported dates and rationales unknown where evidence is absent.
2. Publish two test releases, including a rule-only change. Add an anonymous history page with exact wording, rule changes, redlines and reverse links. A reviewer can discover both releases from a clause version without signing in.
3. Assemble the same confirmed deal twice against release A after publishing B. Match expected instances, elections and evidence. Verify that a new deal resolves current approvals and an older deal retains A. Exercise retain, explicit upgrade, stale decision, conflicting bespoke edit and executed-document protection.
4. Produce separate terms, elections and deviation reports for the sample. Change a value, switch an approved option, insert a bespoke recovery cap, delete a provision and damage an anchor. Each change must land in the correct report. An unknown section prevents a clean result.

**Exit** — one checked-in synthetic fixture suite proves reproducibility, review coverage and the three comparison modes within the supported scope. Document unsupported cases.

### B. Pilot hosted read-only distribution · R2, R7

Can begin alongside milestone 1. Extract a versioned public service contract from the existing operations. Add authenticated HTTP and remote MCP adapters with scoped access, account isolation, usage records, rate limits, revocation and bulk extraction controls. Preserve free human access to published history. Keep service credentials and private editorial records behind the service boundary.

**Exit** — a test client outside the developer environment can invoke the same five tools without local cloud credentials. Compare website, API and MCP results for the same IDs and elections. Verify clean wording, explicit defaults, omission handling, draft exclusion and denied access after revocation. Pilot one provider after validating its terms and distribution requirements. Provider selection and public listing remain separate decisions.

## Further expansion

### Extend coverage and distribution · R1, R6, R7

Prioritize additional property configurations, the separate R108 source review, jurisdiction coverage, amendments and partner mappings from demonstrated demand. Evaluate Word integration, organization-specific standards, provider packages, embedded components and enterprise licensing. Preserve unrepresentable fields and identify mapping losses in partner round trips.

Use CLE and real estate CE pilots to test comprehension of elections versus deviations and recruit participants. Track qualified pilot requests, recurring workflow issues and support effort. Evaluate accreditation, pricing and partnerships before expansion.

**Exit per integration** — establish content rights, isolation, field mapping, compatibility tests, operational cost and measurable customer value. No commitment to a particular vendor or educational rollout.

## Maintaining the roadmap

Run the [local SQL setup](leaseforms-standard.md) and [MCP check](mcp.md). With local SQL selected, run `python -m unittest discover -s tests` and `node --test tests/*.test.mjs cloud/feedback/*.test.mjs`. Run `node --experimental-strip-types --test tests/intake.test.mts` for the conversation rules. When advancing a milestone, link the implementation, tests, limitations and release evidence. Keep policy decisions in the [master](architecture.md).

## AI usage by transaction

The web interview exposes recorded tokens, estimated cost and per-request details in AI usage on the private lease. Owner-only AI Model Management is backed by Cloud SQL. It includes task assignment, provider checks and history, independently versioned plans, enrollment and monthly cost, charge and estimated margin reporting. The MCP adapter supports opt-in metered catalog reads. The default local tools remain unmetered.

Verification covers the production build, SQL-backed owner UI at desktop and mobile sizes, an assignment change and reload, receipt replay, mid-request pricing changes, duplicate MCP events, cancellation and historical statement preservation. The official Markdown table parsed successfully. Synthetic browser data retained the same 3,300 tokens and $0.006675 estimate after sign-in.

AI Model Management includes default, administrator and web plan hourly limits. [SQL integration tests](../cloud/feedback/ai-admin.test.mjs) verify precedence, exhaustion, zero limits, plan transitions and reset behavior. The [shared balance display](../app/quota.tsx) covers interviews and document review.

[Party profiles and playbooks](../app/interview/profiles.tsx) work from My documents and inside the interview. [SQL tests](../cloud/feedback/profiles.test.mjs) cover isolation and stale writes. [Application tests](../tests/profiles.test.mts) cover independent tenant status, conflicting answers and selected preferences. Browser verification reused an entity and signer with different retail and office defaults and preserved the first lease after a profile edit. [Interview matching](../tests/party-match.test.mts) suggests saved parties and property playbooks after intake. Browser tests verify the review step, opt-in preferences and a single saved party after reload. Sharing across accounts remains outside this release.

[Expense shortcuts](../app/interview/expenses.tsx) support seven structures, private playbook preferences, source-linked LOI recognition with editable stop amounts, units, rentable areas, covered categories and CAM base years, pinned clause previews and transaction history. [Recognition tests](../tests/expenses.test.mjs) and [SQL fixture tests](../cloud/feedback/fields.test.mjs) cover source evidence and actual clause output. [Approved expense formulas](crelease/expense-stop-cam-base-year-draft.md) are available for new snapshots, playbooks and review assembly. The [owner release](../cloud/feedback/expense-release.mjs) runs once inside an operator transaction after question migration, using the SQL clause owner's account ID. Verify all four current versions before committing. Publication retains Common Areas version 1. Broader operating expense pools and automated reconciliation remain open.

The [tenant information layout](../cloud/feedback/tenant-healthcare.mjs) groups repeatable lessee details and the separate healthcare election. [Integration tests](../cloud/feedback/tenant-healthcare.test.mjs) verify independent answers for two lessees, unchanged clause definitions and preserved prior snapshots.

The [caching dashboard](../app/admin/ai/cache-report.tsx) aggregates historical usage by UTC date, model and task. Net provider estimates include read discounts and write premiums. Tests cover breakpoint placement, older models, source selection and historical rate changes. Browser checks exercised a saved upload, follow-ups and the owner dashboard with synthetic usage.

Remaining work includes provider invoice reconciliation, payment collection, subscription lifecycle integration with a payment processor and mandatory authentication and entitlement enforcement for a hosted commercial MCP gateway. Review and drafting remain future AI tasks. Keep private usage and commercial terms out of public clause responses.

## Document navigation

The homepage, template chooser, private document list, clause index, integration guide and owner navigation share a single identity. Browser checks cover mobile menu navigation, homepage search, client-side transitions, the sign-in return path, the owner tools and reopening a draft. Next, define document-specific fields, clause applicability, creation and assembly rules for each additional template. Keep those templates marked as planned until each has a tested workflow.

## Template Library and comparison

The owner manages the SQL catalog through `/admin/templates`. Only available entries bound to a supported workflow can create a draft. Commercial lease is the only implemented interview. Each additional document type needs tested fields, clause applicability and assembly before launch. SQL tests cover duplicate names, stale submissions, hidden templates and preserved historical titles. Browser tests cover adding, listing and withdrawing a planned type.

The homepage and `/compare` support single-clause and Word draft review by exception. The browser generates a consolidated report from approved clause versions, including the versions available from a saved interview. A fictional DOCX pair exercised amount capture, option identification, altered wording, an omitted clause, a table, tracked changes, an extra provision and a header. A longer 276-paragraph fixture exercised coverage, and the browser check verified HTML export and print rendering. Unit tests cover overlapping categories, evidence limits, order changes, duplicate and missing clauses, table boundaries and exclusions.

The [optional review panel](../app/compare/review-panel.tsx) lets signed-in reviewers preview and authorize a batch of passages. The SQL Review assignment controls each call. Verified draft quotations, suggested classifications, explanations and follow-up questions accompany the local report and its exports. [Tests](../tests/ai-review.test.mts) cover malformed, missing and misattributed evidence. Coverage is limited to selected excerpts.

Remaining work includes full transaction baseline manifests, exact document anchors, richer support for repeated records, images and complex Word fields, separately verified deal schedules, negotiation history and persistent review decisions. Current automated findings require human verification.

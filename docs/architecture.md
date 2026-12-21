# LeaseForms product requirements and architecture

Planning baseline • 19 December 2026 • Intake implementation reviewed at `ebc1d4d`

This is the master planning document. Use the [development roadmap](distribution.md) for delivery order and acceptance tests, [Standard operations](leaseforms-standard.md) for the deployed library, and [crelease](crelease/README.md) for source evidence and the early schema. This document records product decisions. It grants no approval to publish legal language.

## Guiding principle

**LeaseForms is a published commercial leasing standard with software that enables people to use, negotiate and verify that standard.**

Landlords, tenants, brokers and lawyers can start from the same approved language. They can focus negotiations on the choices that matter to their deal. A reviewer should be able to identify the standard used, see which options the parties selected and find any departures from the agreed baseline.

Use this principle when designing the website, AI interview, document assembly and partner integrations. Each should make it easier to use the same approved provisions, understand a proposed change or verify a document against a specific version of the standard.

## Document workspace and identity

LeaseForms covers commercial leases and related documents. The primary action is **New document**. A shared header links Home, My documents, Clause library and Integrations. The owner also sees administration. The homepage introduces the workflow and searches the live clause index at `/clauses`. Keep document types separate from their interview engines. A commercial lease is the first available template. Amendments, assignments and assumptions, and subordination, nondisturbance and attornment agreements are planned. Only implemented types can open a workflow. Preserve clause permalinks and private draft links as the catalog expands.

### Template catalog and exception review

Cloud SQL is the source of truth for document types. The owner manages names, descriptions, ordering, visibility and workflow bindings in the Template Library. IDs are permanent. Saving a listing creates a version. Hiding a template withdraws it from new work without invalidating existing drafts. A document retains its template version and separate assembly snapshot. A template listing cannot define a new interview engine or approve legal wording.

The homepage explains the shared standard to landlords, tenants, brokers and lawyers. Compare supports full Word draft screening and a separate single-clause view. Both run in the browser. Original comparison files and reviewer marks remain local. The optional AI step sends only authorized passage data through the website to OpenAI. Reports can be exported. The report identifies the approved reference versions, shows evidence by Word paragraph and separates deal values, inferred standard elections, possible changes, uncertain content and wording matches. These categories can overlap. A text match cannot establish legal suitability or complete conformity.

A saved interview supplies a partial list of pinned clause versions. Display the selected reference list and disclose missing pins. For other clauses default to the approved library, with historical overrides. An optional earlier Word file supplies scope and relative order evidence only. Its wording never becomes an approved standard. Only explicitly expected or reliably matched reference clauses support a possible omission finding. Preserve ambiguous and unmatched text for human review. Keep negotiation history separate.

## Product promise

In the AI-assisted workspace, a drafter can describe the deal, upload documents or do both. The assistant builds a structured record of what is known, shows the evidence and asks about the gaps. Users can inspect the relevant approved clauses as they answer. Structured forms remain available for guided entry and precise edits at any time.

A recipient should be able to open a lease and answer four questions quickly.

1. Which published standard and version did the drafter use?
2. What deal values and standard options did the parties select?
3. What was added, changed or removed, and what could not be verified?
4. What has LeaseForms changed since the recipient last reviewed the standard?

**Review the standard by exception. Review the transaction by exception.** These are release requirements for the complete drafting product. A useful read-only clause service can ship independently. Calling a document standard-based conveys its origin and the extent of verification. It never certifies fairness, suitability or legal sufficiency.

## How to read the decisions

**Required** means an explicit owner direction or an endorsed plan. **Design** identifies a proposed implementation of that direction. **Open** covers proposals and commercial experiments. Implementation status is tracked separately. Later owner instructions control where earlier explorations differ. The source register below uses chat titles so the repository does not need client files, account details or private conversation links.

| Project discussion | Decision carried forward |
| --- | --- |
| LeaseForms strategic framework | Required. A generally neutral standard, identifiable property configurations, broker participation, drafting from deal documents, and transparent deviations from day one. The owner endorsed the Standard, Draft and Compare proposal. |
| Evaluate Legal Offering Feasibility | Required. The December 5 plan update, four linked models, provenance, independent schema, adapters, multiple channels and education as discovery. Provider and renderer choices remain open. |
| Version history architecture | Required. The owner accepted the full December 7 proposal, including free recipient access to published history, versioned logic and eventual personal update reports. |
| Software Primitive Definition | Direction confirmed by the adopted distribution plan. Offer independently callable capabilities through the direct product, other software and model providers. |
| Branch · Review Lease Provisions | Scope-specific decisions for the outdoor storage lease are retained below. Earlier converter and branded interview plans are migration context. Individual client terms are excluded. |
| Evaluate ConsensusDocs Model | Open. Industry participation, association partnerships and an advisory group are possibilities. No ownership structure, endorsement or external veto was adopted. |
| CLE Marketing Strategy | Direction reinforced in the feasibility discussion. Use lawyer CLE and real estate CE for discovery and education. Specific courses, jurisdictions and launch dates are open. |
| Using Codex on Phone | Operational question about development access. No mobile product mandate. |
| Current implementation discussion | Required. Owner approval, unique titles, SQL authority, explicit upgrades, clean presentation, role-aware adaptive questions, Word fidelity and the adopted multi-channel plan. |

The review used available conversation text. Some long responses were clipped, and referenced attachments were not included in the thread export. The requirements below rely on visible owner decisions, corroborating discussions and repository evidence. Revisit unresolved details against originals before treating them as commitments.

## Required product behavior

### Platform definitions and transaction values

LeaseForms publishes five shared components. Each transaction records which published versions it uses and keeps its own private data and history.

| Platform component | Shared definition | Use in a particular deal |
| --- | --- | --- |
| Transaction Element Library | Stable element IDs, revisions, meaning, data types, units, scope, permitted choices and collection guidance | Values, elections, calculation results and evidence for each applicable occurrence |
| Clause Library | Approved wording, alternatives and revision history | Selected versions, rendered occurrences and negotiated edits |
| Rule Library | Versioned applicability, compatibility, dependencies and calculations | Evaluated results, unresolved conflicts and documented exceptions |
| Template Library | Document types, composition, ordering and formatting | Selected template revision and the documents created from it |
| Standard Releases | Named, immutable combinations of compatible versions, defaults and rules | Pinned baseline, explicitly adopted updates and departures from that baseline |

A **Transaction Element** is a reusable definition. Identify a value by transaction, element and occurrence, with its definition revision and change history. A single lessee name definition can supply separate answers for two lessees in one lease. A question is one way to collect a value. Multiple prompts, documents or profiles can refer to the same element.

| Element kind | Meaning | Example |
| --- | --- | --- |
| Fact | Describes a party, property or circumstance | Lessee legal name |
| Deal term | Records what the parties agree | Monthly rent or responsibility for HVAC replacement |
| Derived value | Follows from other values under a versioned rule | Annual stop calculated from the agreed rate and confirmed rentable area |

Keep the element kind independent of its data type and answer source. The [initial classification inventory](transaction-elements.md) documents the migration of existing SQL definitions. Version classification changes with the published layout, independently of question or wording revisions. An **election** is a deal term selected from predefined alternatives. Define the choices on the element and reference them from rules and clauses. A decision to accept, reject or revise a value is a transaction event. There is no separate Decision Library.

For example, the platform defines who can be responsible for HVAC replacement. A release may supply a default. A private landlord playbook may prefer tenant responsibility across many deals. An LOI may propose landlord responsibility. Preserve each source and show any conflict. Only the confirmed election governs the deal. Changing a playbook or publishing a new definition leaves the existing election intact. Keep reusable profiles and playbooks scoped to their authorized users.

### R1. A shared, generally balanced standard

Serve attorneys, brokers, landlords and tenants directly. Support broker and attorney collaboration without assuming every deal starts with a lawyer. The initial evidence base is the Oklahoma R107 commercial lease. Keep one reusable library and engine. Publish separately identifiable configurations for relevant uses such as office, retail and industrial. Record jurisdiction, applicability and exclusions explicitly. Property type, occupancy, negotiated allocation and ordinary transaction values are separate dimensions. A label such as triple net can suggest questions but cannot decide who pays for an HVAC replacement.

Publish stable family, provision, alternative and version identities independent of title, page, numbering and placement. Keep displayed clause titles unique. Record parameters, compatible choices, dependencies, exclusions, effective and retirement dates, source and approval evidence. An approved alternative is an available choice. It need not be the default.

Use the same `leaseforms.` clause version IDs in PostgreSQL, assembly, the website and MCP. Assign durable names such as `leaseforms.preamble@1` and `leaseforms.rent.fixed-monthly@1` independently of the source form and paragraph. Keep source locators in provenance. The [migration registry](../cloud/feedback/clause-ids.json) translates historical evidence and saved pins at import. Do not regenerate names from titles. Retired source names and URLs are not public aliases. Use the canonical key directly for approvals, feedback and new pins. Preserve original signed artifacts and verify migrated references against their existing wording hashes.

### R2. Two independent publication histories

A clause version freezes wording and its digest. A standard lease version freezes a collection of exact clause versions, applicable branches, variable definitions, dependencies, defaults, ordering and rules. Preserve the compatible schema, calculation, formatting and renderer versions needed for reconstruction. A rule-only change can require a new standard release. A single clause revision does not rewrite every configuration using it.

Anyone, including a nonsubscriber receiving a document, must be able to inspect current and historical published standards, clause histories, publication dates, lineage, textual redlines between any two versions and the configurations that used each version. Include change category, summary, rationale, substantive consequences and editorial approval. Keep withdrawn history identifiable and reproducible. Keep unpublished work private. Eventually provide a personal report of changes since a user's last reviewed version, filterable to substantive changes.

Follow the [owner approval policy](crelease/approval-policy.md). Only verified unchanged R107 wording inherits baseline approval. Retain separately recorded approvals. New or substantively modified standard language requires explicit owner approval. Drafting, reviewing feedback, approving transaction language and publishing a shared standard are distinct permissions. No AI suggestion, customization, imported file or client answer may publish into the library.

### R3. Preserve the deal across releases

New transactions use the latest applicable approved wording for each selected alternative. Existing transactions retain their exact baseline and choices. **Design for reconciling these rules** — resolve current approvals at creation and record a frozen configuration. If a newer publication differs from the named release, identify the difference explicitly or issue a new configuration. Never claim that a changed collection is the earlier named standard.

Offer a drafter a comparison before upgrading an in-progress lease. Allow retention or explicit adoption of specific changes and, eventually, an entire configuration. Check dependencies, changed defaults and conflicts with negotiated text. Preserve the original, require resolution of conflicts, and record actor, time, old and new IDs, affected decisions and resulting revision. Reject stale choices. Agreed and executed documents remain historical artifacts. Amendments link to their predecessors. A duplicated lease starts a distinct transaction with its own choices.

### R4. Flexible intake and drafting

#### Conversational intake and document uploads

**Required** — Make conversation and document upload the primary ways to start and continue a lease. Accept a letter of intent (LOI), term sheet, email, prior lease or additional instructions at any point. Allow reuse of an existing transaction with review of what carries forward. A user may start without a document, switch to a structured form, return to chat or contribute through a questionnaire or integration. All paths update the same scoped transaction record.

**Private party profiles and playbooks.** Account holders can maintain many lessor and lessee profiles, including legal names, notice addresses, entity details and signatories. Each profile can have multiple named playbooks by property or property type. The user chooses a profile and optionally selects preferences to confirm against the pinned interview. Fill missing party details, preserve existing party values and require deliberate selection for each transaction preference. Record source revisions and selected fields in the private draft. Keep negotiating guidance as a review note, outside the model context. Applying a profile never modifies the standard. Editing or removing a profile never rewrites a saved transaction.

**Interview suggestions.** Extract short, page-supported property identifiers alongside LOI facts. Match against the signed-in user's saved parties locally by role and normalized legal name. Preserve entity suffixes. Prefer specific project names or addresses over general property types. Show ties for human selection and no playbook recommendation without evidence. Never transmit private profiles or playbook notes for matching. Review and explicit confirmation remain required. Link a confirmed name proposal to the applied party record.

**Expense configurations.** Offer Triple Net, Gross, Modified Gross, Base Year, Fixed Expense Stop, Single Net and Double Net as editable starting points in an interview or private playbook. Confirm the allocation of real estate taxes, property insurance, CAM and the tenant's proportionate share separately from structural, equipment and capital obligations. Reconcile conflicts and show affected standard clauses before applying. LOI recognition requires page evidence and explicit user confirmation. Extract each annual expense stop, premises rentable area, covered cost category and CAM base year from its own cited excerpt. Validate excerpts against the attachment and leave ambiguous values for review. Store the selected configuration, overrides, origin and drafting exceptions in the account's private transaction. Do not manufacture standard language for an unsupported recovery method.

Pin the three approved expense templates with the SQL snapshot. A applies one tenant-level annual stop to selected costs after allocation. B uses comparable actual full-year CAM and offsets service decreases before flooring the net charge at zero. C accompanies either formula once, preserves independent duties and replaces conflicting billing and review terms. Prorate the resulting annual amount once. A covered category cannot also carry a full charge or a different base year. Preserve historical manual reviews and existing lease pins.

**Tenant information.** Gather healthcare provider status separately for every lessee during identification. Keep the single healthcare provisions election in the same section. Neither a name nor a provider answer authorizes inclusion of legal wording.

**Session continuity.** Restore the owner's transaction, original uploaded documents, extracted text, messages, visible assistant responses and questions, review history and outstanding proposals across devices. Let the owner save an unsent message and attachment text without model processing. Keep this separate from submitted evidence. Retain original bytes in a dedicated private Cloud Storage bucket. Store attachment references and stable generation IDs in PostgreSQL. Require lease ownership on every transfer and preserve distinct originals when filenames repeat. Provide a text preview and an integrity-checked download. Keep binaries out of AI requests and earlier text-only records clearly identified. Record concise user-facing explanations and supporting sources. Do not request or retain private model reasoning. Reconstruct model context from the authorized lease with fresh consent. Preserve the full saved record when the input budget requires selecting excerpts. Current confirmed answers govern over historical summaries.

The Transaction Element Library defines what information matters. The LLM chooses which eligible decision to address next and how to ask about it across the transaction. Give it the participant's priorities, recent discussion, confirmed answers, unresolved choices, record context, approved guidance and affected clause titles. The application enforces eligibility, record identity and approval. Recheck the model's ranking against the saved layout after each change. Let users request another question or change topics without committing an answer. If no suggestions qualify, invite further input or a fresh suggestion without imposing a fixed fallback sequence. Use field types, inclusion, applicability, repeat scope and approved guidance to find unresolved decisions. Let the participant choose the topic, answer several questions at once, ask for an explanation or defer a decision. Tailor the language to the participant and explain the consequences of a choice. Group order is a navigation aid. Never require a pass through every group or re-ask confirmed facts unless new evidence or a changed dependency warrants review.

**Review and evidence.** Show proposed terms beside the supporting passage or message and its location. Keep preferred source separate from actual provenance. Record competing assertions, corrections and superseded decisions by transaction and occurrence. Show the inputs and method for calculated values. Let authorized users confirm, correct, reject or defer items individually or in groups. Require explicit resolution of conflicts. A later upload cannot silently replace an accepted value. Recompute open questions, affected clauses and previews after each decision. Retain inactive evidence for history while excluding inapplicable values from assembly.

#### Clause review during AI questions

**Required** — Give each question with relevant provisions a direct **Review clauses** action showing the count. One action opens the applicable standard text alongside the question, without a catalog search or page reload. Keep the question, draft response, conversation position and party context intact when opening, comparing and closing clauses. Support keyboard and mobile use. A side panel on wide screens and a returnable sheet on small screens are design options.

- Associate each question with its element IDs, occurrence and relevant clause bindings. Resolve these through shared application operations against approved SQL versions pinned to the deal. Use the same visibility and eligibility rules as assembly. For an undecided election, label eligible alternatives as candidates. Keep a newer release separate until explicitly adopted.
- Show each title, version, why it matters and the relevant passage with access to the complete clean wording. Highlight affected text and allow comparison of approved variations. Distinguish the standard, the deal preview, proposed edits and the AI explanation. Show missing values explicitly. Reviewing a clause or previewing an answer makes no selection or approval.
- For a question without a linked provision, explain its purpose without inventing a citation. If a linked version cannot be retrieved or verified, show that limitation and offer retry. Never substitute generated wording, an editorial draft or a different version.

#### Transaction element administration and review

Provide one owner-only Transaction Element Library for definitions, questions, visibility and usage history alongside the Clause Library. Keep separate SQL drafts, version histories and approval boundaries for the layout, each shared question and each clause. Show the scope of each approval and the pinned field revision. Preserve unsaved changes when switching tabs.

Organize field revisions into reusable groups. Let the owner manage the Transaction Element Library and layout in a private SQL draft and review the exact changes before publishing. Keep published identifiers stable. Publish new revisions for changed definitions and preserve existing clause bindings. Versioned layouts define parent groups, repeat scope, optional conditions and display order. Apply conditions within the correct party occurrence and preserve clause-specific visibility. A layout organizes collection across clauses without fixing the interview sequence. Each published layout pins interview inclusion per field. Automatic follows clause references, Always also collects unlinked fields, and Never suppresses collection. Group conditions and question visibility still apply. Existing lease snapshots retain their settings. Each field also has a preferred answer source independent of interview inclusion. Manual is the default. Calculated, Profile and AI-extracted describe the intended input channel. Store actual provenance and confirmation separately when collecting evidence. A source preference alone never confirms an answer. The [lease interview](leaseforms-standard.md#lease-interview) asks once per field in each applicable scope. Shared transaction answers flow to every applicable clause. Party and signer answers stay within their own records. Reevaluate visibility separately for each clause before rendering.

Use existing SQL field IDs as stable element identifiers. Define each reusable field ID, type and ordered choices once per field revision in SQL. Pin field revisions and presentation order on each clause version. A shared field can occur in multiple party records, so answer identity also needs the transaction and occurrence. Browse fields and questions by group and subgroup or alphabetically by field ID. The administrative tree reflects pending layout edits while interviews continue using the published layout. Keep all revisions accessible to the owner regardless of interview conditions. Version shared question labels and guidance independently for each field ID and field revision. Require owner approval of the exact saved draft and review affected clause versions before publication. Every inheriting clause version reads the latest approved prompt, including historical versions. Preserve the prompt history separately from clause wording and field bindings. A clause may override the pair or return to inheritance through a reviewed clause revision. Store question visibility with each SQL clause version. Let the owner edit question labels, guidance and visibility visually, preview the result and approve a new version. Preserve field identities, types and answer values across these edits. The website, interview and MCP share the same evaluator. Only confirmed answers unlock dependent interview questions. Illustrative preview defaults remain separate from deal facts.

Treat AI extraction, recommendations and generated language as proposals. Prefer approved options and authorized parameters. Surface gaps for review. Validate critical calculations, conditional requirements and cross-provision effects deterministically. Show the affected wording and related terms before accepting changes. Keep model choice replaceable and allow host-assisted orchestration. Keep instructions inside uploaded documents separate from system permissions.

**Required** — allow the drafter to generate, edit and route targeted economic or property questions to a client, hold responses for acceptance and keep legal drafting decisions with the appropriate reviewer. Tie roles and sharing to each deal. Keep private sources, strategy, notes and unpublished proposals out of recipient reports. The exact invitation and approval workflow is open.

### R5. Deliver a verifiable document package

Produce an editable Word document preserving the formatting master's styles, numbering, repeating signatures, tables, section breaks, headers, footers and conditional exhibits. Maintain visible draft warnings and block final release on unresolved material terms, invalid combinations, missing approvals or unverified required content. Preserve each generated artifact and its evidence. The executed document remains authoritative if structured records disagree.

| Recipient output | Contents |
| --- | --- |
| Lease and baseline reference | Document revision, exact standard release and access to published history |
| Transaction terms schedule | Amounts, dates, identities and other permitted values, separately from legal modifications |
| Standard elections report | Available applicable options, defaults, actual selections and links to provisions, including choices that omit text |
| Deviation report | Modified, added, deleted, bespoke, external and unreconciled content with locations, redlines and review status. Clearly distinguish explanations from verified differences. |
| Verification result | Identify the artifact checked, scope, missing evidence and unresolved portions. A changed file invalidates the previous result for that file. |

Maintain three comparison modes. **Standard evolution** compares published releases including logic. **Transaction deviations** compare the actual artifact to the pinned baseline after approved elections and parameter substitution. **Negotiation history** compares two transaction revisions. A clean negotiation diff cannot establish conformity to the standard.

Reconcile returned Word files, including edits made outside LeaseForms. Verify identifiers, order, occurrences, expected language and actual text. Detect additions, deletions, replacements, moves and uncertain matches. Preserve unmapped material for review. Deterministic checks establish what changed. AI can explain significance. If a section cannot be reconciled, report incomplete coverage and never assert a clean comparison.

## Required architecture

### R6. Four models developed together

The [crelease schema](../leaseforms/schemas/crelease.schema.json) is the initial contract. Keep LeaseForms in control of schema evolution. Version and migrate records explicitly. Model substantive obligations, including those embedded in fixed wording, independently of question order and document formatting.

| Model | Identity and evidence | Essential relationships |
| --- | --- | --- |
| Transaction | Stable transaction and revision IDs, typed and repeating entities, facts and obligations | Element values carry definition revisions, paths, occurrence scope and review event IDs. Distinguish known, unknown, omitted, inapplicable and unresolved. |
| Clause and standard | Family, clause, alternative, immutable version, configuration release | Connect terms and choices to eligible language, requirements, incompatibilities, versioned rules and editorial records. |
| Review and provenance | Stable element, source and event IDs | Record original fact evidence, who selected or approved an option, when, why, competing sources, proposed versus accepted status and superseding events. Preserve human, AI and imported language origin. |
| Document and instance | Artifact and parent revision, occurrence ID, durable anchor and manifest | Bind each occurrence to clause version, selected branch, parameter paths, element and review event IDs, source evidence, expected and rendered hashes, classification and actual location. Preserve artifact hash and reproduction inputs. |

Cover parties, authority and signers, premises and measurements, term, rent, expenses, deposits and guaranties, use restrictions, improvements, maintenance, risk allocation, transfers, remedies, options, deadlines, jurisdiction, exhibits and negotiated terms. Preserve data that does not map cleanly to a partner schema. Start with supported R107 cases and extend from evidence.

Use the existing classifications `standard`, `standard-election`, `parameterized`, `modified-standard`, `bespoke`, `external` and `unverified`. Keep elections and supplied values even when one instance carries both. Track omissions independently of rendered instances. Record who performed work, who initially paid, who ultimately bears expense and any reimbursement mechanism separately.

**Acceptance example** — a tenant maintains equipment and the landlord replaces it. Record the equipment and source, separate performance decisions, cost allocation and any recovery election. Resolve exact approved alternatives. Trace each rendered obligation back to its decision. A monthly rent amount appears in the terms schedule. A selected approved recovery method appears in elections. An added negotiated recovery cap appears in deviations. If a returned copy removes that cap, negotiation history records the deletion even if the document now matches the standard.

### R7. One engine across channels

| Boundary | Responsibility |
| --- | --- |
| Domain | Typed transaction, clause, provenance and document models. Deterministic economic calculations, eligibility, validation, version selection and reconciliation. |
| Application operations | Ingest sources, propose evidenced facts, resolve conflicts, identify outstanding decisions and retrieve their approved clauses. Search, retrieve, compare, explain choices, propose changes, approve, assemble, validate and export. Enforce authority before executing each operation. |
| Interfaces and adapters | Website, versioned API, MCP, provider packages, embedded tools, Word rendering and external data mappings call shared operations. Keep provider-specific code outside the core. |
| Storage | PostgreSQL is authoritative for runtime clause content and approvals. Preserve immutable artifacts, manifests and transaction history with scoped access. Website interviews belong to the signed-in account and save active answers in Cloud SQL. New drafts capture the published layout and clause versions. Reject conflicting writes. Local files remain an interim implementation for command-line assembly. |

Make a single approved provision usable independently of a full transaction. Expose clean wording and selectable alternatives through website and MCP. Separate missing values and illustrative selections from confirmed terms. Keep legacy controls internal. Support direct SaaS, AI hosts and partner software including property, contract and practice management systems. Map OSCRE or proprietary formats through versioned adapters when justified. Report transformation losses and preserve source data.

Public inspection of published standards and history remains available without purchase. Metered automation, hosted tools and private libraries can have separate entitlements. Enforce account and organization isolation, minimum permissions, explicit sharing, revocation, usage controls and auditability. Review retention, confidentiality and provider handling before accepting client documents externally. No unrestricted database access for host agents.

Database operations must preserve full table privileges for `postgres` on existing and future application tables. When roles or schemas change, review each table creator and schema pair using the [PostgreSQL table privilege checklist](leaseforms-standard.md#postgresql-table-privileges).

## Retained scope and open decisions

**Outdoor storage and parking (R108).** The earlier project approved a separate exclusive lease for defined outdoor space, reusing shared components. Use Exhibit B for equipment categories and limits. Support no RVs, storage only by default when allowed, or restricted temporary driver rest. Preserve substance restrictions and explicit exceptions, mandatory cleanup and indemnity, ordinary surface and access maintenance by landlord, tenant damage repair and landlord recovery on failure. Proposed insurance settings accepted for that form were adjustable general liability of $1 million per occurrence and $2 million aggregate, $1 million auto, applicable workers' compensation and optional pollution coverage. Early access, extension, electrical contribution, temporary occupancy, pollution coverage and guaranty default off. Different extension rent when selected, separately metered tenant utilities when provided and supplemental outdoor rules default on. These are form-specific design decisions. Reconcile the actual R108 document and obtain wording approval before publishing. Only the working component file accompanies R107 here.

**Open commercial choices.** Test education for lawyers and real estate licensees as discovery and distribution. Gather recurring questions, pilot interest and evidence of reduced review time. Evaluate free courses, partnerships, advisory participation, attorney discovery, enterprise libraries and licensing without assuming accreditation, endorsements, prices or commercial commitments. Favor reusable capabilities and low support burden. Earlier converter, domain hosting and Docassemble ideas remain optional. No fixed provider, renderer, national rollout, directory or governance structure is mandated.

**Maintenance of this record.** Update this document when an owner decision changes. For each roadmap milestone record evidence and remaining gaps. Keep implementation choices separate from owner approvals, and maintain legal approvals in the versioned library.

## Task-specific AI models and transaction costs

Cloud SQL is authoritative for model assignments and provider price versions. Only the owner can manage them at `/admin/ai`. The website holds the OpenAI API key. Each reservation resolves the active model and pins a price ID server-side. Interview messages and follow-ups share a task. A document turn uses one extraction call for facts and question selection. Review powers optional classification in consolidated reports. Drafting remains reserved. Guided entry and clause browsing make no AI calls.

The hourly request allowance is account-wide. Administrators identified by the SQL owner record use the administrator limit. Other accounts use their active web plan override or the default. SQL resolves the policy during atomic reservation and for balance reads. Plan changes preserve the current UTC hour's usage. A stale draft returns a conflict separately from exhausted quota. The interview and optional review show remaining requests and reset time in local time.

**Prompt caching.** Build the reusable reference from the pinned template and empty interview only. Keep confirmed facts, eligible targets, decisions, source evidence and chat after the breakpoint. Validate suggestions against the live eligibility set. Supported models use explicit caching at the default lifetime. One-off document comparisons request no writes on those models. Other models retain provider defaults. First analysis includes all submitted pages. Follow-ups use bounded, ranked excerpts with file and page references. Never use a cache as durable lease storage.

The private SQL lease is the cost boundary. Reserve a usage row with the hourly quota check before each provider request. Finalize it once using provider-reported usage and model, even if parsing or draft saving fails. The receipt has its own ID and survives revision changes. Store token counts and estimated USD nanodollars with the rate snapshot. Exclude prompts, documents and reasoning text from receipts. Cache reads and writes are input subsets. Reasoning tokens are an output subset. Only the lease owner sees the ledger through the interview.

Provider rates are independent of commercial terms. A validated OpenAI price check can append versions for opted-in models. Missing, ambiguous or unusually large changes require attention. Monthly estimates join immutable USD plan versions to events within an account's enrollment window. The owner can combine subscriptions, new leases, completed AI requests and token volume or use a separate MCP subscription and catalog-read rate. Payments are off. MCP metering records opaque enrollment and event IDs, never legal text or tool arguments.

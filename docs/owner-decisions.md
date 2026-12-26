# Owner Decision Register

Open Admin → Owner Decision Register at `/admin/decisions`, or open a topic and select View decisions for this topic. The owner session is required. Search by item, subject, ID or source. Global policies appear alongside topic results. Include superseded decisions to trace revisions.

## Before drafting

Run the drafting skill's read-only review with item IDs, topic IDs and related phrases. For example, from a configured review session run `node cloud/feedback/review-cli.mjs --sql "consequential|limitations-of-liability"`. Inspect decisionRegister.current and historical, the original evidence and any repositoryOnly IDs. The sample command with --sample only reads repository history. A missing live register, pending entries or conflicting evidence means the review is partial. Reconcile before relying on a decision. The decision date comes from evidence. The logged date is the database insert time.

## Recording a decision

1. Find the existing record and check its exact scope. Leave proposals and unresolved questions in Open questions. For example DEC-CONSEQUENTIAL excludes a general waiver and leaves individual categories of loss open.
2. Use Record decision or Record a revision for an explicit change. Enter the owner's decision, date, source, affected topics, libraries and stable item references. Include the rationale only if documented. Record implementation separately from approval. Use Unverified if unknown. Do not include customer or deal data.
3. Confirm, save and reopen the entry. Verify its ID, scope and predecessor. If the save was interrupted, search before retrying. Resolve a stale revision against the latest entry. Update the topic review separately with the ID and remaining questions. Decisions never publish wording or replace exact text approval.

## Local staging for the drafting skill

When owner writes are unavailable, append a single new object to [decision-history.json](../cloud/feedback/decision-history.json) for each explicit, repository-safe decision. Follow the existing shape and [validation rules](../cloud/feedback/decisions.mjs). Use a unique DEC- identifier in uppercase, the documented date in YYYY-MM-DD, a durable source reference and exact taxonomy IDs. Use * only for global scope. Leave undocumented historical dates or reasons empty. Do not edit or reorder earlier entries. For a revision add supersedes with the earlier seed ID. Revisions of live-only entries must use the authenticated dashboard. If blocked, report the outstanding record.

From the repository root with the local clause service stopped, run the following in PowerShell, substituting the new ID.

```powershell
$records = node cloud/feedback/local.mjs --sync-decisions | ConvertFrom-Json
$records | Where-Object id -eq 'DEC-CONSEQUENTIAL' | Format-List
```

Verify the database readback and rerun the skill review. Report local staging explicitly. The local database is ignored by Git. The backend imports the checked-in history during schema initialization. Before rollout compare with live entries for duplicates or competing revisions. After deployment verify IDs using --sql and the authenticated dashboard. Never use the read-only reviewer to write.

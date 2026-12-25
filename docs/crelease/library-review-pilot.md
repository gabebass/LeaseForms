# Maintenance retrospective review — shared duties

**Partial local audit.** No proposed legal edits. The [runner sample](../../.agents/skills/leaseforms-library-review/references/runner.md) loads isolated release SQL. Reproduce with `node --test cloud/feedback/library-review.test.mjs`. The evidence applies to the release files in this checkout. No live inventory or complete lease was reviewed.

## Deterministic evidence

The [scenario test](../../cloud/feedback/library-review.test.mjs) selected nine records at version 1. These are the four definitions (Maintenance, Repair, Replacement and [Shared Building Systems](../../cloud/feedback/shared-building-systems-release.sql)), [Maintenance](../../cloud/feedback/shared-building-systems-maintenance-release.sql), [Repair](../../cloud/feedback/shared-building-systems-repair-release.sql), [Replacement](../../cloud/feedback/shared-building-systems-replacement-release.sql), the [responsibility boundary](../../cloud/feedback/shared-building-systems-responsibility-boundary-release.sql) and [initial payment](../../cloud/feedback/shared-building-systems-initial-payment-release.sql). Approval hashes and required references passed in this selection.

Removing `leaseforms.maintenance.shared-building-systems-repair@1` exposed a missing companion in `leaseforms.maintenance.shared-building-systems-responsibility-boundary@1`. This is an intentional negative test, resolved by restoring the Repair selection. Retain the check for future retirement proposals. No historical version changed.

## Substantive assessment and open work

| Area | Consequence and disposition |
| --- | --- |
| Clause and Defined Terms | The boundary preserves express reimbursement while Landlord performs the three duties and pays providers. The definition excludes an exclusive branch serving no Common Areas. An allocation by physical location alone would misassign shared infrastructure. Keep the approved distinction. No wording change identified in this subset. |
| Rule and Transaction Element | [Applicability rule](../../cloud/feedback/schema.sql) `leaseforms.rule.applicability.shared-building-systems@1` screens for multiple premises, Common Areas or shared infrastructure, then requires inventory confirmation. Screening alone could assign an absent system. Unresolved integration check. Verify the current interview bindings and test an exclusive branch, a system serving only Common Areas, an unconfirmed inventory and a single-tenant building on a multi-tenant property. |
| Template | A tenant allocation without the [exclusion](../../cloud/feedback/building-systems-exclusion-release.sql) in context could contradict the boundary. Placement remains unresolved. Check every applicable allocation, schedule and summary and confirm conditional terms remain inactive when appropriate across all three formats. |
| Related families | Reimbursement is limited to express obligations. The initial-payment provision alone cannot establish a recovery right. Verify all recovery elections, capitalized items, fault exception, credits and payment terms against live versions before closing the topic. Unresolved. |

Expand to all Maintenance topics and cross-family consumers. Record live snapshot, current pins, scenarios, findings and human dispositions. The sample omits production edits, recovery combinations, full rule bindings and rendered documents.

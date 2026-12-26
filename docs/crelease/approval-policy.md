# Clause approval policy

The project owner approved existing R107 lease wording by default on December 18, 2026. The approval reference is `owner-r107-baseline`. This policy applies to every family, including future migrations.

## Importing existing wording

Verify each version against the original R107 Word paragraph and applicable HotDocs branch. Preserve the words, qualifiers and dependencies. Resolve original conditionals and map existing fields to named parameters. Record the paragraph, version ID and exact UTF-8 template SHA-256 in [the baseline](../../leaseforms/r107-baseline.json). Keep the source document fingerprint pinned. A source reference or an R107 name alone is insufficient. Do not replace approved hashes to accommodate edits.

Filling declared fields with confirmed transaction facts and selecting original alternatives use the existing approval. New obligations, changes to responsibility, exclusions, deadlines, remedies, or other substantive edits require the owner's explicit approval. When uncertain, leave the wording pending. Returned text differences block release for comparison. A confirmed formatting-only difference may be resolved by restoring the approved text.

## Production release of approved Standard clauses

Explicit approval of an identifiable exact Standard clause version authorizes the drafting agent to publish that version and verify it in production SQL in the same session unless the owner limits or defers release. Follow the [publication procedure](../../.agents/skills/leaseforms-library-review/references/publication.md). Record approval and verified publication separately. No additional wording, assembly, edition or transaction approval follows from this instruction.

## Recording an owner decision

Keep new versions in draft until the owner approves the exact wording. Record a new version ID, approved status, reviewerId `owner`, approvalRef pointing to the owner's decision, and approvedTextSha256 for the exact template. For bespoke clauses use the existing approve-bespoke command with --reviewer owner and evidence of the owner's explicit sign-off. Any change to the reviewed draft invalidates that sign-off. Never use the R107 reference for original drafting.

These local records document the decision. The command-line tools do not authenticate the person entering it. Test fixtures simulate the review process. The [December 18 owner decision](../../leaseforms/owner-2026-12-18-all-26.json) covers all [26 reviewed entries](pending-approval.html), including the four provisions in the [signed fictional examples](approved-examples/). These sign-offs apply only to those exact scenarios. Assembly profiles, transaction confirmations, and unresolved drafting checks retain their independent release requirements.

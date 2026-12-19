# Security deposit preview

The R107 condition in paragraph 102 controls paragraph 104. The R108 working component file defines Require Security Deposit as true/false and Security Deposit Amount as text. The [preview](preview.md) uses a fictional [transaction](example.json). The library preserves the R107 wording. No HotDocs installation is needed.

From the repository root run

    python -m leaseforms.assembly.security_deposit assemble docs/crelease/security-deposit/example.json deposit.md manifest.json
    python -m leaseforms.assembly.security_deposit review manifest.json deposit.md report.json

Keep the anchor when editing the returned copy. Inspect releaseIssues even when the output is empty. Under transaction.security.deposit, set required to false and remove amountText to omit the clause. Both elections need an evidenceRef. Missing or conflicting answers block assembly of this section. The preview preserves amountText without checking agreement between words and figures.

The approved R107 template retains escrow, commingling, interest, refund, itemization, default, replenishment and transfer terms together. Review blocks changed wording until reviewed and identifies edits to the marked deadline phrases. Confirmed amount substitutions at assembly use the approved template. This standalone preview does not reconcile references elsewhere in the lease.

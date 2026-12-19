# R107 clause library

The Word body spans paragraphs 1–759 in 44 families. The full review draft uses 111 SQL clauses covering 42 families, plus the existing security deposit and maintenance alternatives. The other native expense and maintenance options remain available in their existing profiles. Each imported clause retains its original controls. A variation is an answer-dependent branch, separate from the approved version history. Use **Variations** to preview it.

## Assemble a review draft

Use Python and Node 22 with an authenticated clause service. Run `python -m leaseforms.assembly.r107 deal.json review.md review.json`. Start with a unique transaction ID. Supply the component names and option strings shown on each clause, booleans for yes/no questions, display-ready strings for dates and amounts, and arrays of objects for repeated dialogs. For example, a partial input looks like this.

```json
{
  "transaction": {"id": "example-lease", "revisionId": "1", "status": "draft"},
  "answers": {
    "Lessor Information": [{
      "Lessor Type": "Entity",
      "Lessor Name": "Example LLC",
      "Signer for Lessor Entity Information": [{"Signer for Lessor Entity": "Sample Signer"}]
    }],
    "Rent Type": "Fixed monthly for entire term",
    "Base Rent Amount": "$1,500",
    "Require Security Deposit": false
  }
}
```

Read `releaseIssues` and `included` in the manifest. Missing selections can omit language. Review blanks, exhibits, schedules and numbering manually. This is a Markdown review draft. It does not execute the HotDocs interview scripts, supply computed defaults, or duplicate Word layout. The website uses one set of sample values across repetitions. Assembly accepts separate values for each party. The standard lease version record and update options apply.

The component option Annual has no rent clause in the DOCX. The landlord-only broker comparison contains “Landlor” in the DOCX. The renderer maps that comparison to the existing component choice and flags it for review. No replacement lease language was supplied.

## Reproduce the import

Run `python scripts/build_r107.py` from the repository with the matching files under HotDocs. Only the fingerprinted Word and component pair is accepted. The generated plan contains order, native branch wrappers and version references. Wording comes from SQL at runtime. Run the initial SQL migration before `node cloud/feedback/import-r107.mjs` with the same PostgreSQL connection settings. Finish with the [canonical key migration](../leaseforms-standard.md#migration-and-local-testing). Local SQL startup applies all migrations. The second migration is transactional and runs once. Never update the source fingerprints or regenerate approvals to publish edits. Use the admin draft and approval workflow.

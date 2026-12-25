# Review runner

Run from the repository root with the dependencies in cloud/feedback/package-lock.json installed using `npm ci --prefix cloud/feedback` when needed. Shared code lives in cloud/feedback/library-review.mjs. The CLI prints JSON to stdout.

```sh
node cloud/feedback/review-cli.mjs --sample "shared-building-systems|computation-of-time"
node cloud/feedback/review-cli.mjs --sql "deadlines|time is of the essence|grace"
node cloud/feedback/review-cli.mjs --sql "*" .standard-local/scenario.json
node --test cloud/feedback/library-review.test.mjs
```

- **--sql** uses an already authorized read-only PostgreSQL connection in LEASEFORMS_REVIEW_URL. Never put credentials in the command, report or repository. It reads one repeatable-read snapshot and rolls back. It does not run migrations. Missing access, tables or permissions mean incomplete review. Do not escalate database privileges or apply migrations for review.
- **--sample** builds an isolated in-memory PGlite database from a fixed subset of repository releases, including shared duties and time computation. It cannot establish production state or complete coverage.
- Use literal case-insensitive substrings separated by | or quote * for all. Search filters displayed records. Findings span the full inventory unless selected IDs restrict the scenario. Inspect counts and snapshot fingerprint. An empty result never proves absence. Treat output as private. Exit 2 with JSON reports absent standard_term_drafts or standard_applicability_rules in the missing array. Review available rows as partial evidence only. Exit 2 without JSON means the run failed. Successful execution still requires reading findings.

Optional JSON scenario example for the sample database. Save only synthetic cases under the ignored .standard-local directory.

```json
{
  "selected": ["candidate@1", "leaseforms.term.maintenance@1"],
  "proposals": [
    {
      "kind": "wording",
      "id": "candidate@1",
      "wording": "Synthetic dependency test",
      "metadata": {"requiresTerms": ["leaseforms.term.maintenance", "leaseforms.term.shared-building-systems"]}
    }
  ],
  "facts": {}
}
```

Expect unresolved-term. Add leaseforms.term.shared-building-systems@1 to selected and rerun. Use unique proposed IDs. Include every co-active clause and term version, and only in-scope rules. Run inventory separately to find reverse impacts outside the selection. For a retirement compare selections with and without the version. Never overwrite an existing ID. Match SQL shapes in library-review.mjs. Use actual fact keys, booleans, numbers and choice values. Scope one allocation and rule context per scenario. Do not mix historical versions or unrelated scopes.

The runner checks signed wording and rule hashes, required term/clause links, legacy Maintenance lead-in and priority slots, schedules, field revisions, selected elections, declared conflictsWith, exact duplicate bodies across roots, dependency cycles, required inputs, boolean and choice values and simple when/require rules. An unversioned reference with several matches needs explicit resolution. Unsigned records are review leads. A draft selection cannot establish approval.

Treat template catalog entries, field classifications and applicability definitions as leads. Verify effective activation, actual rendering, parameter ranges, draft questions, field group logic, edition membership, current pins, indirect effects and natural-language conflicts separately. It does not infer active versions, simulate complete assembly, check all domain validators or guarantee legal sufficiency. Report gaps and run relevant native tests.

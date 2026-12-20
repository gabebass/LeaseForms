# LeaseForms Standard MCP v1

The local adapter runs over standard input and output. It reads one fresh SQL-backed catalog per tool call through the existing clause service. A service outage fails the call. All tools expose approved records only. No database credentials, web server or transaction are required in the MCP client.

## Local installation

From the repository root on Windows with Python 3.13 and Node.js 22 on PATH, run

```powershell
python -m venv .standard-local/mcp
.standard-local/mcp/Scripts/python.exe -m pip install -r requirements-mcp.txt
.standard-local/mcp/Scripts/python.exe scripts/check_mcp.py
```

For the hosted catalog, the local process needs access to an authenticated gcloud identity authorized to invoke the clause service. Keep credentials out of client configuration. For development, start `npm run sql:local` and set `LEASEFORMS_LOCAL_SQL=1` in the server environment. Local SQL contains the development seed.

Configure a trusted stdio client with the following example, replacing both paths with your checkout location. Clients differ in how they specify the working directory.

```json
{
  "mcpServers": {
    "leaseforms-standard": {
      "command": "C:/src/LeaseForms/.standard-local/mcp/Scripts/python.exe",
      "args": ["-m", "leaseforms.mcp_server"],
      "cwd": "C:/src/LeaseForms"
    }
  }
}
```

## Tool contract

| Tool | Inputs | Result |
| --- | --- | --- |
| search_clauses | query, limit (1–10), offset | Ranked keyword matches, count, IDs and website links |
| get_clause | ref, optional selections | Rendered wording, illustrative defaults, missing details and source link |
| list_variations | ref, optional selections | Approved alternatives, active elections, unanswered questions and example labels |
| compare_clauses | left, right, optional left_selections and right_selections | Line diff of rendered wording and exact version references |
| get_related_clauses | ref, limit (1–10) | Suggestions with shared fields and family membership |

Try asking your client to search for “security deposit”, retrieve the first exact version, then identify missing details. For a conditional example use `leaseforms-rent-fixed-monthly`. Compare two approved IDs from the history of `direct-reimbursement`.

Unresolved questions carry the effective label and guidance. Inherited prompts include `question_revision`. Local overrides follow the clause version. Continue using stable field IDs for answers.

Call `list_variations` again with accumulated elections after each choice. For example, `{"ref":"leaseforms.preamble@1","selections":{"Lessor Type":"Entity"}}` reveals the entity description and hides personal questions. The `inputs` object lists elections accepted by the preview tools. The `questions` array includes unresolved details for the interview. Keep names, amounts and other transaction details in the host. Only send elections in `selections`. A question being visible does not make it required.

A reference is a catalog slug or full version ID, such as `leaseforms-preamble` or `leaseforms.preamble@1`. Source-form identifiers are no longer accepted. A slug follows catalog ordering. An exact ID retrieves that approved historical version. Use the version ID from search to retain its specific alternative. Each assembly root has separate history. Use the exact option names and values from list_variations. For example, call get_clause with `{"ref":"leaseforms-rent-fixed-monthly","selections":{"Rent Type":"Fixed monthly for entire term"}}`. A blank marks missing information. Check missing_details, illustrative_defaults and review_notes before using any wording. Repeating groups show one representative entry. An excluded provision returns empty text and included=false. Comparison covers the selected wording only. The same_source flag separately compares stored wording across all branches. Example labels do not convey approval of sample values. Related results are suggestions based on metadata and may be empty.

The process uses the operator's authority. Only connect clients trusted to receive approved content. No remote MCP listener is started.

## Metered distribution

For an enrolled partner, create an MCP plan and enroll a unique nonpersonal reference in AI Model Management. Copy the one-time metering key into the trusted adapter process environment as `LEASEFORMS_MCP_METER`. The server stores its hash. Reassign to rotate or end the enrollment to revoke. Never send the key in prompts or tool arguments. Existing Cloud Run authentication still applies.

The production adapter sends one event UUID per catalog fetch. Replaying an event with the same contract is idempotent. The unit is a successful server-side catalog read, even if later filtering fails. A fresh invocation has a new event ID. No parameters or documents enter the ledger. Unconfigured local adapters retain the existing unmetered path. This supports cooperative metering for managed deployments. Require an authenticated gateway before relying on it to enforce paid access for third-party clients.

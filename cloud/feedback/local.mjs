import {seedDecisions} from "./decisions.mjs";
import {ruleSnapshot} from "./rules.mjs";
import {publicTemplates} from "./templates.mjs";
import { interviewSnapshot } from "./interview.mjs";
import { migrateQuestions } from "./question-library.mjs";
import { migrateGroups } from "./field-groups.mjs";
import { migrateFields } from "./fields.mjs";
import { rekey } from "./rekey.mjs";
import { readFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";
import { clauseResponse } from "./clauses.mjs";
import { migrate } from "./migrate.mjs";

mkdirSync(".standard-local", { recursive: true });
const testPython = process.argv.includes("--test-python");
const inMemory = testPython || process.argv.includes("--memory");
const db = new PGlite(inMemory ? undefined : ".standard-local/clauses");
import { importR107 } from "./import-r107.mjs";
await migrate(db);
await importR107(db);
await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
import { migrateVisibility } from "./visibility.mjs";
await db.transaction(tx=>seedDecisions(tx));
if(process.argv.includes("--sync-decisions")){
  const {listDecisions}=await import("./decisions.mjs");
  const records=await listDecisions(db);
  await db.close();
  console.log(JSON.stringify(records));
  process.exit(0);
}
await rekey(db);
await migrateVisibility(db);
await migrateFields(db);
await migrateGroups(db);
await migrateQuestions(db);
if (inMemory) {
  // Replay the approved release only in disposable fixtures, never in persistent SQL.
  const {publishExpenses} = await import("./expense-release.mjs");
  const {randomUUID} = await import("node:crypto");
  await db.transaction(async tx => {
    const owner = randomUUID();
    await tx.query("INSERT INTO standard_accounts(id, username, display_name, password_hash) VALUES ($1,'fixture','Test owner','unused')", [owner]);
    await tx.query("INSERT INTO standard_clause_owner(account_id) VALUES ($1)", [owner]);
    await publishExpenses(tx, owner);
  });
}
const server = createServer(async (req, res) => {
  if (req.method !== "GET" || !["/rules","/templates","/catalog", "/clauses", "/interview"].includes(req.url)) return res.writeHead(404).end();
  try {
    const data = req.url==="/rules"?await ruleSnapshot(db):req.url==="/templates"?await publicTemplates(db):req.url === "/interview" ? await interviewSnapshot(db) : await clauseResponse(db, req.url);
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify(data));
  } catch (error) { console.error(error); res.writeHead(503).end(); }
});
server.listen(8791, "127.0.0.1", async () => {
  console.log("Local PostgreSQL clause service ready");
  if (!testPython) return;
  const {spawn} = await import("node:child_process");
  const python = ".standard-local/test-venv/" + (process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  const child = spawn(python, ["-B", "-m", "unittest", "discover", "-s", "tests"], {
    stdio: "inherit",
    env: {...process.env, LEASEFORMS_LOCAL_SQL: "1", LEASEFORMS_CLAUSE_API: "", FEEDBACK_API_URL: ""},
  });
  child.on("error", error => console.error("Check the test environment setup in README.md", error.message));
  child.on("close", async code => {
    process.exitCode = code === 0 ? 0 : 1;
    server.close();
    await db.close();
  });
});
process.on("SIGINT", async () => { server.close(); await db.close(); });

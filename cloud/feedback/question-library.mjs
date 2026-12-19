import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

export async function migrateQuestions(db, dryRun = false) {
  await db.query("BEGIN");
  try {
    await db.query("SET LOCAL lock_timeout='5s'");
    await db.query("SELECT pg_advisory_xact_lock(721649)");
    const ready = await db.query("SELECT 1 FROM standard_clause_migrations WHERE name='group-names-v1'");
    if (!ready.rows.length) throw Error("Apply the field group migrations first");
    const claim = await db.query("INSERT INTO standard_clause_migrations(name) VALUES ('shared-questions-v1') ON CONFLICT DO NOTHING RETURNING name");
    if (claim.rows.length) {
      const sql = readFileSync(new URL("./question-library.sql", import.meta.url), "utf8");
      if (db.exec) await db.exec(sql);
      else await db.query(sql);
    }
    const { rows: [stats] } = await db.query(`SELECT
      (SELECT count(*)::int FROM standard_question_versions WHERE revision=1) AS questions,
      (SELECT count(*)::int FROM standard_field_definitions) AS fields,
      (SELECT count(*)::int FROM standard_clause_fields) AS bindings,
      (SELECT count(*)::int FROM standard_clause_questions) AS resolved,
      (SELECT count(*)::int FROM standard_clause_questions WHERE overridden) AS overrides,
      bool_and(has_table_privilege('postgres', t, p)) AS granted
      FROM unnest(ARRAY['standard_question_versions','standard_question_drafts','standard_clause_questions']) t,
           unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
      WHERE EXISTS (SELECT FROM pg_roles WHERE rolname='postgres')`);
    if (stats.fields !== stats.questions || stats.bindings !== stats.resolved || stats.granted === false)
      throw Error("Check shared question bindings and postgres privileges");
    await db.query(dryRun ? "ROLLBACK" : "COMMIT");
    return { dryRun, created: !!claim.rows.length, ...stats };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PGHOST || !process.env.PGDATABASE) throw Error("Missing database configuration");
  const db = new pg.Client({ password: process.env.PGPASSWORD?.trim() });
  await db.connect();
  try { console.log(await migrateQuestions(db, !process.argv.includes("--apply"))); }
  finally { await db.end(); }
}

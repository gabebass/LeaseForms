import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

export async function migrateFields(db, dryRun = false) {
  await db.query("BEGIN");
  try {
    await db.query("SET LOCAL lock_timeout = '5s'");
    await db.query("SELECT pg_advisory_xact_lock(721649)");
    const claim = await db.query("INSERT INTO standard_clause_migrations(name) VALUES ('shared-fields-v1') ON CONFLICT DO NOTHING RETURNING name");
    if (claim.rows.length) {
      await db.query("LOCK TABLE standard_clause_versions IN SHARE ROW EXCLUSIVE MODE");
      const ready = await db.query("SELECT 1 FROM standard_clause_versions WHERE metadata->'hotdocs' IS NOT NULL AND metadata #> '{hotdocs,visibility}' IS NOT NULL AND id LIKE 'leaseforms.%'");
      if (!ready.rows.length) throw Error("Run import, rekey and visibility migrations first");
      const sql = readFileSync(new URL("./fields.sql", import.meta.url), "utf8");
      if (db.exec) await db.exec(sql);
      else await db.query(sql);
    }
    const named = await db.query("SELECT 1 FROM standard_clause_migrations WHERE name='group-names-v1'");
    const resolveFields = named.rows.length ? "standard_template_fields" : "standard_resolve_fields";
    const mismatch = await db.query(`SELECT v.id FROM standard_clause_versions v
      LEFT JOIN standard_clause_field_sets s ON s.version_id=v.id
      WHERE COALESCE((v.metadata #> '{hotdocs,fields}')::jsonb, '{}'::jsonb)
            <> COALESCE(${resolveFields}(s.refs)::jsonb, '{}'::jsonb)
         OR ARRAY(SELECT json_object_keys(v.metadata #> '{hotdocs,fields}'))
            <> ARRAY(SELECT json_object_keys(${resolveFields}(s.refs)))`);
    if (mismatch.rows.length) throw Error("Field verification failed for " + mismatch.rows[0].id);
    const stats = await db.query(`SELECT (SELECT count(*)::int FROM standard_field_definitions) AS definitions,
      count(*)::int AS bindings, count(DISTINCT version_id)::int AS versions FROM standard_clause_fields`);
    const access = await db.query(`SELECT bool_and(has_table_privilege('postgres', t, p)) AS granted
      FROM unnest(ARRAY['standard_field_definitions','standard_clause_fields','standard_clause_field_sets']) t,
           unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
      WHERE EXISTS (SELECT FROM pg_roles WHERE rolname='postgres')`);
    if (access.rows[0].granted === false) throw Error("Verify postgres default privileges");
    await db.query(dryRun ? "ROLLBACK" : "COMMIT");
    return { dryRun, created: !!claim.rows.length, ...stats.rows[0], postgresAccess: access.rows[0].granted };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PGHOST || !process.env.PGDATABASE) throw Error("Missing database configuration");
  const db = new pg.Client({ password: process.env.PGPASSWORD?.trim() });
  await db.connect();
  try { console.log(await migrateFields(db, !process.argv.includes("--apply"))); }
  finally { await db.end(); }
}

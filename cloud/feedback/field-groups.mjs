import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import pg from "pg";
import { renameGroups } from "./group-names.mjs";
import { leaseGroups } from "./lease-groups.mjs";

export async function migrateGroups(db, dryRun = false) {
  await db.query("BEGIN");
  try {
    await db.query("SET LOCAL lock_timeout = '5s'");
    await db.query("SELECT pg_advisory_xact_lock(721649)");
    const claim = await db.query("INSERT INTO standard_clause_migrations(name) VALUES ('lease-groups-v1') ON CONFLICT DO NOTHING RETURNING name");
    const groups = leaseGroups();
    if (claim.rows.length) {
      // New databases still have source IDs until the naming migration below.
      const ids = JSON.parse(readFileSync(new URL("../../standard/repeat-ids.json",import.meta.url)));
      const source = Object.fromEntries(Object.entries(ids).map(([old,key])=>[key,old]));
      const initial = groups.map(g => ({...g, repeat: source[g.repeat] ?? g.repeat,
        fields: g.fields.map(k => source[k] ?? k)}));
      const sql = readFileSync(new URL("./field-groups.sql", import.meta.url), "utf8");
      if (db.exec) await db.exec(sql);
      else await db.query(sql);
      const seed = [JSON.stringify(initial)];
      await db.query(`INSERT INTO standard_field_groups
        SELECT g->>'id',1,g->>'label',g->>'repeat' IS NOT NULL OR g->>'id'='rent.schedule',g->>'repeat'
        FROM jsonb_array_elements($1) g`, seed);
      await db.query(`INSERT INTO standard_field_group_members
        SELECT g->>'id',1,f.n,f.name,1 FROM jsonb_array_elements($1) g,
          LATERAL jsonb_array_elements_text(g->'fields') WITH ORDINALITY f(name,n)`, seed);
      await db.query(`INSERT INTO standard_field_group_layout
        SELECT 'lease@1',g->>'id',1,g->>'parent',n,g->'condition'->>0,g->'condition'->1
        FROM jsonb_array_elements($1) WITH ORDINALITY a(g,n) ORDER BY n`, seed);
      await db.query("SET CONSTRAINTS ALL IMMEDIATE");
    }
    await renameGroups(db);
    const { rows } = await db.query(`SELECT group_id AS id,label,parent_id AS parent, repeat_field AS repeat,
      CASE WHEN condition_field IS NOT NULL THEN jsonb_build_array(condition_field,expected) END AS condition,
      COALESCE(json_agg(field_id ORDER BY field_position) FILTER (WHERE field_id IS NOT NULL),'[]') AS fields
      FROM standard_grouped_fields WHERE layout_id='lease@1' AND group_revision=1 AND COALESCE(field_revision,1)=1
      GROUP BY position,group_id,label,parent_id,repeat_field,condition_field,expected ORDER BY position`);
    const members = rows.flatMap(g => g.fields);
    if (!isDeepStrictEqual(rows,groups) || members.length !== 127 || new Set(members).size !== 127)
      throw Error("Incomplete or duplicate lease group assignments");
    const access = await db.query(`SELECT bool_and(has_table_privilege('postgres', t, p)) AS granted
      FROM unnest(ARRAY['standard_field_groups','standard_field_group_members','standard_field_group_layout','standard_grouped_fields']) t,
           unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) p
      WHERE EXISTS (SELECT FROM pg_roles WHERE rolname='postgres')`);
    if (access.rows[0].granted === false) throw Error("Verify postgres default privileges");
    await db.query(dryRun ? "ROLLBACK" : "COMMIT");
    return { dryRun, created: !!claim.rows.length, groups: rows.length, fields: members.length,
      roots: rows.filter(g => !g.parent).length, conditional: rows.filter(g => g.condition).length,
      postgresAccess: access.rows[0].granted };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PGHOST || !process.env.PGDATABASE) throw Error("Missing database configuration");
  const db = new pg.Client({ password: process.env.PGPASSWORD?.trim() });
  await db.connect();
  try { console.log(await migrateGroups(db, !process.argv.includes("--apply"))); }
  finally { await db.end(); }
}

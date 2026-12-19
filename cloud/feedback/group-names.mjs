import { readFileSync } from "node:fs";
const names = JSON.parse(readFileSync(new URL("../../standard/repeat-ids.json", import.meta.url)));
const labels = { transaction: "Transaction", "landlords.spouse": "Spouse", attorney: "Attorney" };

// Called inside the field group migration transaction. Keep immutable source
// snapshots and their signed template tokens separate from the SQL field IDs.
export async function renameGroups(db) {
  const claim = await db.query("INSERT INTO standard_clause_migrations(name) VALUES ('group-names-v1') ON CONFLICT DO NOTHING RETURNING name");
  if (!claim.rows.length) return;
  await db.query(`LOCK TABLE standard_field_definitions,standard_clause_fields,standard_field_groups,
    standard_field_group_members,standard_field_group_layout IN ACCESS EXCLUSIVE MODE`);
  const guards = [
    ["standard_field_definitions","standard_fields_frozen"],
    ["standard_clause_fields","standard_bindings_frozen"],
    ["standard_field_groups","freeze_groups"],
    ["standard_field_group_members","freeze_members"]
  ];
  const constraints = await db.query(`SELECT conrelid::regclass::text AS tbl,conname FROM pg_constraint
    WHERE confrelid='standard_field_definitions'::regclass AND contype='f'
    AND conrelid IN ('standard_clause_fields'::regclass,'standard_field_group_members'::regclass) AND NOT condeferrable`);
  for (const {tbl,conname} of constraints.rows)
    await db.query("ALTER TABLE " + tbl + " ALTER CONSTRAINT " + conname + " DEFERRABLE");
  for (const [table,guard] of guards) await db.query("ALTER TABLE " + table + " DISABLE TRIGGER " + guard);
  await db.query("SET CONSTRAINTS ALL DEFERRED");
  await db.query("CREATE TEMP TABLE rename_repeat_ids (source text PRIMARY KEY, target text UNIQUE) ON COMMIT DROP");
  await db.query("INSERT INTO rename_repeat_ids SELECT * FROM json_each_text($1)",[JSON.stringify(names)]);
  for (const [table, column] of [["standard_field_definitions","field_id"], ["standard_clause_fields","field_id"],
      ["standard_field_group_members","field_id"], ["standard_field_groups","repeat_field"]])
    await db.query("UPDATE "+table+" SET "+column+"=target FROM rename_repeat_ids WHERE "+column+"=source");
  await db.query(`UPDATE standard_field_groups SET label=value FROM json_each_text($1)
    WHERE group_id=key AND revision=1 AND label=value || ' information'`,[JSON.stringify(labels)]);
  await db.query("SET CONSTRAINTS ALL IMMEDIATE");
  for (const [table,guard] of guards) await db.query("ALTER TABLE " + table + " ENABLE TRIGGER " + guard);
  for (const {tbl,conname} of constraints.rows)
    await db.query("ALTER TABLE " + tbl + " ALTER CONSTRAINT " + conname + " NOT DEFERRABLE");

  const reverse = JSON.stringify(Object.fromEntries(Object.entries(names).map(([k,v])=>[v,k])));
  const literal = (await db.query("SELECT quote_literal($1::text) AS mapping",[reverse])).rows[0].mapping;
  await db.query(`CREATE FUNCTION standard_template_fields(refs json) RETURNS json
    LANGUAGE sql STABLE STRICT SET search_path = pg_catalog, public AS $$
    SELECT COALESCE(json_object_agg(COALESCE((${literal}::jsonb)->>key,key),value ORDER BY n),'{}'::json)
    FROM json_each(standard_resolve_fields(refs)) WITH ORDINALITY f(key,value,n)
    $$`);
  // Install the same insert logic with the template projection for legacy consumers.
  const sql = readFileSync(new URL("./fields.sql",import.meta.url),"utf8");
  const trigger = sql.slice(sql.indexOf("CREATE FUNCTION standard_bind_fields"),sql.indexOf("CREATE TRIGGER standard_fields_resolve"));
  await db.query(trigger.replace("CREATE FUNCTION","CREATE OR REPLACE FUNCTION")
    .replace("resolved := standard_resolve_fields(refs)", "resolved := standard_template_fields(refs)"));
  const mismatch = await db.query(`SELECT v.id FROM standard_clause_versions v
    JOIN standard_clause_field_sets s ON s.version_id=v.id
    WHERE standard_template_fields(s.refs)::jsonb IS DISTINCT FROM (v.metadata #> '{hotdocs,fields}')::jsonb
    OR ARRAY(SELECT json_object_keys(standard_template_fields(s.refs))) <> ARRAY(SELECT json_object_keys(v.metadata #> '{hotdocs,fields}'))`);
  if (mismatch.rows.length) throw Error("Unexpected template field changes");
}

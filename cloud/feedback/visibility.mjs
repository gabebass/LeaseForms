import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import pg from "pg";
import { compileSource, traceFields, visibleQuestions } from "../../standard/hotdocs.mjs";

// Seed once from the existing finite elections. Runtime readers only use the SQL rules.
// Each path is a conjunction of exact answers. Collapse branches with identical outcomes.
function paths(rows, keys, name) {
  if (rows.every(row => row.visible.has(name))) return [{}];
  if (rows.every(row => !row.visible.has(name))) return [];
  const [key, ...rest] = keys;
  if (!key) throw Error("Cannot resolve visibility for " + name);
  const branches = [...new Set(rows.map(row => row.answers[key]))].map(value =>
    [value, paths(rows.filter(row => row.answers[key] === value), rest, name)]);
  if (branches.every(([, child]) => isDeepStrictEqual(child, branches[0][1]))) return branches[0][1];
  return branches.flatMap(([value, child]) => child.map(path => ({ [key]: value, ...path })));
}

export function seedVisibility(text, fields) {
  const program = compileSource(text);
  const tests = [...text.matchAll(/«(?:ELSE )?IF ([^»]+)»/g)].map(match => match[1]);
  const elections = Object.keys(fields).filter(name => fields[name].type === "trueFalse" ||
    (fields[name].type === "multipleChoice" && tests.some(test => test.includes(name))));
  const dialogs = Object.fromEntries(Object.keys(fields).filter(k => fields[k].type === "dialog").map(k => [k, [{}]]));
  let samples = [dialogs];
  for (const key of elections) {
    const options = fields[key].type === "trueFalse" ? [true, false] : fields[key].options;
    if (!options.length || samples.length * options.length > 4096) throw Error("Review elections for " + key);
    samples = samples.flatMap(sample => options.map(value => ({ ...sample, [key]: value })));
  }
  const rows = samples.map(answers => {
    const visible = traceFields(program, answers, fields);
    // Landlord signatures test marital status independently of the party type.
    if (answers["Lessor Type"] === "Entity")
      for (const name of ["Lessor Marital Status", "Include Spouse on Lease", "Lessor Spouse Name", "Lessor Gender"])
        visible.delete(name);
    return { answers, visible };
  });
  const when = Object.fromEntries(Object.keys(fields).map(name =>
    [name, paths(rows, elections.filter(k => k !== name), name)]));
  const rules = { version: 1, elections, when };
  for (const { answers, visible } of rows)
    if (!isDeepStrictEqual(visibleQuestions(fields, rules, answers), visible)) throw Error("Visibility mismatch");
  return rules;
}

export async function migrateVisibility(db, dryRun = false) {
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(721649)");
    const { rows } = await db.query("SELECT id, wording, metadata FROM standard_clause_versions WHERE metadata->'hotdocs' IS NOT NULL FOR UPDATE");
    let updated = 0;
    for (const { id, wording, metadata } of rows) {
      const definition = metadata.hotdocs;
      if (Object.hasOwn(definition, "visibility")) {
        visibleQuestions(definition.fields, definition.visibility, {});
        continue;
      }
      definition.visibility = seedVisibility(wording, definition.fields);
      const result = await db.query("UPDATE standard_clause_versions SET metadata=$1 WHERE id=$2 RETURNING metadata",
        [JSON.stringify(metadata), id]);
      if (!isDeepStrictEqual(result.rows[0]?.metadata, metadata)) throw Error("Metadata mismatch for " + id);
      updated++;
    }
    await db.query(dryRun ? "ROLLBACK" : "COMMIT");
    return { dryRun, versions: rows.length, updated };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PGHOST || !process.env.PGDATABASE) throw Error("Missing database configuration");
  const db = new pg.Client({ password: process.env.PGPASSWORD?.trim() });
  await db.connect();
  try { console.log(await migrateVisibility(db, !process.argv.includes("--apply"))); }
  finally { await db.end(); }
}

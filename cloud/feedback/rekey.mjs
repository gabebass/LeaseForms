import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import pg from "pg";
import { clauseResponse } from "./clauses.mjs";

const names = new Map(Object.entries(JSON.parse(readFileSync(new URL("./clause-ids.json", import.meta.url)))));
const family = key => key.replace(/^r107\./, "leaseforms.");

function canonical(key) {
  if (!key?.startsWith("r107.")) return key;
  const [stem, revision] = key.split("@");
  if (!names.has(stem)) throw Error("Unmapped clause key " + key);
  return names.get(stem) + (revision ? "@" + revision.replace(/^source-/, "") : "");
}

const constraints = [
  ["standard_clause_versions", "library_path"],
  ["standard_clause_approvals", "version_id"],
  ["standard_clause_drafts", "base_id"],
  ["standard_clause_publications", "version_id"],
  ["standard_clause_publications", "base_id"],
];

// The existing foreign keys use NO ACTION. Defer them only inside this
// transaction, force validation, then restore their original definition.
async function foreignKeys(db, mode) {
  for (const [table, column] of constraints)
    await db.query("ALTER TABLE " + table + " ALTER CONSTRAINT " + table + "_" + column + "_fkey " + mode);
}

function expectedCatalog(groups) {
  return groups.map(g => ({
    ...g, familyId: family(g.familyId),
    slug: g.slug.startsWith("r107-") ? canonical(g.versions[0].id).split("@")[0].replaceAll(".", "-") : g.slug,
    versions: g.versions.map(v => ({ ...v, id: canonical(v.id), number: canonical(v.id).split("@")[1],
      assemblyRoot: canonical(v.assemblyRoot) })),
  }));
}

export async function rekey(db, dryRun = false) {
  await db.query("BEGIN");
  try {
    await db.query("SET LOCAL lock_timeout = '10s'");
    await db.query("SELECT pg_advisory_xact_lock(721648)");
    await db.query("SELECT pg_advisory_xact_lock(721649)");
    const claim = await db.query("INSERT INTO standard_clause_migrations(name) VALUES ('leaseforms-ids-v1') ON CONFLICT DO NOTHING RETURNING name");
    if (!claim.rows.length) {
      await db.query("COMMIT");
      return false;
    }
    await db.query("LOCK TABLE standard_clause_libraries, standard_clause_versions, standard_clause_approvals, standard_clause_notes, standard_clause_drafts, standard_clause_publications, standard_feedback IN ACCESS EXCLUSIVE MODE");
    const before = await clauseResponse(db, "/catalog");
    const expected = expectedCatalog(before);
    const versions = (await db.query("SELECT id, library_path, family_id, metadata FROM standard_clause_versions")).rows;
    const ids = new Set(versions.map(v => canonical(v.id)));
    if (ids.size !== versions.length || [...names.values()].some(name => !ids.has(name + "@1")))
      throw Error("Incomplete import or duplicate version keys");
    await foreignKeys(db, "DEFERRABLE INITIALLY DEFERRED");
    for (const row of (await db.query("SELECT path, metadata FROM standard_clause_libraries WHERE path LIKE 'r107.%'")).rows) {
      row.metadata.id = family(row.metadata.id);
      await db.query("UPDATE standard_clause_libraries SET path=$1, metadata=$2 WHERE path=$3",
        [family(row.path), JSON.stringify(row.metadata), row.path]);
    }
    for (const row of versions) {
      if (!row.id.startsWith("r107.")) continue;
      const meta = row.metadata;
      for (const field of ["variantId", "parentVersionId", "assemblyRoot"])
        if (meta[field]) meta[field] = canonical(meta[field]);
      const id = canonical(row.id);
      if (/^leaseforms\.maintenance\.interior-(tenant|landlord)-general@/.test(id))
        meta.title ??= before.find(g => g.versions.some(v => v.id === row.id)).title;
      await db.query("UPDATE standard_clause_versions SET id=$1,library_path=$2,family_id=$3,metadata=$4 WHERE id=$5",
        [id, family(row.library_path), family(row.family_id), JSON.stringify(meta), row.id]);
    }
    for (const [table, columns] of [
      ["standard_clause_approvals", ["version_id"]],
      ["standard_clause_publications", ["base_id", "version_id"]],
      ["standard_clause_drafts", ["variant", "base_id"]],
      ["standard_feedback", ["version"]],
    ]) {
      for (const col of columns) {
        const keys = await db.query("SELECT DISTINCT " + col + " AS key FROM " + table + " WHERE " + col + " LIKE 'r107.%'");
        for (const { key } of keys.rows) {
          const replacement = canonical(key);
          if (col !== "variant" && !ids.has(replacement)) throw Error("Orphan reference in " + table);
          await db.query("UPDATE " + table + " SET " + col + "=$1 WHERE " + col + "=$2", [replacement, key]);
        }
      }
    }
    for (const { variant_id, details } of (await db.query("SELECT variant_id, details FROM standard_clause_notes")).rows) {
      if (details.samples) details.samples = Object.fromEntries(Object.entries(details.samples).map(([k,v]) => [canonical(k),v]));
      if (details.slug?.startsWith("r107-")) details.slug = canonical(variant_id).replaceAll(".", "-");
      await db.query("UPDATE standard_clause_notes SET variant_id=$1,details=$2 WHERE variant_id=$3",
        [canonical(variant_id), JSON.stringify(details), variant_id]);
    }
    await db.query("SET CONSTRAINTS ALL IMMEDIATE");
    await foreignKeys(db, "NOT DEFERRABLE");
    const after = await clauseResponse(db, "/catalog");
    if (!isDeepStrictEqual(expected, after)) {
      const changed = expected.find((g,i) => !isDeepStrictEqual(g,after[i]));
      throw Error("Catalog verification failed at " + changed?.slug);
    }
    await db.query(dryRun ? "ROLLBACK" : "COMMIT");
    return { dryRun, versions: ids.size, changed: versions.filter(v => v.id.startsWith("r107.")).length };
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PGHOST || !process.env.PGDATABASE) throw Error("Missing database configuration");
  const db = new pg.Client({ password: process.env.PGPASSWORD?.trim() });
  await db.connect();
  try { console.log(await rekey(db, !process.argv.includes("--apply"))); }
  finally { await db.end(); }
}

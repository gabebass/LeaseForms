import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import pg from "pg";
import { clauseResponse, digest } from "./clauses.mjs";

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));

export async function importR107(db) {
  const rows = read("./r107-seed.json"), hashes = read("./r107-hashes.json");
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(721649)");
    const claim = await db.query("INSERT INTO standard_clause_migrations(name) VALUES ('r107-v1') ON CONFLICT DO NOTHING RETURNING name");
    if (!claim.rows.length) {
      await db.query("COMMIT");
      return false;
    }
    if (rows.length !== 111 || Object.keys(hashes).length !== rows.length) throw Error("Incomplete R107 source");
    for (const { id, familyId, familyTitle, position, title, text, hotdocs } of rows) {
      if (hashes[id] !== digest(text)) throw Error("Unapproved wording " + id);
      const path = familyId + "/library.json";
      if (!position) await db.query("INSERT INTO standard_clause_libraries(path,metadata) VALUES ($1,$2)",
        [path, JSON.stringify({ id: familyId, familyTitle })]);
      await db.query("INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata) VALUES ($1,$2,$3,$4,$5,$6)",
        [id, path, position, familyId, text, JSON.stringify({ title, hotdocs,
          sourceRefs: ["word/document.xml#P" + String(hotdocs.start).padStart(4, "0")] })]);
      await db.query("INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256) VALUES ($1,'owner','owner-r107-baseline',$2)",
        [id, hashes[id]]);
    }
    const catalog = await clauseResponse(db, "/catalog");
    const approved = new Set(catalog.flatMap(g => g.versions.filter(v => v.status === "approved").map(v => v.id)));
    if (!Object.keys(hashes).every(id => approved.has(id))) throw Error("Incomplete SQL catalog");
    await db.query("COMMIT");
    return true;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PGHOST || !process.env.PGDATABASE) throw Error("Missing database configuration");
  const db = new pg.Client({ password: process.env.PGPASSWORD?.trim() });
  await db.connect();
  try { console.log(await importR107(db) ? "Imported R107" : "Already imported"); }
  finally { await db.end(); }
}

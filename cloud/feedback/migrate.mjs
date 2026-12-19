import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import pg from "pg";
import { digest, snapshot } from "./clauses.mjs";
import { notes, seeds, root, read } from "../../scripts/catalog.mjs";

const schema = readFileSync(new URL("./clauses.sql", import.meta.url), "utf8");
const baseline = read(join(root, "leaseforms/r107-baseline.json"));
const batch = read(join(root, "leaseforms/owner-2026-12-18-all-26.json"));

export async function migrate(db) {
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(721648)");
    if (db.exec) await db.exec(schema);
    else await db.query(schema);
    const result = await db.query("INSERT INTO standard_clause_migrations(name) VALUES ('initial-v1') ON CONFLICT DO NOTHING RETURNING name");
    if (!result.rows.length) {
      await db.query("COMMIT");
      return false;
    }
    const source = seeds();
    for (const [path, library] of Object.entries(source)) {
      const { versions, version, ...header } = library;
      await db.query("INSERT INTO standard_clause_libraries(path,metadata,singleton) VALUES ($1,$2,$3)",
        [path, JSON.stringify(header), !versions]);
      for (const [position, v] of (versions ?? [version]).entries()) {
        // Preserve field order for existing assembly manifest fingerprints.
        const metadata = { ...v };
        for (const key of ["id","familyId","text","status","approvalRef","approvedTextSha256","reviewerId"])
          if (key in metadata) metadata[key] = null;
        await db.query("INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata) VALUES ($1,$2,$3,$4,$5,$6)",
          [v.id, path, position, v.familyId, v.text, JSON.stringify(metadata)]);
        if (v.status === "approved") {
          const hash = digest(v.text);
          const pinned = v.approvalRef === "owner-r107-baseline" ? baseline.versions[v.id] :
            v.approvalRef === batch.id && v.reviewerId === "owner" ? batch.entries[v.id] : null;
          if (hash !== v.approvedTextSha256 || hash !== pinned?.sha256) throw Error("Invalid approval " + v.id);
          await db.query("INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256) VALUES ($1,'owner',$2,$3)",
            [v.id, v.approvalRef, hash]);
        }
      }
    }
    for (const [key, value] of Object.entries(notes))
      await db.query("INSERT INTO standard_clause_notes VALUES ($1,$2)", [key, JSON.stringify(value)]);
    const stored = await snapshot(db);
    if (!isDeepStrictEqual({ ...stored.libraries }, source) || !isDeepStrictEqual({ ...stored.notes }, notes))
      throw Error("SQL import verification failed");
    await db.query("COMMIT");
    return true;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.env.PGHOST || !process.env.PGDATABASE) throw Error("Set PGHOST and PGDATABASE explicitly");
  const db = new pg.Client({ password: process.env.PGPASSWORD?.trim() });
  await db.connect();
  try { console.log(await migrate(db) ? "Imported and verified" : "Already migrated"); }
  finally { await db.end(); }
}

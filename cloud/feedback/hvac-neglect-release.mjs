import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { digest } from "./clauses.mjs";

const load = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));

export function publishHvacNeglect(db, owner) {
  return publishHvacRevisions(db, owner, load("./hvac-neglect-release.json"), "owner-hvac-neglect-recovery-exact-wording");
}

export function publishHvacDeadline(db, owner) {
  return publishHvacRevisions(db, owner, load("./hvac-deadline-release.json"), "owner-hvac-recovery-deadline-exact-wording");
}

export function publishHvacFilters(db, owner) {
  return publishHvacRevisions(db, owner, load("./hvac-filter-release.json"), "owner-2026-12-24-hvac-filters");
}

// Operator release. The caller supplies one transaction and the approving owner.
async function publishHvacRevisions(db, owner, revisions, evidence) {
  await db.query("SELECT pg_advisory_xact_lock(721649)");
  if (!(await db.query("SELECT 1 FROM standard_clause_owner WHERE account_id=$1", [owner])).rows.length)
    throw Error("Clause owner required");
  const publishedAt = new Date().toISOString();
  for (const revision of revisions) {
    const { id, baseId, baseSha256, text, sha256, sample, explanation } = revision;
    const variant = id.split("@")[0];
    const { rows: [base] } = await db.query(
      "SELECT * FROM standard_clause_versions WHERE id=$1 FOR SHARE", [baseId],
    );
    if (!base || digest(base.wording) !== baseSha256 || digest(text) !== sha256)
      throw Error("Clause wording failed verification: " + id);
    const { rows: [existing] } = await db.query(`
      SELECT v.wording, a.text_sha256, a.evidence, p.base_id, p.approver
      FROM standard_clause_versions v
      LEFT JOIN standard_clause_approvals a ON a.version_id=v.id
      LEFT JOIN standard_clause_publications p ON p.version_id=v.id
      WHERE v.id=$1`, [id]);
    if (existing) {
      if (existing.wording !== text || existing.text_sha256 !== sha256 || existing.evidence !== evidence ||
          existing.base_id !== baseId || existing.approver !== owner)
        throw Error("Existing publication differs: " + id);
    } else {
      if ((await db.query("SELECT 1 FROM standard_clause_drafts WHERE variant=$1", [variant])).rows.length)
        throw Error("Resolve the existing draft before publishing " + variant);
      const { rows: [current] } = await db.query(`
        SELECT v.id FROM standard_clause_versions v
        JOIN standard_clause_approvals a ON a.version_id=v.id
        WHERE v.id LIKE $1 ORDER BY v.position DESC LIMIT 1`, [variant + "@%"]);
      if (current?.id !== baseId) throw Error("A newer revision exists for " + variant);
      const { rows: [{ position }] } = await db.query(
        "SELECT max(position)+1 AS position FROM standard_clause_versions WHERE library_path=$1", [base.library_path],
      );
      const metadata = {
        ...base.metadata, variantId: variant, parentVersionId: baseId, publishedRevision: publishedAt, sourceRefs: [],
      };
      delete metadata.source;
      await db.query(`INSERT INTO standard_clause_versions(id,library_path,position,family_id,wording,metadata)
        VALUES ($1,$2,$3,$4,$5,$6)`, [id, base.library_path, position, base.family_id, text, JSON.stringify(metadata)]);
      await db.query(`INSERT INTO standard_clause_approvals(version_id,reviewer,evidence,text_sha256)
        VALUES ($1,'owner',$2,$3)`, [id, evidence, sha256]);
      await db.query(`INSERT INTO standard_clause_publications(version_id,base_id,revision,approver)
        VALUES ($1,$2,$3,$4)`, [id, baseId, randomUUID(), owner]);
    }
    if (sample === undefined && explanation === undefined) continue;
    const { rows: [row] } = await db.query("SELECT details FROM standard_clause_notes WHERE variant_id=$1 FOR UPDATE", [variant]);
    if (!row) throw Error("Missing HVAC example: " + variant);
    const details = { ...row.details, samples: { ...row.details.samples, [id]: sample } };
    const paragraphs = (details.explanation ?? "").split("\n\n");
    if (!paragraphs.includes(explanation))
      details.explanation = [...paragraphs.filter(Boolean), explanation].join("\n\n");
    await db.query("UPDATE standard_clause_notes SET details=$2 WHERE variant_id=$1", [variant, JSON.stringify(details)]);
  }
  return revisions.map(({ id }) => id);
}

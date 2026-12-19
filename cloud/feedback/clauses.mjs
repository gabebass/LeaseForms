import { createHash } from "node:crypto";
import { buildCatalog } from "./catalog.mjs";

export const digest = text => createHash("sha256").update(text).digest("hex");

// A single PostgreSQL statement gives every reader one consistent snapshot.
export async function snapshot(db, forCatalog = false) {
  // Imports also inspect catalogs before the shared library migration exists.
  const shared = forCatalog && (await db.query("SELECT to_regclass('standard_clause_questions') AS view_name")).rows[0].view_name;
  const { rows } = await db.query(`
    SELECT l.path, l.metadata AS library, l.singleton, v.id, v.family_id,
           v.metadata, v.wording, a.reviewer, a.evidence, a.text_sha256,
           n.details AS note ${shared ? ", q.shared" : ""}
    FROM standard_clause_libraries l
    LEFT JOIN standard_clause_versions v ON v.library_path = l.path
    LEFT JOIN standard_clause_approvals a ON a.version_id = v.id
    LEFT JOIN standard_clause_notes n ON n.variant_id =
      coalesce(v.metadata->>'variantId', split_part(v.id, '@', 1))
    ${shared ? `LEFT JOIN (
      SELECT version_id,json_object_agg(template_key,json_build_object(
        'fieldId',field_id,'fieldRevision',field_revision,'revision',revision,'label',label,'help',help)) AS shared
      FROM standard_clause_questions GROUP BY version_id
    ) q ON q.version_id=v.id` : ""}
    ORDER BY l.path, v.position`);
  if (!rows.length) throw Error("Clause migration required");
  // A publication inherits the exact profile alternative it was edited from.
  // Related variants can have different fields, conditions or responsibility rules.
  const byId = new Map(rows.map(row => [row.id, row]));
  function rootOf(row) {
    const seen = new Set();
    while (row.metadata.publishedRevision) {
      if (seen.has(row.id)) throw Error("Circular clause ancestry");
      seen.add(row.id);
      const parent = byId.get(row.metadata.parentVersionId);
      if (!parent || parent.path !== row.path || parent.family_id !== row.family_id)
        throw Error("Invalid clause ancestry");
      row = parent;
    }
    return row.id;
  }
  const libraries = Object.create(null), notes = Object.create(null);
  for (const row of rows) {
    if (!row.id) throw Error("Empty clause library " + row.path);
    const library = libraries[row.path] ??= { ...row.library };
    const version = { ...row.metadata, id: row.id, familyId: row.family_id, text: row.wording };
    if (row.shared) version.hotdocs = { ...version.hotdocs, shared: row.shared };
    // Approval comes exclusively from the matching sign-off, never from metadata.
    const approved = row.text_sha256 === digest(row.wording);
    version.status = approved ? "approved" : "draft";
    if (approved) {
      version.approvalRef = row.evidence;
      version.approvedTextSha256 = row.text_sha256;
      if (row.evidence !== "owner-r107-baseline") version.reviewerId = row.reviewer;
      else delete version.reviewerId;
    } else {
      delete version.approvalRef;
      delete version.approvedTextSha256;
      delete version.reviewerId;
    }
    if (version.publishedRevision) version.assemblyRoot = rootOf(row);
    if (row.singleton && !forCatalog) {
      if (version.publishedRevision) {
        (library.revisions ??= []).push(version);
        continue;
      }
      if (library.version) throw Error("Multiple versions in singleton " + row.path);
      library.version = version;
    } else (library.versions ??= []).push(version);
    if (row.note) notes[version.variantId ?? version.id.split("@")[0]] = row.note;
  }
  return { libraries, notes };
}

export async function clauseResponse(db, path) {
  const { libraries, notes } = await snapshot(db, path === "/catalog");
  return path === "/clauses" ? libraries : buildCatalog(libraries, notes);
}

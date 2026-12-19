import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { validPrompt } from "./questions.mjs";

const deny = status => ({ status, data: { error: status } });

async function library(db) {
  const { rows } = await db.query(`SELECT f.field_id AS id, f.revision AS "fieldRevision",
    f.field_type AS type, f.options, h.history, coalesce(u.uses,'[]'::json) AS uses,
    CASE WHEN d.draft_id IS NOT NULL THEN json_build_object('token',d.draft_id,
      'label',d.label,'help',d.help,'savedAt',d.saved_at) END AS draft
    FROM standard_field_definitions f
    JOIN (SELECT field_id, field_revision, json_agg(json_build_object('revision',revision,
        'label',label,'help',help,'publishedAt',published_at) ORDER BY revision DESC) AS history
      FROM standard_question_versions GROUP BY field_id,field_revision) h
      ON (h.field_id,h.field_revision)=(f.field_id,f.revision)
    LEFT JOIN standard_question_drafts d ON (d.field_id,d.field_revision)=(f.field_id,f.revision)
    LEFT JOIN (SELECT field_id,field_revision,json_agg(json_build_object('id',version_id,
        'override',overridden) ORDER BY version_id) AS uses
      FROM standard_clause_questions GROUP BY field_id,field_revision) u
      ON (u.field_id,u.field_revision)=(f.field_id,f.revision)
    ORDER BY f.field_id, f.revision DESC`);
  return { status: 200, data: { library: rows } };
}

export async function sharedAdmin(db, body, owner) {
  if (body.action === "questions") return library(db);
  if (!["saveQuestion","discardQuestion","approveQuestion"].includes(body.action) ||
      typeof body.id !== "string" || !Number.isInteger(body.fieldRevision)) return deny(400);
  await db.query("SELECT pg_advisory_xact_lock(721649)");
  const entry = (await library(db)).data.library.find(q => q.id === body.id && q.fieldRevision === body.fieldRevision);
  if (!entry) return deny(404);
  const { draft, history: [latest] } = entry;
  if (body.revision !== latest.revision || body.token !== (draft?.token ?? null)) return deny(409);
  const key = [entry.id, entry.fieldRevision];
  if (body.action === "saveQuestion") {
    if (!validPrompt(body.label, body.help) || (body.label === latest.label && body.help === latest.help))
      return deny(422);
    await db.query(`INSERT INTO standard_question_drafts
      (field_id,field_revision,base_revision,draft_id,editor,label,help)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (field_id,field_revision) DO UPDATE SET draft_id=excluded.draft_id,
      label=excluded.label,help=excluded.help,editor=excluded.editor,saved_at=now(),base_revision=excluded.base_revision`,
      [...key,latest.revision,randomUUID(),owner,body.label,body.help]);
  } else {
    if (!draft) return deny(409);
    if (body.action === "approveQuestion") {
      if (body.label !== draft.label || body.help !== draft.help || !isDeepStrictEqual(body.uses,entry.uses))
        return deny(409);
      const published = await db.query(`INSERT INTO standard_question_versions
        (field_id,field_revision,revision,label,help,approver,draft_id)
        SELECT field_id,field_revision,base_revision+1,label,help,$5,draft_id
        FROM standard_question_drafts WHERE field_id=$1 AND field_revision=$2 AND base_revision=$3 AND draft_id=$4
        RETURNING revision`, [...key,latest.revision,draft.token,owner]);
      if (!published.rows.length) return deny(409);
    }
    await db.query("DELETE FROM standard_question_drafts WHERE field_id=$1 AND field_revision=$2 AND draft_id=$3",
      [...key,draft.token]);
  }
  return library(db);
}

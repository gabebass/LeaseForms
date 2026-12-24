import {development,definedTerms} from "./development.mjs";
import {ruleAdmin} from "./rules.mjs";
import {templateAdmin} from "./templates.mjs";
import {aiAdmin} from "./ai-admin.mjs";
import { fieldAdmin } from "./field-admin.mjs";
import { sharedAdmin } from "./shared-admin.mjs";
import { isDeepStrictEqual } from "node:util";
import { questionError } from "./questions.mjs";
import { randomBytes, randomUUID } from "node:crypto";
import { digest } from "./clauses.mjs";

export async function editorSession(db, account) {
  const token = randomBytes(32).toString("hex");
  const { rows } = await db.query(`
    INSERT INTO standard_editor_sessions (token_hash, account_id, expires_at)
    SELECT $1, account_id, now() + interval '8 hours' FROM standard_clause_owner
    WHERE account_id = $2 RETURNING account_id`, [digest(token), account]);
  if (!rows.length) return undefined;
  await db.query("DELETE FROM standard_editor_sessions WHERE expires_at <= now()");
  return token;
}

const controls = text => JSON.stringify(text.match(/\u00ab[^\u00ab\u00bb]*\u00bb|[\u00ab\u00bb]/g) ?? []);
const fields = text => (text.match(/\{[a-zA-Z_][a-zA-Z_0-9]*\}/g) ?? []).sort().join("|");
const invalid = text => /[{}]/.test(text.replace(/\{[a-zA-Z_][a-zA-Z_0-9]*\}/g, "")) ||
  /<!--\s*leaseforms:|[\u0000-\u0008\u000b-\u001f]/i.test(text);
const deny = status => ({ status, data: { error: status } });
const ok = data => ({ status: 200, data });

export async function administer(db, body) {
  if (typeof body?.grant !== "string" || body.grant.length !== 64) return deny(403);
  const auth = await db.query(`SELECT s.account_id FROM standard_editor_sessions s
    JOIN standard_clause_owner o USING(account_id)
    WHERE token_hash=$1 AND expires_at > now() AND 'account:' || s.account_id::text = $2
    FOR SHARE OF o`, [digest(body.grant), body.actor]);
  const owner = auth.rows[0]?.account_id;
  if (!owner) return deny(403);
  if(body.action==="development")return development(db,body,owner);
  if(body.action==="terms")return definedTerms(db,body,owner);
  if(body.action==="rules")return ruleAdmin(db,body,owner);
  if(body.action==="templates")return templateAdmin(db,body,owner);
  if(body.action==="ai")return aiAdmin(db,body,owner);
  if (["fields","saveFields","discardFields","approveFields"].includes(body.action))
    return fieldAdmin(db,body,owner);
  if (["questions","saveQuestion","approveQuestion","discardQuestion"].includes(body.action))
    return sharedAdmin(db, body, owner);
  if (body.action === "list") {
    const drafts = await db.query(`SELECT base_id AS "baseId", wording AS text, questions, revision, saved_at AS "savedAt"
      FROM standard_clause_drafts ORDER BY saved_at DESC`);
    const history = await db.query(`SELECT version_id AS id, base_id AS "baseId", approved_at AS "approvedAt"
      FROM standard_clause_publications ORDER BY approved_at DESC`);
    return ok({ drafts: drafts.rows, history: history.rows });
  }
  if (!["save", "approve", "discard"].includes(body.action) || typeof body.baseId !== "string") return deny(400);
  // Serialize publication and version numbering, including first saves from two tabs.
  await db.query("SELECT pg_advisory_xact_lock(721649)");
  const base = (await db.query("SELECT * FROM standard_clause_versions WHERE id=$1 FOR SHARE", [body.baseId])).rows[0];
  if (!base) return deny(404);
  const key = base.metadata.variantId ?? base.id.split("@")[0];
  const draft = (await db.query("SELECT * FROM standard_clause_drafts WHERE variant=$1 FOR UPDATE", [key])).rows[0];
  if ((draft?.revision ?? null) !== body.revision || (draft && draft.base_id !== base.id)) return deny(409);
  if (body.action === "discard" && draft) {
    await db.query("DELETE FROM standard_clause_drafts WHERE variant=$1", [key]);
    return ok({ discarded: true });
  }
  const definition = base.metadata.hotdocs;
  const questions = body.questions ?? null;
  if (questions !== null && (!definition || questionError(definition.fields, definition.visibility, questions)))
    return deny(422);
  const changed = questions !== null && !isDeepStrictEqual(questions, definition.visibility);
  if (body.action === "save") {
    if (draft?.questions && !questions) return deny(409);
    const text = body.text;
    if (typeof text !== "string" || text.length > 12000 || !text.trim() || (text === base.wording && !changed) ||
        controls(text) !== controls(base.wording) || fields(text) !== fields(base.wording) || invalid(text)) return deny(422);
    if (body.original !== base.wording || (draft && draft.base_hash !== digest(base.wording))) return deny(409);
    const { rows } = await db.query(`INSERT INTO standard_clause_drafts
      (variant, base_id, base_hash, wording, revision, editor, questions) VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (variant) DO UPDATE SET wording=excluded.wording, questions=excluded.questions, revision=excluded.revision,
        editor=excluded.editor, saved_at=now()
      RETURNING base_id AS "baseId", wording AS text, questions, revision, saved_at AS "savedAt"`,
      [key, base.id, digest(base.wording), text, randomUUID(), owner, questions && JSON.stringify(questions)]);
    return ok(rows[0]);
  }
  if (body.action !== "approve" || !draft || body.text !== draft.wording ||
      !isDeepStrictEqual(questions, draft.questions) ||
      draft.base_hash !== digest(base.wording)) return deny(409);
  const [stem, suffix] = base.id.split("@");
  const prefix = stem + "@" + suffix.replace(/\d+$/, "");
  const { rows } = await db.query("SELECT id, position, library_path FROM standard_clause_versions WHERE library_path=$1 OR starts_with(id,$2)", [base.library_path, prefix]);
  // A numeric revision and a feature alternative can share the same stem.
  const numbers = rows.filter(r => r.id.startsWith(prefix)).map(r => r.id.slice(prefix.length))
    .filter(value => /^\d+$/.test(value)).map(Number);
  const next = 1 + Math.max(...numbers);
  if (!Number.isSafeInteger(next)) return deny(409);
  const id = prefix + next;
  const metadata = { ...base.metadata, variantId: key, publishedRevision: new Date().toISOString(), parentVersionId: base.id };
  if (questions) metadata.hotdocs = { ...definition, visibility: questions };
  delete metadata.sourceRefs;
  delete metadata.source;
  metadata.sourceRefs = [];
  await db.query(`INSERT INTO standard_clause_versions(id, library_path, position, family_id, wording, metadata)
    VALUES ($1,$2,$3,$4,$5,$6)`, [id, base.library_path, 1 + Math.max(...rows.filter(r => r.library_path === base.library_path).map(r => r.position)),
    base.family_id, draft.wording, JSON.stringify(metadata)]);
  await db.query(`INSERT INTO standard_clause_approvals(version_id, reviewer, evidence, text_sha256)
    VALUES ($1,'owner',$2,$3)`, [id, "publication:" + draft.revision, digest(draft.wording)]);
  await db.query(`INSERT INTO standard_clause_publications(version_id,base_id,revision,approver)
    VALUES ($1,$2,$3,$4)`, [id, base.id, draft.revision, owner]);
  await db.query("DELETE FROM standard_clause_drafts WHERE variant=$1", [key]);
  return ok({ id });
}

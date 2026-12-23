import {elementTopics} from "./taxonomy.mjs";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual as equal } from "node:util";
import { digest } from "./clauses.mjs";
import { libraryError, tree } from "./library-model.mjs";

const reject = status => ({status, data:{error:status}});

async function read(db) {
  const {rows:history} = await db.query(`SELECT layout_id AS layout, approved_at AS published, interview_inclusion AS inclusion, answer_sources AS sources, element_kinds AS kinds
    FROM standard_library_publications ORDER BY sequence_number DESC`);
  const layout = history[0]?.layout ?? "lease@1";
  const {rows:versions} = await db.query(`SELECT f.field_id AS id, f.revision, f.field_type AS type, f.options,
    q.label, q.help, ARRAY(SELECT version_id FROM standard_clause_fields c
      WHERE (c.field_id,c.field_revision)=(f.field_id,f.revision) ORDER BY version_id) AS uses
    FROM standard_field_definitions f JOIN LATERAL (SELECT label,help FROM standard_question_versions
      WHERE (field_id,field_revision)=(f.field_id,f.revision) ORDER BY revision DESC LIMIT 1) q ON true
    ORDER BY f.field_id,f.revision DESC`);
  const {rows} = await db.query(`SELECT group_id AS id, group_revision AS revision,label,
    parent_id AS parent,repeatable,repeat_field AS repeat,condition_field AS condition,expected,
    COALESCE(json_agg(field_id ORDER BY field_position) FILTER(WHERE field_id IS NOT NULL),'[]') AS fields
    FROM standard_grouped_fields WHERE layout_id=$1
    GROUP BY sort_path,group_id,group_revision,label,parent_id,repeatable,repeat_field,condition_field,expected
    ORDER BY sort_path`,[layout]);
  if (!rows.length || !versions.length) throw Error("Missing Transaction Element Library");
  const latest = new Map();
  for (const f of versions) if (!latest.has(f.id)) latest.set(f.id,f);
  const inclusion = history[0]?.inclusion ?? {};
  const sources = history[0]?.sources ?? {};
  const kinds = history[0]?.kinds ?? (await db.query(
    "SELECT jsonb_object_agg(field_id,kind) AS kinds FROM standard_element_baseline")).rows[0].kinds;
  const published = {fields:[...latest.values()].map(({id,type,options})=>
    ({id,type,options,elementKind:kinds[id],...(Object.hasOwn(inclusion,id) && {inclusion:inclusion[id]}),
      ...(Object.hasOwn(sources,id) && {answerSource:sources[id]})})),
    groups:rows.map(({revision,...group})=>group)};
  const draft = (await db.query(`SELECT model,token,saved_at AS saved,base FROM standard_library_drafts`)).rows[0] ?? null;
  // Preserve private pre-migration work. Newly added IDs still need owner classification.
  if (draft) for(const f of draft.model.fields)
    if (!f.elementKind && Object.hasOwn(kinds,f.id)) f.elementKind=kinds[f.id];
  const parts = [layout,versions,rows];
  if (Object.keys(inclusion).length || Object.keys(sources).length) parts.push(inclusion);
  if (Object.keys(sources).length) parts.push(sources);
  parts.push(kinds);
  const fingerprint = digest(JSON.stringify(parts));
  return { latest, rows, library:{layout,history,published,versions:versions.map(v=>({...v,subjects:elementTopics(v.uses)})),fingerprint,draft} };
}

async function publish(db, state, model, owner) {
  const {latest,rows,library} = state;
  const changed = new Set();
  const revisions = new Map();
  for (const f of model.fields) {
    const old = latest.get(f.id);
    if (old && old.type === f.type && equal(old.options,f.options)) {
      revisions.set(f.id,old.revision);
      continue;
    }
    const revision = (old?.revision ?? 0)+1;
    await db.query("INSERT INTO standard_field_definitions(field_id,revision,field_type,options) VALUES ($1,$2,$3,$4)",
      [f.id,revision,f.type,JSON.stringify(f.options)]);
    if (old && (old.label !== f.id || old.help)) {
      await db.query(`INSERT INTO standard_question_versions(field_id,field_revision,revision,label,help,approver,draft_id)
        VALUES ($1,$2,2,$3,$4,$5,$6)`,[f.id,revision,old.label,old.help,owner,randomUUID()]);
    }
    changed.add(f.id);
    revisions.set(f.id,revision);
  }
  const sequence = Number(library.layout.split("@")[1])+1;
  const layout = "lease@" + sequence;
  // Layout placement and visibility can change without duplicating the group.
  let position = 0;
  for (const g of tree(model.groups)) {
    const old = rows.find(item=>item.id===g.id);
    let revision = old?.revision;
    if (!old || old.label!==g.label || old.repeat!==g.repeat || old.repeatable!==g.repeatable ||
        !equal(old.fields,g.fields) || g.fields.some(id=>changed.has(id))) {
      const result = await db.query(`INSERT INTO standard_field_groups(group_id,revision,label,repeatable,repeat_field)
        SELECT $1,COALESCE(MAX(revision),0)+1,$2,$3,$4 FROM standard_field_groups WHERE group_id=$1 RETURNING revision`,
        [g.id,g.label,g.repeatable,g.repeat]);
      revision = result.rows[0].revision;
      await db.query(`INSERT INTO standard_field_group_members(group_id,group_revision,position,field_id,field_revision)
        SELECT $1,$2,n,id,rev FROM unnest($3::text[],$4::integer[]) WITH ORDINALITY f(id,rev,n)`,
        [g.id,revision,g.fields,g.fields.map(id=>revisions.get(id))]);
    }
    await db.query(`INSERT INTO standard_field_group_layout(layout_id,group_id,group_revision,parent_id,position,condition_field,expected)
      VALUES ($1,$2,$3,$4,$5,$6,$7)`,[layout,g.id,revision,g.parent,++position,g.condition,
        g.expected===null ? null : JSON.stringify(g.expected)]);
  }
  const inclusion = Object.fromEntries(model.fields.filter(f=>f.inclusion).map(f=>[f.id,f.inclusion]));
  const kinds = Object.fromEntries(model.fields.map(f=>[f.id,f.elementKind]));
  const sources = Object.fromEntries(model.fields.filter(f=>f.answerSource).map(f=>[f.id,f.answerSource]));
  await db.query(`INSERT INTO standard_library_publications(sequence_number,layout_id,approver,token,interview_inclusion,answer_sources,element_kinds)
    VALUES($1,$2,$3,$4,$5,$6,$7)`,[sequence,layout,owner,library.draft.token,JSON.stringify(inclusion),JSON.stringify(sources),JSON.stringify(kinds)]);
}

export async function fieldAdmin(db,body,owner) {
  await db.query("SELECT pg_advisory_xact_lock(721649)");
  const state = await read(db);
  const {library} = state;
  if (body.action==="fields") return {status:200,data:{fields:library}};
  const {draft,published,fingerprint} = library;
  if (body.token!==(draft?.token ?? null) || body.base!==fingerprint) return reject(409);
  if (body.action==="discardFields") {
    if (!draft) return reject(409);
  } else {
    if (libraryError(body.model,published) || equal(body.model,published)) return reject(422);
    if (body.action==="saveFields") {
      await db.query(`INSERT INTO standard_library_drafts(singleton,model,base,token,editor) VALUES(true,$1,$2,$3,$4)
        ON CONFLICT(singleton) DO UPDATE SET model=excluded.model, base=excluded.base,token=excluded.token,
          editor=excluded.editor,saved_at=now()`,[JSON.stringify(body.model),fingerprint,randomUUID(),owner]);
      return {status:200,data:{fields:(await read(db)).library}};
    }
    if (body.action!=="approveFields" || !draft || draft.base!==fingerprint || !equal(body.model,draft.model)) return reject(409);
    await publish(db,state,draft.model,owner);
  }
  await db.query("DELETE FROM standard_library_drafts WHERE token=$1",[draft.token]);
  return {status:200,data:{fields:(await read(db)).library}};
}

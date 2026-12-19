import { clauseResponse } from "./clauses.mjs";

// Read the published layout, clause approvals and prompt revisions together.
// No private drafts or transaction answers flow through this endpoint.
export async function interviewSnapshot(db) {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const {rows:[{layout}]} = await db.query(`SELECT COALESCE((SELECT layout_id
      FROM standard_library_publications ORDER BY sequence_number DESC LIMIT 1),'lease@1') AS layout`);
    const {rows:groups} = await db.query(`SELECT group_id AS id,label,parent_id AS parent,
      repeat_field AS repeat,condition_field AS condition,expected,
      COALESCE(json_agg(json_build_object('id',field_id,'revision',field_revision,'type',field_type,
        'options',options) ORDER BY field_position) FILTER(WHERE field_id IS NOT NULL),'[]') AS fields
      FROM standard_grouped_fields WHERE layout_id=$1
      GROUP BY sort_path,group_id,label,parent_id,repeat_field,condition_field,expected ORDER BY sort_path`,[layout]);
    if (!groups.length) throw Error("Missing published interview layout");
    const catalog = await clauseResponse(db,"/catalog");
    const clauses = [];
    const seen = new Set();
    for (const {title,slug,versions} of catalog) {
      for (const v of versions) {
        if (v.status !== "approved" || seen.has(v.assemblyRoot)) continue;
        seen.add(v.assemblyRoot);
        if (v.hotdocs && Object.keys(v.hotdocs.fields).length)
          clauses.push({id:v.id,title,slug,text:v.text,definition:v.hotdocs});
      }
    }
    await db.query("COMMIT");
    return {layout,groups,clauses};
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

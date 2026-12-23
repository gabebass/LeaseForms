import { ruleSnapshot } from "./rules.mjs";
import { clauseResponse } from "./clauses.mjs";

// Read the published layout, clause approvals and prompt revisions together.
// No private drafts or transaction answers flow through this endpoint.
export async function interviewSnapshot(db) {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const {rows:[publication]} = await db.query(`SELECT layout_id, interview_inclusion, answer_sources, element_kinds
      FROM standard_library_publications ORDER BY sequence_number DESC LIMIT 1`);
    const layout = publication?.layout_id ?? "lease@1";
    const inclusion = publication?.interview_inclusion ?? {};
    const kinds = publication?.element_kinds ?? (await db.query(
      "SELECT jsonb_object_agg(field_id,kind) AS kinds FROM standard_element_baseline")).rows[0].kinds;
    const {rows:groups} = await db.query(`SELECT group_id AS id,label,parent_id AS parent,
      repeat_field AS repeat,condition_field AS condition,expected,
      COALESCE(json_agg(jsonb_build_object('id',field_id,'revision',field_revision,'type',field_type,
        'options',options,'elementKind',$4::jsonb->>field_id) || CASE WHEN $2::jsonb ? field_id THEN
          jsonb_build_object('inclusion',$2::jsonb->>field_id,'prompt',(
            SELECT jsonb_build_object('label',q.label,'help',q.help)
            FROM standard_question_versions q
            WHERE q.field_id=gf.field_id AND q.field_revision=gf.field_revision
            ORDER BY q.revision DESC LIMIT 1))
          ELSE '{}'::jsonb END || CASE WHEN $3::jsonb ? field_id THEN
          jsonb_build_object('answerSource',$3::jsonb->>field_id)
          ELSE '{}'::jsonb END ORDER BY field_position) FILTER(WHERE field_id IS NOT NULL),'[]') AS fields
      FROM standard_grouped_fields gf WHERE layout_id=$1
      GROUP BY sort_path,group_id,label,parent_id,repeat_field,condition_field,expected ORDER BY sort_path`,[layout,JSON.stringify(inclusion),JSON.stringify(publication?.answer_sources ?? {}),JSON.stringify(kinds)]);
    if (!groups.length) throw Error("Missing published interview layout");
    const catalog = await clauseResponse(db,"/catalog");
    const clauses = [];
    // These native equipment decisions are outside the imported field layout.
    // Keep the approved candidates with the draft, never resolve against a later release.
    const equipment = [], expenseClauses = [];
    const topics = new Set(["feature-allocation","direct-capital-recovery","expense-pool-capital-recovery",
      "systems-landlord","systems-tenant-single","systems-tenant-multi"]);
    const seen = new Set();
    for (const {title,slug,versions} of catalog) {
      for (const v of versions) {
        if (v.status !== "approved" || seen.has(v.assemblyRoot)) continue;
        seen.add(v.assemblyRoot);
        const key = v.id.split("@")[0];
        if (v.current && key.startsWith("leaseforms.expenses.")) expenseClauses.push({id:v.id,title,slug,text:v.text});
        if (v.current && key.startsWith("leaseforms.maintenance.") && topics.has(key.split(".").at(-1))
            && !v.hotdocs && !/[\u00ab\u00bb]/u.test(v.text))
          equipment.push({id:v.id,title,key:key.split(".").at(-1),text:v.text});
        if (v.hotdocs && Object.keys(v.hotdocs.fields).length)
          clauses.push({id:v.id,title,slug,text:v.text,definition:v.hotdocs});
      }
    }
    const rules = await ruleSnapshot(db,true);
    await db.query("COMMIT");
    return {layout,groups,clauses,equipment,expenseClauses,rules};
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

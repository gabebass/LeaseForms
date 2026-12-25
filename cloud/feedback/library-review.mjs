import { digest } from "./clauses.mjs";
import { ruleHash, validRule } from "./rules.mjs";

// Explicit projections only. Never read account, lease, interview or session content.
const sources = {
  wording: `SELECT v.id,v.family_id,v.wording,v.metadata,a.text_sha256,a.evidence,a.reviewer
    FROM standard_clause_versions v LEFT JOIN standard_clause_approvals a ON a.version_id=v.id`,
  clauseDraft: "SELECT 'draft:'||revision AS id,base_id,wording FROM standard_clause_drafts",
  termDraft: "SELECT 'draft:'||term_id||'@'||revision AS id,name,wording,topics FROM standard_term_drafts",
  element: "SELECT field_id||'@'||revision AS id,field_type,options FROM standard_field_definitions",
  classification: "SELECT field_id AS id,kind FROM standard_element_baseline",
  binding: "SELECT version_id,field_id||'@'||field_revision AS target FROM standard_clause_fields",
  template: "SELECT code||'@'||revision AS id,name,description,status FROM document_template_versions",
  native: "SELECT id,definition,sha256 FROM standard_rule_versions",
  ruleDraft: "SELECT 'draft:'||revision AS id,base_id,definition FROM standard_rule_drafts",
  applicability: "SELECT id,scope,definition,evidence FROM standard_applicability_rules",
  library: `SELECT CASE WHEN number=0 THEN 'draft:'||revision ELSE split_part(root,'@',1)||'@'||number END AS id,
    scope,bindings,definition,sha256 FROM standard_library_rules`
};

export async function readLibrary(db, {allowPartial = false} = {}) {
  await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    const rows = [], fields = new Map(), counts = {}, missing = [];
    const optional = {termDraft:"standard_term_drafts",applicability:"standard_applicability_rules"};
    for (const [kind,sql] of Object.entries(sources)) {
      if (allowPartial && optional[kind] &&
          !(await db.query("SELECT to_regclass($1) AS relation",[optional[kind]])).rows[0].relation) {
        missing.push(optional[kind]);
        continue;
      }
      const result = (await db.query(sql)).rows;
      counts[kind] = result.length;
      for (const row of result) {
        if (kind === "binding") {
          if (!fields.has(row.version_id)) fields.set(row.version_id, []);
          fields.get(row.version_id).push(row.target);
        } else rows.push({kind, ...row});
      }
    }
    for (const row of rows) if (row.kind === "wording") row.fields = fields.get(row.id)?.sort() ?? [];
    return {counts, rows, missing};
  } finally {
    await db.query("ROLLBACK");
  }
}

const root = id => id.split("@")[0];
const list = value => value == null ? [] : [value].flat();
const same = (id,target) => id === target || root(id) === target;
const requirements = {
  requiresTerm:"term", requiresTerms:"term", requiresClause:"clause", requiresClauses:"clause",
  requiresElements:"element", requiresSchedule:"template", election:"element"
};
function edges(row) {
  const refs = [];
  // Legacy Maintenance bodies inherit their actor or priority from a named slot.
  if (row.kind === "wording" && row.id.startsWith("leaseforms.maintenance."))
    for (const slot of list(row.metadata?.requiresSlots))
      refs.push({key:"requiresSlots",type:"clause",id:"leaseforms.maintenance."+slot});
  for (const [key,type] of Object.entries(requirements))
    for (const id of list(row.metadata?.[key])) refs.push({key,type,id});
  for (const id of row.fields ?? []) refs.push({key:"fields",type:"element",id});
  if (row.kind === "applicability" && row.definition.term)
    refs.push({key:"definition.term",type:"term",id:row.definition.term});
  if (row.kind === "library")
    for (const [key,binding] of Object.entries(row.bindings))
      refs.push({key:"bindings",type:"element",id:key+"@"+binding.revision});
  return refs;
}
function category(row) {
  return row.kind === "wording" ? (row.id.startsWith("leaseforms.term.") ? "term" : "clause") : row.kind;
}
function integrity(row) {
  if (row.kind === "wording") {
    if (!row.text_sha256) return "unsigned";
    if (row.reviewer !== "owner" || !row.evidence || digest(row.wording) !== row.text_sha256) return "invalid-approval";
  }
  if (row.kind === "native" && (!validRule(row.definition) || ruleHash(row.definition) !== row.sha256))
    return "invalid-native-rule";
  if (row.kind === "library") {
    const {scope,bindings,definition} = row;
    if (ruleHash({scope,bindings,definition}) !== row.sha256) return "invalid-library-rule";
  }
}

// A scenario explicitly selects co-active versions. Never infer that alternatives coexist.
export function review(rows, {selected, proposals = [], facts = {}} = {}) {
  if (!Array.isArray(proposals) || !facts || typeof facts !== "object" || Array.isArray(facts)
      || (selected !== undefined && (!Array.isArray(selected) || !selected.length ||
        selected.some(id=>typeof id !== "string") || new Set(selected).size !== selected.length)))
    throw Error("Invalid review scenario");
  const findings = [], links = [], byId = new Map();
  const issue = (code,...ids) => findings.push({code,ids});
  for (const row of [...rows,...proposals]) {
    if (!row.id || !row.kind) throw Error("Missing record identity");
    if (byId.has(row.id)) issue("duplicate-id",row.id);
    else byId.set(row.id,row);
  }
  const active = selected ? selected.map(id => {
    if (!byId.has(id)) issue("unknown-selection",id);
    return byId.get(id);
  }).filter(Boolean) : [...byId.values()];
  if (selected) for (const row of proposals)
    if (!active.includes(row)) issue("unreviewed-proposal",row.id);
  const graph = new Map(), elections = new Map(), bodies = new Map(), limits = new Map();
  for (const row of active) {
    const {id,metadata:m = {}} = row;
    const problem = integrity(row);
    if (problem && !(proposals.includes(row) && problem === "unsigned")) issue(problem,id);
    if (id.startsWith("draft:") && selected) issue("draft-selection",id);
    if (row.kind === "wording" && row.wording) {
      const hash = digest(row.wording.trim());
      if (bodies.has(hash) && root(bodies.get(hash)) !== root(id)) issue("possible-duplicate",id,bodies.get(hash));
      bodies.set(hash,id);
    }
    const targets = [];
    graph.set(id,targets);
    for (const {id:ref,type,key} of edges(row)) {
      const pool = selected && ["term","clause"].includes(type) ? active : [...byId.values()];
      const hits = pool.filter(x => category(x) === type && same(x.id,ref));
      links.push({from:id,key,ref,to:hits.map(x=>x.id)});
      if (!hits.length) issue("unresolved-"+type,id,ref);
      else if (hits.length > 1) issue("ambiguous-"+type,id,ref);
      else if (["term","clause"].includes(type)) targets.push(hits[0].id);
    }
    if (!selected) continue;
    if (m.election) {
      const prior = elections.get(m.election);
      if (prior && prior.metadata.value !== m.value) issue("incompatible-election",prior.id,id,m.election);
      elections.set(m.election,row);
      if (Object.hasOwn(facts,m.election) && facts[m.election] !== m.value) issue("election-mismatch",id,m.election);
    }
    for (const key of list(m.requiresElements)) {
      if (!Object.hasOwn(facts,key) || facts[key] == null || facts[key] === "") issue("missing-parameter",id,key);
      else {
        const field = links.find(l=>l.from===id && l.ref===key && l.key==="requiresElements");
        const spec = field?.to.length === 1 && byId.get(field.to[0]);
        if ((spec?.field_type === "multipleChoice" && !spec.options.includes(facts[key])) ||
            (spec?.field_type === "trueFalse" && typeof facts[key] !== "boolean"))
          issue("invalid-parameter",id,key);
      }
    }
    for (const other of list(m.conflictsWith))
      if (active.some(x=>same(x.id,other))) issue("declared-conflict",id,other);
    if (!["native","library"].includes(row.kind)) continue;
    const {when,require:required} = row.definition;
    if (!when) { issue("unsupported-rule",id); continue; }
    const accepts = (v,x) => (Array.isArray(v) ? v : [v]).includes(x);
    const conditions = Object.entries(when);
    if (conditions.some(([k,v])=>Object.hasOwn(facts,k) && !accepts(v,facts[k]))) continue;
    if (conditions.some(([k])=>!Object.hasOwn(facts,k))) { issue("unknown-trigger",id); continue; }
    if (!required) { issue(required === null ? "manual-review" : "unsupported-rule",id); continue; }
    for (const [key,value] of Object.entries(required)) {
      const values = Array.isArray(value) ? value : [value];
      const previous = limits.get(key);
      const allowed = previous ? previous.allowed.filter(x=>values.includes(x)) : values;
      const ids = [...(previous?.ids ?? []),id];
      limits.set(key,{allowed,ids});
      if (!allowed.length) issue("incompatible-rules",...ids,key);
      if (!Object.hasOwn(facts,key)) issue("missing-fact",id,key);
      else if (!accepts(value,facts[key])) issue("rule-violation",id,key);
    }
  }
  const visited = new Set(), path = [];
  function visit(id) {
    if (path.includes(id)) return issue("cycle",...path.slice(path.indexOf(id)),id);
    if (visited.has(id)) return;
    visited.add(id);
    path.push(id);
    for (const target of graph.get(id) ?? []) visit(target);
    path.pop();
  }
  for (const id of graph.keys()) visit(id);
  return {links,findings};
}

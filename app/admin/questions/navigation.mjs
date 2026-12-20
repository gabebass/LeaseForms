// Layout membership follows the field ID. Keep every revision selectable for pinned clauses.
export function questionNavigation(rows, groups, query, draftsOnly) {
  const term = query.trim().toLowerCase();
  const children = new Map();
  const members = new Set();
  for (const group of groups) {
    if (!children.has(group.parent)) children.set(group.parent, []);
    children.get(group.parent).push(group);
    for (const id of group.fields) members.add(id);
  }
  const unassigned = [...new Set(rows.map(q => q.id).filter(id => !members.has(id)))];
  if (unassigned.length) {
    if (!children.has(null)) children.set(null, []);
    children.get(null).push({ id: "_other", label: "Outside current layout", fields: unassigned });
  }
  const byField = new Map();
  for (const row of rows) {
    if (draftsOnly && !row.draft) continue;
    if (!byField.has(row.id)) byField.set(row.id, []);
    byField.get(row.id).push(row);
  }
  const matches = [];
  function build(group, parents) {
    const path = [...parents, group];
    const names = path.map(g => g.label).join(" / ");
    const questions = group.fields.flatMap(id => byField.get(id) ?? []).filter(q =>
      [names, q.id, q.type, q.history[0].label, q.draft?.label, ...q.uses.map(u => u.id)]
        .some(value => value?.toLowerCase().includes(term)));
    for (const question of questions) matches.push({ question, path });
    const nested = (children.get(group.id) ?? []).map(child => build(child, path)).filter(node => node.count);
    const count = questions.length + nested.reduce((n, child) => n + child.count, 0);
    const drafts = questions.filter(q => q.draft).length + nested.reduce((n, child) => n + child.drafts, 0);
    return { id: group.id, label: group.label, questions, nested, count, drafts };
  }
  const roots = (children.get(null) ?? []).map(group => build(group, [])).filter(node => node.count);
  const alphabetical = matches.map(m => m.question).sort((a,b) =>
    a.id.localeCompare(b.id, "en", { numeric: true }) || b.fieldRevision - a.fieldRevision);
  return { roots, matches, alphabetical };
}

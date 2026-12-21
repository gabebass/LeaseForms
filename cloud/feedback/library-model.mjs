const exact = (x, keys) => x && typeof x === "object" && !Array.isArray(x) &&
  Object.keys(x).sort().join(",") === keys;
const clean = s => typeof s === "string" && s.trim() === s && s.length > 0 && s.length <= 160 &&
  !/[\x00-\x1f{}«»]|hotdocs/i.test(s);
const unique = values => new Set(values.map(v => v.toLowerCase())).size === values.length;
export const elementKinds = {fact:"Fact",dealTerm:"Deal Term",derived:"Derived Value"};
export const answerSources = { manual:"Manual", calculated:"Calculated", profile:"Profile", ai:"AI-extracted" };
export const types = { text:"Text", date:"Date", trueFalse:"Yes / No", multipleChoice:"Multiple choice", dialog:"Repeat collection" };

export function libraryError(model, original) {
  if (!exact(model,"fields,groups") || !Array.isArray(model.fields) || !Array.isArray(model.groups) ||
      !model.groups.length || JSON.stringify(model).length > 160000) return "Check the library size and structure.";
  const fields = new Map(), groups = new Map(), assigned = new Set();
  for (const f of model.fields) {
    if (!f || typeof f!=="object" || Array.isArray(f)) return "Check the element definition.";
    if (typeof f.elementKind!=="string" || !Object.hasOwn(elementKinds,f.elementKind))
      return "Choose an element classification for "+f.id+".";
    const override = Object.hasOwn(f,"inclusion");
    const source = Object.hasOwn(f,"answerSource");
    if (source && (typeof f.answerSource!=="string" || f.answerSource==="manual" || !Object.hasOwn(answerSources,f.answerSource)))
      return "Choose a valid answer source.";
    if (override && !["always","never"].includes(f.inclusion)) return "Choose a valid interview inclusion setting.";
    if (!exact(f,(source?"answerSource,":"")+"elementKind,id,"+(override?"inclusion,":"")+"options,type") || !clean(f.id) || !/^[A-Za-z0-9]/.test(f.id) ||
      Object.hasOwn(Object.prototype,f.id) || !Object.hasOwn(types,f.type) || !Array.isArray(f.options))
      return "Use a unique element ID starting with a letter or number.";
    if (f.type === "multipleChoice" ? !f.options.length || !f.options.every(clean) || !unique(f.options) : f.options.length)
      return "Check the choices for " + f.id + ". Use one distinct value per line.";
    fields.set(f.id,f);
  }
  if (!unique(model.fields.map(f=>f.id)) || original.fields.some(f=>!fields.has(f.id)))
    return "Keep existing element IDs and use a unique ID for each new element.";
  for (const g of model.groups) {
    if (!exact(g,"condition,expected,fields,id,label,parent,repeat,repeatable") ||
        !clean(g.id) || !/^[a-z0-9][a-z0-9.-]*$/.test(g.id) || groups.has(g.id) ||
        !clean(g.label) || !Array.isArray(g.fields) || typeof g.repeatable !== "boolean")
      return "Give every group a unique ID and a nonempty name.";
    if (g.repeat !== null && (!g.repeatable || !g.fields.includes(g.repeat) || fields.get(g.repeat)?.type !== "dialog"))
      return "Select a repeat collection in " + g.label + ".";
    if (g.repeatable && g.fields.length && !g.repeat) return "Choose a repeat collection for " + g.label + ".";
    for (const id of g.fields) {
      if (!fields.has(id) || assigned.has(id)) return "Each field must belong to exactly one group.";
      if (fields.get(id).type === "dialog" && id !== g.repeat) return "Set " + id + " as the repeat collection for " + g.label + ".";
      assigned.add(id);
    }
    groups.set(g.id,g);
  }
  if (assigned.size !== fields.size) return "Assign each field to a group.";
  for (const g of groups.values()) {
    let p = g.parent;
    const seen = new Set([g.id]);
    while (p !== null) {
      if (seen.has(p) || !groups.has(p)) return "Check the parent of " + g.label + ". A group cannot contain itself.";
      seen.add(p);
      p = groups.get(p).parent;
    }
    if (g.condition === null && g.expected === null) continue;
    const f = fields.get(g.condition);
    if (!f || !groups.get(g.parent)?.fields.includes(f.id) ||
        !(f.type === "trueFalse" ? typeof g.expected === "boolean" : f.type === "multipleChoice" && f.options.includes(g.expected)))
      return "Choose a valid parent question and answer for " + g.label + ".";
  }
  return "";
}

export function tree(groups, parent = null) {
  return groups.filter(g=>g.parent === parent).flatMap(g=>[g,...tree(groups,g.id)]);
}

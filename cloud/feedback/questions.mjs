const object = value => value && typeof value === "object" && !Array.isArray(value);
const sameKeys = (a, b) => Object.keys(a).length === Object.keys(b).length &&
  Object.keys(a).every(key => Object.hasOwn(b, key));
const clean = (value, max) => typeof value === "string" && value.length <= max &&
  !/[\u0000-\u001f{}«»]|hotdocs/i.test(value);

export const validPrompt = (label, help) => clean(label, 160) && !!label.trim() && clean(help, 320);

// Shared by the visual editor and the owner-only SQL write path.
export function questionError(fields, original, rules) {
  if (!object(rules) || rules.version !== 1 || !original ||
      JSON.stringify(original.elections) !== JSON.stringify(rules.elections) ||
      Object.keys(rules).some(k => !["version", "elections", "when", "prompts"].includes(k)) ||
      !object(rules.when) || !sameKeys(fields, rules.when) ||
      JSON.stringify(rules).length > 30000) return "Check the question list and rule size.";
  if (rules.prompts !== undefined) {
    if (!object(rules.prompts)) return "Check the question labels.";
    for (const [key, item] of Object.entries(rules.prompts)) {
      if (!Object.hasOwn(fields, key) || !object(item) || !sameKeys(item, { label: "", help: "" }) ||
          !validPrompt(item.label, item.help))
        return "Enter a question and plain text guidance for " + key + ".";
    }
  }
  const dependencies = new Map();
  for (const [name, paths] of Object.entries(rules.when)) {
    if (!Array.isArray(paths) || paths.length > 20) return "Use up to 20 alternatives for " + name + ".";
    const parents = new Set();
    for (const path of paths) {
      if (!object(path) || (!Object.keys(path).length && paths.length > 1))
        return "Complete each condition for " + name + ".";
      for (const [parent, value] of Object.entries(path)) {
        if (!original.elections.includes(parent) ||
            !(fields[parent].type === "trueFalse" ? typeof value === "boolean" : fields[parent].options.includes(value)))
          return "Choose a valid answer for " + name + ".";
        parents.add(parent);
      }
    }
    dependencies.set(name, parents);
  }
  const visiting = new Set(), done = new Set();
  function cycle(key) {
    if (done.has(key)) return false;
    if (visiting.has(key)) return true;
    visiting.add(key);
    for (const parent of dependencies.get(key)) if (cycle(parent)) return true;
    visiting.delete(key);
    done.add(key);
    return false;
  }
  for (const key of dependencies.keys())
    if (cycle(key)) return "Circular rule involving " + key + ". Choose a different question.";
  return "";
}

import repeatIds from "./repeat-ids.json" with { type: "json" };

export const fieldId = name => Object.hasOwn(repeatIds, name) ? repeatIds[name] : name;

// Strict interpreter for the controls in R107. No script execution.
export function sampleDefaults(text, fields) {
  return Object.fromEntries(Object.entries(fields).map(([name, f]) => [name,
          f.type === "dialog" ? "1" : f.type === "trueFalse" ? "Yes" :
            f.options.find(opt => text.includes(name + ' = "' + opt + '"')) ?? f.options[0] ?? ""]));
}

export function compileSource(text) {
  const parts = text.split(/«([^»]*)»/u);
  let i = 0;
  function block() {
    const nodes = [];
    while (i < parts.length) {
      nodes.push(parts[i++]);
      if (i === parts.length) break;
      const token = parts[i++].trim().replace(/^END IF\|$/, "END IF");
      if (/^(END |ELSE)/.test(token)) return { nodes, stop: token };
      if (token.startsWith("IF ")) {
        const arms = [];
        let test = token.slice(3);
        for (;;) {
          const body = block();
          arms.push({ test, nodes: body.nodes });
          if (body.stop === "END IF") break;
          if (!test || !/^ELSE( IF .+)?$/.test(body.stop)) throw Error("Unclosed IF");
          test = body.stop.slice(8);
        }
        nodes.push({ arms });
      } else if (token.startsWith("REPEAT ")) {
        const [name, format] = token.slice(7).split(":");
        const body = block();
        if (body.stop !== "END REPEAT") throw Error("Unclosed repeat");
        nodes.push({ name, format, repeat: body.nodes });
      } else if (![".a", ".ae"].includes(token)) {
        const [name, format] = token.split(":");
        nodes.push({ name, format });
      }
    }
    return { nodes };
  }
  const result = block();
  if (result.stop) throw Error("Unmatched " + result.stop);
  return result.nodes;
}

const present = v => v !== undefined && v !== null && String(v).trim() !== "";
export function renderSource(text, answers, fields = {}) {
  return renderProgram(compileSource(text), answers, fields);
}

export function renderProgram(program, answers, fields = {}, rules) {
  return evaluate(program, answers, fields, undefined, rules);
}

export function traceFields(program, answers, fields) {
  const used = new Set();
  evaluate(program, answers, fields, used);
  return used;
}

export function visibleQuestions(fields, rules, answers) {
  if (rules?.version !== 1 || !rules.when || !Array.isArray(rules.elections))
    throw Error("SQL question visibility migration required");
  const visible = new Set();
  const pending = new Set();
  const checked = new Set();
  function visit(name) {
    if (checked.has(name)) return visible.has(name);
    if (pending.has(name) || !Object.hasOwn(fields, name) || !Array.isArray(rules.when[name]))
      throw Error("Invalid visibility dependency for " + name);
    pending.add(name);
    const show = rules.when[name].some(path => Object.entries(path).every(([parent, expected]) =>
      visit(parent) && Object.hasOwn(answers, parent) && answers[parent] === expected));
    pending.delete(name);
    checked.add(name);
    if (show) visible.add(name);
    return show;
  }
  Object.keys(fields).forEach(visit);
  return visible;
}

export function previewVariation(program, answers, fields, rules) {
  const visible = visibleQuestions(fields, rules, answers);
  const active = Object.fromEntries(Object.entries(answers).filter(([key]) => visible.has(key)));
  return { ...renderProgram(program, active, fields), visible };
}

function evaluate(program, answers, fields, visible, rules) {
  const scopes = new WeakMap();
  function allowed(scope, name) {
    if (!rules) return true;
    if (!scopes.has(scope)) scopes.set(scope, visibleQuestions(fields, rules, scope));
    return scopes.get(scope).has(name);
  }
  const issues = new Set();
  // Imported fixtures use the signed source keys. App inputs use SQL identifiers.
  const binding = (name, scope) => Object.hasOwn(fields, fieldId(name)) || Object.hasOwn(scope, fieldId(name))
    ? fieldId(name) : name;
  function value(scope, name) {
    visible?.add(name);
    const v = allowed(scope,name) && Object.hasOwn(scope, name) ? scope[name] : undefined;
    const field = fields[name];
    if (!present(v) || (field?.type === "multipleChoice" && !field.options.includes(v)) ||
        (field?.type === "trueFalse" && typeof v !== "boolean")) {
      issues.add("Check " + name);
      return undefined;
    }
    return v;
  }
  function atom(expr, scope) {
    const fn = /^(ANSWERED|COUNT)\(\s*(.*?)\s*\)( > 1)?$/.exec(expr);
    if (fn) fn[2] = binding(fn[2], scope);
    if (fn) visible?.add(fn[2]);
    if (fn && !allowed(scope,fn[2])) return false;
    if (fn) return fn[1] === "ANSWERED" ? present(scope[fn[2]]) : scope[fn[2]]?.length > 1;
    const match = /^(.+?)\s+(!?=) ("(.*)"|TRUE)$/.exec(expr);
    if (!match) return value(scope, expr) === true;
    const actual = value(scope, match[1]);
    let expected = match[4] ?? true;
    if (expected === "Landlor broker only") {
      expected = "Landlord broker only";
      if (actual === expected) issues.add("Verify landlord broker selection due to a spelling discrepancy in the source");
    }
    return actual !== undefined && (match[2] === "=" ? actual === expected : actual !== expected);
  }
  function run(nodes, scope) {
    return nodes.map(node => {
      if (typeof node === "string") return node;
      if (node.arms) {
        const arm = node.arms.find(({ test }) => !test ||
          test.split(" OR ").some(group => group.split(" AND ").every(expr => atom(expr.trim(), scope))));
        return arm ? run(arm.nodes, scope) : "";
      }
      const name = binding(node.name, scope);
      const v = value(scope, name);
      if (node.repeat) {
        if (!Array.isArray(v) || !v.length) {
          issues.add("Supply " + name);
          return "[" + name + "]";
        }
        const items = v.map(row => run(node.repeat, { ...scope, ...row }).trim());
        if (!node.format || items.length < 2) return items.join("\n");
        const last = items.pop();
        return items.join(", ") + (items.length > 1 && node.format.includes(", and") ? "," : "") + " and " + last;
      }
      if (v === undefined) return "[" + name + "]";
      return node.format === "LIKE THIS" ? String(v).toUpperCase() : String(v);
    }).join("");
  }
  if ((fields["Rent Type"] || program.some(node => node.arms?.some(arm => arm.test.startsWith("Rent Type =")))) && answers["Rent Type"] === "Annual")
    issues.add("Annual rent has no approved wording");
  const output = run(program, answers).replace(/\n{3,}/g, "\n\n").trim();
  if (output.includes("Year\nPSF\nMonthly\nAnnually")) issues.add("Complete the rent schedule");
  if (/EXHIBIT __|_{2,}/.test(output)) issues.add("Complete blanks and verify exhibit references or signature lines");
  return { text: output, issues: [...issues] };
}

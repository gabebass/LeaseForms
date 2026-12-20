import { useState } from "react";
import type { SharedPrompts, Version } from "@/standard/catalog";
import type { Visibility } from "@/standard/hotdocs.mjs";
import { fieldId, compileSource, sampleDefaults } from "@/standard/hotdocs.mjs";
import SourcePreview from "../[variant]/source-preview";

type Path = Visibility["when"][string][number];
const answer = (v: boolean | string) => typeof v === "boolean" ? (v ? "Yes" : "No") : v;
const prompt = (rules: Visibility, id: string, shared?: SharedPrompts) => rules.prompts?.[id] ??
  { label: shared?.[id]?.label ?? fieldId(id), help: shared?.[id]?.help ?? "" };
function describe(paths: Path[]) {
  if (!paths.length) return "Never";
  return paths.map(path => Object.entries(path).map(([key, value]) =>
    key + " is “" + answer(value) + "”").join(" and ") || "Always").join(" or ");
}

export function QuestionReview({ original, rules, shared }: { shared?: SharedPrompts; original: Visibility; rules: Visibility }) {
  return <div className="question-review">{Object.keys(rules.when).map(id => {
    const before = prompt(original, id, shared), after = prompt(rules, id, shared);
    const rows = [
      ["Source", original.prompts?.[id] ? "Clause override" : "Shared question", rules.prompts?.[id] ? "Clause override" : "Shared question"],
      ["Question", before.label, after.label], ["Guidance", before.help, after.help],
      ["Show when", describe(original.when[id]), describe(rules.when[id])],
    ].filter(([, a, b]) => a !== b);
    return rows.length ? <section key={id}><h3>{fieldId(id)}</h3>
      {rows.map(([label, a, b]) => <div key={label}><strong>{label}</strong>
        <del>{a || "None"}</del><ins>{b || "None"}</ins></div>)}</section> : null;
  })}</div>;
}

export default function Questions({ base, text, rules, update, disabled, problem, focus }: {
  focus?: { field:string; visibility:boolean };
  base: Version; text: string; rules: Visibility; update: (next: Visibility) => void; disabled: boolean; problem: string;
}) {
  const { fields, visibility: original, shared } = base.hotdocs!;
  const ids = Object.keys(fields);
  const [id, select] = useState(focus?.field ?? ids[0]);
  const [preview, showPreview] = useState(false);
  const item = prompt(rules, id, shared);
  const common = shared?.[id];
  const paths = rules.when[id];
  const mode = !paths.length ? "never" : Object.keys(paths[0]).length ? "conditional" : "always";
  const parents = rules.elections.filter(name => name !== id);
  const options = (name: string) => fields[name].type === "trueFalse" ? [true, false] : fields[name].options;
  const first = (key: string) => ({ [key]: options(key)[0] });
  function change(next: Path[], value = item, override = !!rules.prompts?.[id]) {
    const prompts = { ...rules.prompts };
    if (!override) delete prompts[id];
    else prompts[id] = value;
    const result = { ...rules, prompts, when: { ...rules.when, [id]: next } };
    if (!Object.keys(prompts).length) delete (result as Visibility).prompts;
    update(result);
  }
  function replace(index: number, next: Path) {
    change(paths.map((path, i) => i === index ? next : path));
  }
  const changed = (key: string) => JSON.stringify([rules.prompts?.[key],rules.when[key]]) !==
    JSON.stringify([original.prompts?.[key],original.when[key]]);
  return <>
    <fieldset disabled={disabled} className="question-form">
      {!focus && <label>Question to edit
        <select value={id} onChange={e => select(e.target.value)}>
          {ids.map(key => <option key={key} value={key}>{fieldId(key)}{changed(key) ? " · Edited" : ""}</option>)}
        </select>
      </label>}
      <div className="question-info">
        <span>{({ trueFalse: "Yes / No", multipleChoice: "Multiple choice", dialog: "Repeat count", date: "Date", text: "Text", number: "Number" } as Record<string,string>)[fields[id].type] ?? fields[id].type}</span>
        {fields[id].options.length > 0 && <details><summary>Answer choices ({fields[id].options.length})</summary>
          {fields[id].options.join(" · ")}</details>}
        <button disabled={!changed(id)} onClick={() => change(original.when[id], prompt(original, id, shared), !!original.prompts?.[id])}>Reset question</button>
      </div>
      {!focus?.visibility && <>
      {common && <div className="scope-note">
        <strong>{rules.prompts?.[id] ? "Clause override" : "Shared question v" + common.revision}</strong>
        <p>Editing here changes this clause only. Visibility always belongs to this clause.</p>
        {!focus && <a className="inline" href={"/admin/fields?" + new URLSearchParams({ tab:"question", field: common.fieldId, rev: String(common.fieldRevision) })}>Edit shared question</a>}
        {rules.prompts?.[id] && <button onClick={() => change(paths, item, false)}>Use shared question</button>}
      </div>}
      <label>Question text<input maxLength={160} value={item.label}
        onChange={e => change(paths, { ...item, label: e.target.value }, true)} /></label>
      <label>Guidance (optional)<input maxLength={320} placeholder="Help someone answer this question" value={item.help}
        onChange={e => change(paths, { ...item, help: e.target.value }, true)} /></label>
      </>}
      {(!focus || focus.visibility) && <>
      <div className="visibility-heading">Show this question</div>
      <div className="visibility-options">{[["always","Always"],["conditional","When conditions match"],["never","Never"]].map(([key, label]) =>
        <button key={key} aria-pressed={key === mode} disabled={key === "conditional" && !parents.length}
          onClick={() => key !== mode && change(key === "always" ? [{}] : key === "never" ? [] : [first(parents[0])])}>{label}</button>)}</div>
      {mode === "never" && <p className="muted">This question will be hidden. Check the preview for missing details or omitted wording.</p>}
      {mode === "conditional" && <>
        <p className="muted">All conditions in a group must match. Any one group can show the question.</p>
        {paths.map((path, i) => {
          const available = parents.filter(key => !Object.hasOwn(path, key));
          return <section key={i} className="rule-group">
            <header><strong>{i ? "Or show when" : "Show when"}</strong>
              {paths.length > 1 && <button onClick={() => change(paths.filter((_, j) => j !== i))}>Remove group</button>}</header>
            {Object.entries(path).map(([key, value], j) => <div className="condition-row" key={j}>
              <select aria-label={"Condition " + (i+1) + "." + (j+1) + " question"} value={key} onChange={e => {
                const next = { ...path };
                delete next[key];
                replace(i, { ...next, ...first(e.target.value) });
              }}>{parents.map(k => <option value={k} key={k} disabled={k !== key && !available.includes(k)}>{k}</option>)}</select>
              <span>is</span>
              <select aria-label={"Condition " + (i+1) + "." + (j+1) + " answer"} value={answer(value)}
                onChange={e => replace(i, { ...path, [key]: options(key)[e.target.selectedIndex] })}>
                {options(key).map(v => <option key={answer(v)}>{answer(v)}</option>)}</select>
              {Object.keys(path).length > 1 && <button onClick={() => {
                const next = { ...path }; delete next[key]; replace(i, next);
              }}>Remove</button>}
            </div>)}
            {!!available.length && <button onClick={() => replace(i, { ...path, ...first(available[0]) })}>+ Add condition</button>}
          </section>;
        })}
        {paths.length < 20 && <button onClick={() => change([...paths, first(parents[0])])}>+ Add alternative group</button>}
      </>}
      </>}
    </fieldset>
    <button className="outline preview-toggle" aria-expanded={preview} onClick={() => showPreview(!preview)}>
      {preview ? "Close preview" : "Preview questions and wording"}</button>
    {preview && !problem && <section className="question-preview"><SourcePreview edit version={{ ...base,
      variation: { fields, visibility: { ...rules, prompts: { ...shared, ...rules.prompts } }, program: compileSource(text), defaults: sampleDefaults(text, fields) } }} /></section>}
  </>;
}

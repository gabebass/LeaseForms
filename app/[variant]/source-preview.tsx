import { useState } from "react";
import { renderSource } from "@/standard/hotdocs.mjs";
import type { Version } from "@/standard/catalog";

export default function SourcePreview({ version, edit }: { version: Version; edit: boolean }) {
  const { fields, start, end } = version.hotdocs!;
  const entries = Object.entries(fields);
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(
    entries.map(([name, f]) => [name, f.type === "dialog" ? "1" : f.type === "trueFalse" ? "Yes" :
      f.options.find(opt => version.text.includes(name + ' = "' + opt + '"')) ?? f.options[0] ?? ""])
  ));
  const answers = Object.fromEntries(entries.map(([name, f]) => [name,
    f.type === "dialog" ? Array.from({ length: Number(values[name]) }, () => ({})) :
    f.type === "trueFalse" ? values[name] === "Yes" : values[name]]));
  const result = renderSource(version.text, answers, fields);
  const issues = result.issues.filter(issue => !issue.startsWith("Check "));
  return <>
    <div className="view-label">{edit ? "Try a variation" : "Clause wording"}<span>R107 · ¶ {start}–{end}</span></div>
    {entries.length > 0 && <>
      <p className="muted inset">{edit ? "Preview only. Repeated parties use the same sample answers. Changes stay in this tab." :
        "Illustrative selection. Open Variations to change answers or expand the source below to see every branch."}</p>
      {edit && <div className="source-fields">{entries.map(([name, field]) => {
        const options = field.type === "dialog" ? ["1","2","3"] : field.type === "trueFalse" ? ["Yes","No"] : field.options;
        const props = { value: values[name], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
          setValues({ ...values, [name]: e.target.value }) };
        return <label key={name}>{name}{field.type === "dialog" && " · count"}
          {options.length ? <select {...props}>{options.map(opt => <option key={opt}>{opt}</option>)}</select> :
            <input {...props} placeholder="Unanswered" />}
        </label>;
      })}</div>}
    </>}
    <p className="legal">{result.text || "Omitted with these answers."}</p>
    {issues.map(issue => <p key={issue} className="muted">{issue}</p>)}
    {entries.length > 0 && <details className="source-code"><summary>Full template with HotDocs controls</summary>
      <p className="legal">{version.text}</p></details>}
  </>;
}

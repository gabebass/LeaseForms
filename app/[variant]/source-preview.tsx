import { useState } from "react";
import { fieldId, previewVariation } from "@/standard/hotdocs.mjs";
import type { Version } from "@/standard/catalog";

export default function SourcePreview({ version, edit, after }: { version: Version; edit: boolean; after?:(text:string)=>React.ReactNode }) {
  const { fields, program, defaults, visibility } = version.variation!;
  const entries = Object.entries(fields);
  const [values, setValues] = useState(defaults);
  const answers = Object.fromEntries(entries.map(([name, f]) => [name,
    f.type === "dialog" ? Array.from({ length: Number(values[name]) }, () => ({})) :
    f.type === "trueFalse" ? values[name] === "Yes" : values[name]]));
  const result = previewVariation(program, answers, fields, visibility);
  const issues = result.issues.filter(issue => !issue.startsWith("Check "));
  return <>
    <div className="view-label">{edit ? "Try a variation" : "Clause wording"}</div>
    {entries.length > 0 && <>
      <p className="muted inset">{edit ? "Preview only. Repeated parties use the same sample answers. Changes stay in this tab." :
        "Illustrative selection. Open Variations to change answers."}</p>
      {edit && <div className="source-fields">{entries.map(([name, field]) => {
        if (!result.visible.has(name)) return null;
        const options = field.type === "dialog" ? ["1","2","3"] : field.type === "trueFalse" ? ["Yes","No"] : field.options;
        const props = { value: values[name], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
          setValues({ ...values, [name]: e.target.value }) };
        const prompt = visibility.prompts?.[name];
        return <label key={name}>{prompt?.label ?? fieldId(name)}{field.type === "dialog" && " · count"}
          {prompt?.help && <small className="muted">{prompt.help}</small>}
          {options.length ? <select {...props}>{options.map(opt => <option key={opt}>{opt}</option>)}</select> :
            <input {...props} placeholder="Unanswered" />}
        </label>;
      })}</div>}
    </>}
    <p className="legal">{result.text || "Omitted with these answers."}</p>
    {issues.map(issue => <p key={issue} className="muted">{issue}</p>)}
    {after?.(result.text)}
  </>;
}

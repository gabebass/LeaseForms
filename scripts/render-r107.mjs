import { readFileSync } from "node:fs";
import { fieldId, renderProgram, compileSource, previewVariation, renderSource, visibleQuestions } from "../standard/hotdocs.mjs";

const { answers, templates } = JSON.parse(readFileSync(0, "utf8"));
const results = templates.map(({ text, fields, visibility, questionsOnly, interviewRules }) => {
  if (interviewRules) {
    const canonical = obj => Object.fromEntries(Object.entries(obj).map(([k,v])=>[fieldId(k),v]));
    const when = canonical(interviewRules.when);
    for (const id of Object.keys(when)) when[id] = when[id].map(canonical);
    return renderProgram(compileSource(text), answers, canonical(fields), {...interviewRules,when});
  }
  if (questionsOnly) return [...visibleQuestions(fields, visibility, answers)];
  if (!visibility) return renderSource(text, answers, fields);
  const result = previewVariation(compileSource(text), answers, fields, visibility);
  return { ...result, visible: [...result.visible] };
});
process.stdout.write(JSON.stringify(results));

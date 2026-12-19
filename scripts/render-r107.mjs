import { readFileSync } from "node:fs";
import { compileSource, previewVariation, renderSource, visibleQuestions } from "../standard/hotdocs.mjs";

const { answers, templates } = JSON.parse(readFileSync(0, "utf8"));
const results = templates.map(({ text, fields, visibility, questionsOnly }) => {
  if (questionsOnly) return [...visibleQuestions(fields, visibility, answers)];
  if (!visibility) return renderSource(text, answers, fields);
  const result = previewVariation(compileSource(text), answers, fields, visibility);
  return { ...result, visible: [...result.visible] };
});
process.stdout.write(JSON.stringify(results));

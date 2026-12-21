import { readFileSync } from "node:fs";
import { fieldId, renderProgram, compileSource, previewVariation, renderSource, visibleQuestions } from "../standard/hotdocs.mjs";

import {additions,recoverySource} from "../standard/expense-clauses.mjs";
import {checkExpenses,validateExpense} from "../standard/expenses.mjs";
const { answers, templates, expense } = JSON.parse(readFileSync(0, "utf8"));
if(expense){
  validateExpense(expense);
  checkExpenses({plan:expense,manual:[]},answers);
  const extra=additions(templates,expense);
  for(const t of templates){
    t.text=extra.find(c=>c.id===t.id)?.text??recoverySource(t.id,t.text,expense);
  }
}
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

import {readFileSync} from "node:fs";
import {prepareInterview,interviewView} from "../standard/interview.mjs";

const {snapshot,answers} = JSON.parse(readFileSync(0,"utf8"));
const spec=prepareInterview(snapshot);
const {sections,answers:active}=interviewView(spec,answers,{evidenced:true});
function unresolved(s) {
  return {...s,instances:s.instances.map(row=>({...row,
    questions:row.questions.filter(q=>q.value===undefined),
    subgroups:row.subgroups.map(unresolved)}))};
}
process.stdout.write(JSON.stringify({layout:spec.layout, versions:spec.clauses.map(c=>c.id),
  warnings:spec.warnings,sections:sections.map(unresolved),answers:active}));

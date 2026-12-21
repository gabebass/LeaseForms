import {recoverySource} from "./expense-clauses.mjs";
import { compileSource, fieldId, renderProgram, visibleQuestions } from "./hotdocs.mjs";

const object = x => x && typeof x==="object" && !Array.isArray(x);
const own = (o,k) => Object.hasOwn(o,k);
const canonical = o => Object.fromEntries(Object.entries(o).map(([k,v])=>[fieldId(k),v]));

// Compile on the server. Only published prompts and structured controls go to the browser.
export function prepareInterview({layout, groups, clauses, equipment=[], expenseClauses=[]}) {
  const fields = new Map(groups.flatMap(g=>g.fields.map(f=>[f.id,f])));
  const warnings = new Set();
  const prepared = clauses.map(({id,title,slug,text,definition:d})=>{
    const fieldsById = canonical(d.fields);
    const prompts = {};
    for (const key of Object.keys(d.fields)) {
      const name = fieldId(key), field = fields.get(name), shared = d.shared?.[key];
      if (!field || !shared || shared.fieldId!==name || shared.fieldRevision!==field.revision)
        warnings.add(name + " has a different field revision or placement in " + title + ". Review before assembly.");
      prompts[name] = d.visibility.prompts?.[key] ?? shared ?? {label:name,help:""};
    }
    const rules = { version:d.visibility.version, elections:d.visibility.elections.map(fieldId),
      when:Object.fromEntries(Object.entries(d.visibility.when).map(([k,paths])=>[fieldId(k),paths.map(canonical)])) };
    let recovery;
    if(expenseClauses.length)for(const key of ["cam","insurance","tax"]){
      try{
        const source=recoverySource(id,text,{[key]:"stop"});
        if(source!==text)recovery={key,program:compileSource(source)};
      }catch{recovery={key,error:true};}
    }
    return {id,title,slug,recovery,fields:fieldsById,prompts,rules,program:compileSource(text)};
  });
  return {layout,groups,equipment,expenseClauses,clauses:prepared,warnings:[...warnings]};
}

function valid(f,v) {
  if (f.type==="trueFalse") return typeof v==="boolean";
  if (typeof v!=="string" || v.length>10000) return false;
  return f.type!=="multipleChoice" || f.options.includes(v);
}

export function checkAnswers(spec,answers) {
  const scopes = new Map([[null,new Map()]]);
  const inherited = new Map();
  for (const g of spec.groups) {
    const parent = inherited.get(g.parent) ?? null;
    if (g.repeat) scopes.set(g.repeat,new Map());
    inherited.set(g.id,g.repeat ?? parent);
    for (const f of g.fields) scopes.get(f.id===g.repeat ? parent : g.repeat ?? parent).set(f.id,f);
  }
  const ids = new Set();
  function check(row,scope) {
    if (!object(row)) throw Error("Invalid answer record.");
    for (const [key,value] of Object.entries(row)) {
      if (key==="_recordId" && scope && typeof value==="string" && value.length>0 && value.length<=100 && !ids.has(value)) {
        ids.add(value); continue;
      }
      const field = scopes.get(scope).get(key);
      if (!field) throw Error("Unknown or misplaced answer. Check the interview layout.");
      if (field.type==="dialog") {
        if (!Array.isArray(value) || value.length>100) throw Error("Invalid repeat collection.");
        for (const child of value) check(child,key);
      } else if (!valid(field,value)) throw Error("Invalid answer for "+key+".");
    }
  }
  check(answers,null);
}

// Each scope owns its answers. Descendant rows can activate a shared parent
// question (for example an attorney address used inside a party notice).
export function interviewView(spec, input, { evidenced = false } = {}) {
  // An unbound question can be collected independently. Explicit clause
  // visibility still gates bound fields, even when inclusion is Always.
  const referenced = new Set(spec.clauses.flatMap(c => Object.keys(c.fields)));
  function eligible(field, visible) {
    if (field.inclusion === "never" && !evidenced) return false;
    return visible || (!referenced.has(field.id) && (field.inclusion === "always" || field.inclusion === "never"));
  }
  checkAnswers(spec,input);
  const children = new Map();
  for (const group of spec.groups) {
    if (!children.has(group.parent)) children.set(group.parent,[]);
    children.get(group.parent).push(group);
  }
  function pass(previous) {
    const sections = [], answers = {};
    function walk(g,raw,known,out,outer,path,depth,list) {
      const scope = {...outer,...known};
      if (g.condition && scope[g.condition]!==g.expected) return;
      const key = g.repeat;
      const rows = key ? raw[key] ?? [] : [raw];
      const instances = [];
      const uses = new Set();
      const collection = key && g.fields.find(field => field.id === key);
      if (key) {
        for (const c of spec.clauses) if (own(c.fields,key) && visibleQuestions(c.fields,c.rules,scope).has(key)) uses.add(c.id);
        if (!eligible(collection, uses.size) || (collection.inclusion === "never" && !rows.length)) return;
        if (rows.length) out[key]=[];
      }
      for (const [index,row] of rows.entries()) {
        const saved = key ? known[key]?.[index] ?? {} : known;
        const current = key ? {...scope,...saved} : scope;
        const target = key ? {} : out;
        if (key) {
          if (row._recordId) target._recordId=row._recordId;
          out[key].push(target);
        }
        const at = key ? [...path,key,index] : path;
        const questions = [];
        for (const field of g.fields) {
          if (field.id===key || spec.hidden?.has(field.id)) continue;
          const matches = [];
          for (const c of spec.clauses) {
            if (!own(c.fields,field.id)) continue;
            const visible = candidate => visibleQuestions(c.fields,c.rules,candidate).has(field.id);
            const relevant = visible(current) || (!at.length && Object.values(current).some(v=>
              Array.isArray(v) && v.some(child=>visible({...current,...child}))));
            if (relevant) matches.push({id:c.id,title:c.title,...c.prompts[field.id]});
          }
          if (!eligible(field, matches.length)) continue;
          const value = row[field.id];
          if (value!==undefined && (typeof value!=="string" || value.trim())) target[field.id]=value;
          if (field.inclusion === "never" || spec.locked?.has(field.id)) continue;
          const prompt = matches[0] ?? field.prompt ?? {label:field.id, help:""};
          const shared = matches.every(m=>m.label===matches[0].label && m.help===matches[0].help);
          questions.push({...field,path:at,value,uses:matches,label:shared?prompt.label:field.id,
            help:shared?prompt.help:"",different:!shared});
        }
        const subgroups = [];
        for (const child of children.get(g.id) ?? [])
          walk(child,row,saved,target,current,at,depth+1,subgroups);
        if (key || questions.length || subgroups.length)
          instances.push({path:at,recordId:row._recordId,questions,subgroups});
      }
      if (collection?.inclusion === "never") return;
      if (key || instances.length) list.push({...(collection?.answerSource && {answerSource:collection.answerSource}),id:g.id,label:g.label,repeat:key,path,instances,uses:[...uses]});
    }
    for (const g of children.get(null) ?? []) walk(g,input,previous,answers,{},[],0,sections);
    return {sections,answers};
  }
  // Start from no assumed answers. Only admitted values may open the next branch.
  let previous = {};
  for (let i=0;i<=spec.groups.length+spec.groups.flatMap(g=>g.fields).length;i++) {
    const view=pass(previous);
    if (JSON.stringify(view.answers)===JSON.stringify(previous)) return view;
    previous=view.answers;
  }
  throw Error("The published layout has conflicting conditions.");
}

export function renderInterviewClause(clause,answers) {
  return renderProgram(clause.program,answers,clause.fields,clause.rules);
}

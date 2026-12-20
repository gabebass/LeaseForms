import {interviewView,renderInterviewClause,type Interview,type Answers,type Question,type Section} from "./interview.mjs";

export const duties = ["HVAC maintenance","HVAC repair","HVAC replacement","HVAC reimbursement"];
const parties = new Map([["Lessor Name","Lessors"],["Lessee Name","Lessees"]]);
const choices = ["Landlord","Tenant"];
type Value = string|boolean;
export type Original = {id:string;name:string;size:number;sha256:string;saved:string};
export type Source = {name:string; pages:string[];originalId?:string};
export type Proposal = {id:string;field:string;value:Value;quote:string;page:number;record?:string;key?:string;scope?:string;recordId?:string;collection?:string;parentId?:string;
  status:"pending"|"accepted"|"rejected"|"deferred";final?:Value};
export type Turn = {expenses?:import('./expenses.mjs').Hint[];property?:import("./profiles").PropertyClue[];id:string;date:string;message:string;source?:Source;proposals:Proposal[];
  shown?:(Topic & {date:string})[];plan?:{key:string;question:string;purpose?:string}[];replyTo?:Topic;response:string;target?:string;question?:string;skipped:number};
export type Ledger = {expenseHistory?:import('./expenses.mjs').ExpenseRecord[];sources?:import('./profiles').Source[];draft?:{message:string;source?:Source;date:string};turns:Turn[];decisions:Record<string,string>;
  events:{date:string;actor:string;proposal:string;action:string;value?:Value;prior?:Value;versions:string[]}[]};
export type Review = {id:string;action:"accepted"|"rejected"|"deferred";value?:Value};
export type Input = {message:string;source?:Source;consent:boolean;next?:boolean};
export type Topic = {purpose?:string;field:string;key?:string;scope?:string;question:string};
export type Candidate = {id:string;title:string;text:string;issues:string[];basis:string};

export function fieldsFor(spec:Interview) {
  const repeated=new Set<string>();
  const fields=new Map<string,string[]>();
  for(const g of spec.groups){
    if(g.repeat || (g.parent && repeated.has(g.parent))) repeated.add(g.id);
    for(const f of g.fields){
      if(f.inclusion==="never" || f.type==="dialog" || (repeated.has(g.id)&&!parties.has(f.id))) continue;
      if(parties.has(f.id)&&g.fields.some(x=>x.id===g.repeat&&x.inclusion==="never")) continue;
      fields.set(f.id,f.type==="trueFalse"?["Yes","No"]:f.options);
    }
  }
  if(spec.equipment.length) for(const field of duties)
    fields.set(field,field===duties[3]?[]:choices);
  return fields;
}

function flatten(s:Section):Question[]{
  return s.instances.flatMap(r=>[...r.questions,...r.subgroups.flatMap(flatten)]);
}
export function active(spec:Interview,answers:Answers) {
  return interviewView(spec,answers).sections.flatMap(flatten);
}
function findRow(row:Answers,id?:string):Answers|undefined {
  if(!id||row._recordId===id)return row;
  for(const v of Object.values(row))if(Array.isArray(v))for(const child of v){
    const match=findRow(child,id);
    if(match)return match;
  }
}
export function current(answers:Answers,ledger:Ledger,p:Proposal):Value|undefined {
  if(p.recordId||p.collection)
    return findRow(answers,p.recordId??p.record)?.[p.field] as Value|undefined;
  const key=parties.get(p.field);
  if(key) {
    const rows=answers[key] as Answers[]|undefined;
    return rows?.find(r=>r._recordId===p.record)?.[p.field] as Value|undefined;
  }
  return duties.includes(p.field)?ledger.decisions[p.field]:answers[p.field] as Value|undefined;
}

// The model ranks these targets. Eligibility is recomputed against the pinned
// rules, including after edits in the guided form. Paths never leave this pass.
type Target = {key:string;field:string;label:string;help:string;scope?:string;recordId?:string;
  collection?:string;parentId?:string;options:string[];uses:string[];clauseIds:string[];path:(string|number)[]};
function rowAt(answers:Answers,path:(string|number)[]){
  let row=answers;
  for(let i=0;i<path.length;i+=2)row=(row[path[i]] as Answers[])[Number(path[i+1])];
  return row;
}
function identity(field:string,recordId?:string){
  return recordId?field+" @ "+recordId:field;
}
function pendingKey(p:Proposal){return p.key??p.field;}

function targets(spec:Interview,answers:Answers){
  const result:Target[]=[];
  const view=interviewView(spec,answers);
  function add(q:Question,scope?:string,recordId?:string,collection?:string,parentId?:string){
    const key=identity(q.id,recordId??parentId);
    result.push({key,field:q.id,label:q.label,help:q.help,scope,recordId,collection,parentId,
      options:q.type==="trueFalse"?["Yes","No"]:q.options,clauseIds:q.uses.map(u=>u.id),uses:q.uses.map(u=>u.title),path:q.path});
  }
  function visit(s:Section,parent?:string){
    if(s.repeat&&!s.instances.length){
      // A virtual row exposes only the initial identifying question of an empty
      // collection. It is never saved until a cited answer is approved.
      const scratch=structuredClone(view.answers);
      const owner=rowAt(scratch,s.path);
      const parentId=owner._recordId as string|undefined;
      if(s.path.length&&!parentId)return;
      const path=[...s.path,s.repeat,0];
      owner[s.repeat]=[{}];
      const first=active(spec,scratch).find(q=>q.type==="text"&&JSON.stringify(q.path)===JSON.stringify(path));
      if(first)add(first,parent,undefined,s.repeat,parentId);
    }
    for(const [i,r] of s.instances.entries()){
      const row=rowAt(view.answers,r.path);
      const name=r.questions.find(q=>q.type==="text"&&q.value)?.value;
      const scope=s.repeat?[parent,s.label+" "+(i+1)+(name?" ("+String(name).slice(0,80)+")":"")].filter(Boolean).join(" / "):parent;
      const recordId=row._recordId as string|undefined;
      if(r.path.length&&!recordId)continue;
      for(const q of r.questions)if(q.value===undefined)add(q,scope,recordId);
      for(const child of r.subgroups)visit(child,scope);
    }
  }
  for(const section of view.sections)visit(section);
  return result;
}

export function available(spec:Interview,answers:Answers,ledger:Ledger){
  const blocked=new Set(ledger.turns.flatMap(t=>t.proposals.filter(p=>p.status==="pending"||p.status==="deferred").map(pendingKey)));
  const pool=targets(spec,answers);
  if(spec.equipment.length) for(const field of duties){
    if(ledger.decisions[field] || (field===duties[3]&&ledger.decisions[duties[2]]!=="Landlord")) continue;
    pool.push({key:field,field,label:field,help:"",options:field===duties[3]?[]:choices,path:[],
      clauseIds:[],uses:candidates(spec,answers,field).map(c=>c.title)});
  }
  return pool.filter(item=>!blocked.has(item.key));
}

export function topic(spec:Interview,answers:Answers,ledger:Ledger):Topic|undefined {
  const latest=ledger.turns.at(-1);
  if(!latest)return;
  const pool=available(spec,answers,ledger);
  // Older saved turns offered one target. Never substitute a scripted question.
  const plan=latest.plan??(latest.target&&latest.question?[{key:latest.target,question:latest.question}]:[]);
  for(const item of plan){
    const t=pool.find(x=>x.key===item.key);
    if(t&&!latest.proposals.some(p=>pendingKey(p)===item.key))
      return {field:t.field,key:t.key,scope:t.scope,question:item.question,purpose:"purpose" in item?item.purpose:undefined};
  }
}

export function candidates(spec:Interview,answers:Answers,field:string,key?:string):Candidate[]{
  if(duties.includes(field)){
    const multi=answers["Is a Multi-Tenant Property"];
    return spec.equipment.filter(c=>{
      if(c.key==="feature-allocation") return true;
      if(c.key.endsWith("capital-recovery")) return field===duties[2]||field===duties[3];
      return field!==duties[3] && !(c.key.endsWith("-multi")&&multi===false) && !(c.key.endsWith("-single")&&multi===true);
    }).map(c=>({...c,basis:c.key.endsWith("recovery")?"Candidate cost recovery method":"Candidate equipment allocation",
      text:c.text.replace(/\{feature\}/g,"HVAC systems").replace(/\{(\w+)\}/g,"[$1]"),issues:[]}));
  }
  const match=active(spec,answers).filter(q=>q.id===field&&(!key||identity(field,rowAt(answers,q.path)._recordId as string|undefined)===key));
  const ids=new Set(match.flatMap(q=>q.uses.map(u=>u.id)));
  if(!match.length){
    const empty=targets(spec,answers).find(t=>t.collection&&t.field===field&&(!key||t.key===key));
    if(empty)for(const id of empty.clauseIds)ids.add(id);
  }
  return spec.clauses.filter(c=>ids.has(c.id)).flatMap(c=>{
    const variants:{label:string;answers:Answers}[]=[{label:"Current preview",answers}];
    const q=match[0];
    if(q)for(const opt of q.type==="trueFalse"?["Yes","No"]:q.options){
      const copy=structuredClone(answers);
      rowAt(copy,q.path)[field]=convert(spec,field,opt);
      variants.push({label:"Candidate \u00b7 "+opt,answers:copy});
    }
    const seen=new Set<string>();
    return variants.flatMap(v=>{
      const r=renderInterviewClause(c,v.answers);
      if(!r.text.trim()||seen.has(r.text)) return [];
      seen.add(r.text);
      return [{id:c.id,title:c.title,basis:v.label,...r}];
    });
  });
}
function convert(spec:Interview,field:string,value:string):Value {
  if(spec.groups.some(g=>g.fields.some(f=>f.id===field&&f.type==="trueFalse")))return value==="Yes";
  return value;
}
export function display(v:Value){return typeof v==="boolean"?(v?"Yes":"No"):v;}
function clean(s:unknown,max:number){
  return typeof s==="string"&&s.length<=max&&!s.includes("\0")?s.trim():"";
}
export function checkInput(input:Input){
  if(input?.consent!==true||typeof input.message!=="string"||input.message.length>6000||input.message.includes("\0")) return false;
  if(input.next!==undefined)return input.next===true&&!input.message&&!input.source;
  const f=input.source;
  if(!f)return !!input.message.trim();
  return !!clean(f.name,180)&&Array.isArray(f.pages)&&f.pages.length>0&&f.pages.length<=40&&
    f.pages.every(p=>typeof p==="string"&&!p.includes("\0"))&&!!f.pages.join("").trim()&&f.pages.join("").length<=60000;
}

export function proposals(spec:Interview,answers:Answers,input:Input,raw:unknown,ledger:Ledger={turns:[],events:[],decisions:{}}):Turn {
  if(!raw||typeof raw!=="object"||!("facts" in raw)||!Array.isArray(raw.facts)||raw.facts.length>60) throw Error("Invalid extraction");
  const data=raw as Record<string,unknown>;
  const turn:Turn={id:crypto.randomUUID(),message:input.next?"Ask another question":input.message.trim(),date:new Date().toISOString(),
    ...(input.source?{source:input.source}:{}),response:clean(data.response,900),proposals:[],skipped:0};
  const fields=fieldsFor(spec);
  const pool=available(spec,answers,ledger);
  const lookup=new Map(pool.map(t=>[t.key,t]));
  const skip=input.next?topic(spec,answers,ledger)?.key:undefined;
  turn.plan=[];
  if(Array.isArray(data.plan))for(const item of data.plan.slice(0,4)){
    const key=clean(item?.target,300),question=clean(item?.question,450);
    if(question&&key!==skip&&lookup.has(key)&&!turn.plan.some(t=>t.key===key))turn.plan.push({key,question,purpose:clean(item?.purpose,280)||undefined});
  }
  if(input.next)return turn;
  const norm=(s:string)=>s.replace(/\s+/g," ").trim();
  for(const item of raw.facts){
    const fieldKey=clean(item?.field,300),target=lookup.get(fieldKey);
    const field=target?.field??fieldKey,value=clean(item?.value,1400),quote=clean(item?.quote,650);
    const options=target?.options??fields.get(field),page=item?.page;
    const text=page===0?input.message:input.source?.pages[page-1];
    if(!options||!value||!quote||!Number.isInteger(page)||!text||!norm(text).includes(norm(quote))||
      (options.length&&!options.includes(value))){
      turn.skipped++; continue;
    }
    const p:Proposal={id:crypto.randomUUID(),field,value:convert(spec,field,value),quote,page,status:"pending"};
    if(turn.proposals.some(x=>pendingKey(x)===fieldKey&&x.value===p.value&&x.page===page))continue;
    if(target?.recordId||target?.collection){
      p.key=target.key;p.scope=target.scope;p.recordId=target.recordId;
      if(target.collection){
        p.record=crypto.randomUUID();p.collection=target.collection;p.parentId=target.parentId;
      }
      turn.proposals.push(p);
      continue;
    }
    const key=parties.get(field);
    if(key){
      if((answers[key] as Answers[]|undefined)?.some(r=>r[field]===value))continue;
      p.record=crypto.randomUUID();
    }
    turn.proposals.push(p);
  }
  return turn;
}

export function decide(spec:Interview,answers:Answers,ledger:Ledger,review:Review,actor:string){
  const p=ledger.turns.flatMap(t=>t.proposals).find(x=>x.id===review.id);
  if(!p||!["pending","deferred"].includes(p.status)||!["accepted","rejected","deferred"].includes(review.action))
    throw Error("Invalid review");
  const prior=current(answers,ledger,p);
  const next=structuredClone(answers);
  const value=review.value??p.value;
  const key=parties.get(p.field);
  if(review.action==="accepted"){
    const target=p.key?targets(spec,answers).find(t=>t.key===p.key):undefined;
    if(p.key&&!target&&!p.collection)throw Error("Record changed");
    const options=target?.options??fieldsFor(spec).get(p.field);
    if(!options||typeof value!==typeof p.value||(typeof value==="string"&&!clean(value,1400))||
       (options.length&&!options.includes(display(value))))throw Error("Invalid value");
    if(duties.includes(p.field))ledger.decisions[p.field]=String(value);
    else if(p.recordId && target){
      rowAt(next,target.path)[p.field]=value;
    }else if(p.collection){
      const parent=findRow(next,p.parentId);
      if(!parent)throw Error("Missing parent");
      const rows=(parent[p.collection]??[]) as Answers[];
      if(rows.some(r=>r[p.field]===value))throw Error("Duplicate record");
      parent[p.collection]=[...rows,{_recordId:p.record!,[p.field]:value}];
    }else if(key){
      const rows=(next[key]??[]) as Answers[];
      if(rows.some(r=>r[p.field]===value)) throw Error("Duplicate party");
      next[key]=[...rows,{_recordId:p.record!,[p.field]:value}];
    } else next[p.field]=value;
    p.final=value;
  }
  const result=interviewView(spec,next).answers;
  if(review.action==="accepted"&&!duties.includes(p.field)&&current(result,ledger,p)!==value) throw Error("Inactive field");
  p.status=review.action;
  ledger.events.push({date:new Date().toISOString(),actor,proposal:p.id,action:p.status,prior,value:p.final,
    versions:[...new Set(candidates(spec,result,p.field,p.record?identity(p.field,p.record):p.key).map(c=>c.id))]});
  return result;
}

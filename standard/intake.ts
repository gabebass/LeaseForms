import {interviewView,renderInterviewClause,type Interview,type Answers,type Question,type Section} from "./interview.mjs";

export const duties = ["HVAC maintenance","HVAC repair","HVAC replacement","HVAC reimbursement"];
const parties = new Map([["Lessor Name","Lessors"],["Lessee Name","Lessees"]]);
const choices = ["Landlord","Tenant"];
type Value = string|boolean;
export type Source = {name:string; pages:string[]};
export type Proposal = {id:string;field:string;value:Value;quote:string;page:number;record?:string;
  status:"pending"|"accepted"|"rejected"|"deferred";final?:Value};
export type Turn = {id:string;date:string;message:string;source?:Source;proposals:Proposal[];
  replyTo?:Topic;response:string;target?:string;question?:string;skipped:number};
export type Ledger = {turns:Turn[];decisions:Record<string,string>;
  events:{date:string;actor:string;proposal:string;action:string;value?:Value;prior?:Value;versions:string[]}[]};
export type Review = {id:string;action:"accepted"|"rejected"|"deferred";value?:Value};
export type Input = {message:string;source?:Source;consent:boolean};
export type Topic = {field:string;question:string};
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
export function current(answers:Answers,ledger:Ledger,p:Proposal):Value|undefined {
  const key=parties.get(p.field);
  if(key) {
    const rows=answers[key] as Answers[]|undefined;
    return rows?.find(r=>r._recordId===p.record)?.[p.field] as Value|undefined;
  }
  return duties.includes(p.field)?ledger.decisions[p.field]:answers[p.field] as Value|undefined;
}

export function topic(spec:Interview,answers:Answers,ledger:Ledger):Topic|undefined {
  const latest=ledger.turns.at(-1);
  if(!latest) return;
  const waiting=new Set(ledger.turns.flatMap(t=>t.proposals.filter(p=>p.status==="pending"||p.status==="deferred").map(p=>p.field)));
  const d=ledger.decisions;
  if(d[duties[0]] && !d[duties[2]] && !waiting.has(duties[2]))
    return {field:duties[2],question:"Who should replace the HVAC equipment at the end of its useful life? Replacement can be assigned separately from routine maintenance."};
  if(d[duties[2]]==="Landlord" && !d[duties[3]] && !waiting.has(duties[3]))
    return {field:duties[3],question:"Should the tenant reimburse the landlord for HVAC replacement? If so, how should payments be spread over the term?"};
  const open=active(spec,answers).filter(q=>!q.path.length && q.value===undefined && !waiting.has(q.id));
  if(latest.target && latest.question && !latest.proposals.some(p=>p.field===latest.target) && (open.some(q=>q.id===latest.target) ||
    (duties.includes(latest.target)&&!d[latest.target]&&!waiting.has(latest.target)&&latest.target!==duties[3])))
    return {field:latest.target,question:latest.question};
  if(latest.proposals.some(p=>p.status==="pending")) return;
  const next=["Property Address","Permitted Use of Leased Premises","Term Length","Rent Type","Base Rent Amount","Possession Date"].find(id=>open.some(q=>q.id===id));
  if(next) return {field:next,question:"What should we record for "+open.find(q=>q.id===next)!.label+"?"};
}

export function candidates(spec:Interview,answers:Answers,field:string):Candidate[]{
  if(duties.includes(field)){
    const multi=answers["Is a Multi-Tenant Property"];
    return spec.equipment.filter(c=>{
      if(c.key==="feature-allocation") return true;
      if(c.key.endsWith("capital-recovery")) return field===duties[2]||field===duties[3];
      return field!==duties[3] && !(c.key.endsWith("-multi")&&multi===false) && !(c.key.endsWith("-single")&&multi===true);
    }).map(c=>({...c,basis:c.key.endsWith("recovery")?"Candidate cost recovery method":"Candidate equipment allocation",
      text:c.text.replace(/\{feature\}/g,"HVAC systems").replace(/\{(\w+)\}/g,"[$1]"),issues:[]}));
  }
  const ids=new Set(active(spec,answers).filter(q=>q.id===field).flatMap(q=>q.uses.map(u=>u.id)));
  return spec.clauses.filter(c=>ids.has(c.id)).flatMap(c=>{
    const variants:{label:string;answers:Answers}[]=[{label:"Current preview",answers}];
    const options=fieldsFor(spec).get(field)??[];
    if(!parties.has(field)) for(const opt of options)
      variants.push({label:"Candidate · "+opt,answers:{...answers,[field]:convert(spec,field,opt)}});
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
  const f=input.source;
  if(!f)return !!input.message.trim();
  return !!clean(f.name,180)&&Array.isArray(f.pages)&&f.pages.length>0&&f.pages.length<=40&&
    f.pages.every(p=>typeof p==="string"&&!p.includes("\0"))&&!!f.pages.join("").trim()&&f.pages.join("").length<=60000;
}

export function proposals(spec:Interview,answers:Answers,input:Input,raw:unknown):Turn {
  if(!raw||typeof raw!=="object"||!("facts" in raw)||!Array.isArray(raw.facts)||raw.facts.length>60) throw Error("Invalid extraction");
  const data=raw as Record<string,unknown>;
  const turn:Turn={id:crypto.randomUUID(),message:input.message.trim(),date:new Date().toISOString(),
    ...(input.source?{source:input.source}:{}),response:clean(data.response,900),proposals:[],skipped:0};
  const fields=fieldsFor(spec);
  const target=clean(data.target,160);
  if(fields.has(target)){turn.target=target;turn.question=clean(data.question,350);}
  const norm=(s:string)=>s.replace(/\s+/g," ").trim();
  for(const item of raw.facts){
    const field=clean(item?.field,160),value=clean(item?.value,1400),quote=clean(item?.quote,650);
    const options=fields.get(field),page=item?.page;
    const text=page===0?input.message:input.source?.pages[page-1];
    if(!options||!value||!quote||!Number.isInteger(page)||!text||!norm(text).includes(norm(quote))||
      (options.length&&!options.includes(value))){
      turn.skipped++; continue;
    }
    const p:Proposal={id:crypto.randomUUID(),field,value:convert(spec,field,value),quote,page,status:"pending"};
    if(turn.proposals.some(x=>x.field===field&&x.value===p.value&&x.page===page))continue;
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
    const options=fieldsFor(spec).get(p.field);
    if(!options||typeof value!==typeof p.value||(typeof value==="string"&&!clean(value,1400))||
       (options.length&&!options.includes(display(value))))throw Error("Invalid value");
    if(duties.includes(p.field))ledger.decisions[p.field]=String(value);
    else if(key){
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
    versions:[...new Set(candidates(spec,result,p.field).map(c=>c.id))]});
  return result;
}

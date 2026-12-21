"use client";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {fromHint,names,termNames,categories,fields,allocations,resolveExpense,preset,expenseEvidence,type Kind,type Expense,type Category,type Allocation} from "@/standard/expenses.mjs";
import {renderInterviewClause,type Interview,type Answers} from "@/standard/interview.mjs";
import type {Ledger} from "@/standard/intake";
import {saveExpenses} from "./profile-actions";

const show=(v:unknown)=>v===undefined?"Unanswered":v===true?"Yes":v===false?"No":String(v);
const keys=Object.keys(categories) as Category[];
function allocation(plan:Expense,field:string,value:unknown){
  const key=keys.find(k=>fields[k]===field);
  if(key&&plan[key]==="stop")return "Above combined stop of "+plan.amount+" "+plan.unit+
    (plan.unit==="USD / year"?"":" on "+plan.area+" rentable sq ft");
  if(key==="cam"&&plan.cam==="base")return "Increases over CAM base year "+plan.camYear;
  return show(value);
}

export function ExpenseEditor({plan,change}:{plan?:Expense;change:(plan?:Expense)=>void}){
  const stop=plan&&(keys.some(k=>plan[k]==="stop")||plan.kind==="stop"&&!!plan.amount);
  return <div className="expense-editor">
    <label>Expense shortcut<select aria-label="Expense shortcut" value={plan?.kind??""} onChange={e=>change(e.target.value?{...preset(e.target.value as Kind),...(["stop","base"].includes(e.target.value)?{share:"yes" as const}:{})}:undefined)}>
      <option value="">No shortcut</option>{Object.entries(names).map(([k,v])=><option key={k} value={k}>{v}</option>)}
    </select></label>
    {plan&&<>
      <p>Adjust the proposed cost allocations. Tenant amounts refer to additional rent under the standard clauses. CAM means common area maintenance. Check the property has common areas before assigning CAM. These selections leave repairs, replacement, capital costs and tenant liability coverage separate.</p>
      <div className="deal-grid">{keys.map(k=><div key={k}>
        <label>{categories[k]}<select aria-label={categories[k]} value={plan[k]} onChange={e=>{
          const v=e.target.value as Allocation;
          const next={...plan,[k]:v};
          if(v!=="base")next[`${k}Year`]="";
          if(!keys.some(x=>next[x]==="stop")&&plan[k]==="stop")next.amount="";
          change(next);
        }}>{Object.entries(allocations).filter(([v])=>k==="cam"||v!=="none").map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
        {plan[k]==="base"&&<label>{categories[k]} base year<input maxLength={4} placeholder="YYYY" value={plan[`${k}Year`]} onChange={e=>change({...plan,[k+"Year"]:e.target.value})}/></label>}
      </div>)}</div>
      {stop&&<div className="deal-grid">
        <label>Combined annual expense stop<input required inputMode="decimal" placeholder="Amount" value={plan.amount} onChange={e=>change({...plan,amount:e.target.value})}/></label>
        {plan.unit==="USD / sq ft / year"&&<label>Confirmed rentable square feet of the leased premises<input inputMode="decimal" value={plan.area??""} onChange={e=>change({...plan,area:e.target.value})}/></label>}
        <label>Stop units<select aria-label="Stop units" value={plan.unit} onChange={e=>change({...plan,unit:e.target.value})}><option>USD / sq ft / year</option><option>USD / year</option></select></label>
      </div>}
      <label>Tenant proportionate share<select aria-label="Tenant proportionate share" value={plan.share} onChange={e=>change({...plan,share:e.target.value as Expense["share"]})}>
        <option value="keep">Leave unchanged</option><option value="yes">Include proportionate share</option><option value="no">No share provision</option>
      </select></label>
      {stop||plan.cam==="base"?<p className="attention">Confirm the share and allocation for each expense. One combined annual stop applies after allocation. CAM increases use actual full-year costs without an occupancy gross-up.</p>:null}
    </>}
  </div>;
}

export function ExpensePreview({spec,answers,intake,plan}:{spec:Interview;answers:Answers;intake:Ledger;plan:Expense}){
  try{
    const prior=intake.expenseHistory?.at(-1);
    const result=resolveExpense(spec,answers,plan,prior);
    const clauses=result.preview.clauses.filter(c=>c.id.startsWith("leaseforms.expenses.")||Object.keys(result.values).some(key=>Object.hasOwn(c.fields,key)));
    return <div className="expense-preview">
      <strong>Review before applying</strong>
      {intake.turns.findLast(t=>t.source)?.expenses?.filter(h=>h.kind!==plan.kind).map(h=>
        <p className="attention" key={h.kind}>The LOI also indicates {names[h.kind]}. Check this selection against “{h.quote}”.</p>)}
      {intake.expenseHistory?.at(-1)?.manual.length?<p className="attention">This replaces the previous expense review. Check outstanding custom terms in the history.</p>:null}
      {Object.entries(result.values).map(([k,v])=><div key={k}>
        <p>{k} · {prior&&!prior.manual.length?allocation(prior.plan,k,answers[k]):show(answers[k])} → <strong>{result.manual.length?show(v):allocation(plan,k,v)}</strong></p>
        {intake.turns.flatMap(t=>t.proposals).filter(x=>x.field===k&&x.status==="pending").map(x=><small key={x.id}>Pending interview value · {show(x.value)}. Review separately.</small>)}
      </div>)}
      {result.manual.map(m=><p className="attention" key={m}>Drafting required · {m}</p>)}
      {result.warnings.map(m=><p key={m}>{m}</p>)}
      {result.preview!==spec&&<p>These formulas replace the full tenant charges and monthly estimates for the selected categories. Confirm each applicable share before assembly.</p>}
      {clauses.length>0&&<details><summary>Preview standard clauses</summary>
        {clauses.map(c=>{
          const output=renderInterviewClause(c,result.answers);
          if(!output.text.trim())return null;
          return <section key={c.id}><h3>{c.title}</h3><p className="legal">{output.text.trim()||"No wording shown for these answers."}</p>
            {output.issues.map((issue,i)=><small key={i}>{String(issue)}</small>)}</section>;
        })}</details>}
    </div>;
  }catch(e){return <p role="alert">{e instanceof Error?e.message:"Check this selection."}</p>;}
}

type Props={spec:Interview;answers:Answers;intake:Ledger;id:string;revision:string;locked:boolean;working:(busy:boolean)=>void;
  applied:(r:{answers:Answers;intake:Ledger;revision:string})=>void};
export default function Expenses({spec,answers,intake,id,revision,locked,working,applied}:Props){
  const latest=intake.turns.findLast(t=>t.source);
  const records=intake.expenseHistory??[],last=records.at(-1);
  const [plan,edit]=useState<Expense>();
  const [source,link]=useState<string>();
  const [message,tell]=useState("");
  const [host,setHost]=useState<HTMLElement|null>(null);
  const panel=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{setHost(document.getElementById("expense-hints"));},[latest?.id]);
  const hints=latest?.source?expenseEvidence(latest.expenses,latest.source.pages):[];
  const hint=source?hints.find(h=>h.kind===plan?.kind):undefined;
  const citations=new Map<string,string[]>();
  for(const term of hint?.terms??[]){
    const key="page "+term.page+" / "+term.quote;
    citations.set(key,[...(citations.get(key)??[]),termNames[term.field]]);
  }
  let ready=false;
  if(plan)try{resolveExpense(spec,answers,plan,intake.expenseHistory?.at(-1));ready=true;}catch{/* Preview explains blocked changes. */}
  function choose(p?:Expense){
    edit(p);tell("");
    if(p?.kind!==plan?.kind)link(undefined);
  }
  async function save(){
    if(!plan||!ready||locked)return;
    working(true);tell("");
    try{
      const result=await saveExpenses(id,revision,plan,source);
      if("error" in result){tell(result.error??"Unable to save.");return;}
      applied(result);edit(undefined);link(undefined);tell("Expense review saved.");
    }catch{tell("Check the saved document before retrying.");}
    finally{working(false);}
  }
  return <>
    {host&&latest&&hints.length>0&&!records.some(r=>r.turn===latest.id)&&createPortal(
      <div className="party-hint"><strong>Expense terms in your LOI</strong>
        {hints.map(h=><div key={h.kind}><p>“{h.quote}”</p><small>{latest.source?.name} · page {h.page}</small>
          <button className="outline" disabled={locked} onClick={()=>{
            choose(fromHint(h));link(latest.id);
            if(panel.current){panel.current.open=true;panel.current.scrollIntoView({block:"start"});}
          }}>Review {names[h.kind]}</button></div>)}
      </div>,host)}
    <details className="paper party-library expense-library" ref={panel}>
      <summary>Expense shortcuts{last?" · "+names[last.plan.kind]:""}{last?.manual.length?" · Drafting required":""}</summary>
      {last&&<><p>Last applied · {last.origin}</p>
        {last.manual.map(m=><p key={m} className="attention">Drafting required · {m}</p>)}
        {Object.entries(last.values).some(([k,v])=>answers[k]!==v)&&<p>Some answers have since changed. Review the expense configuration before assembly.</p>}
        <button className="outline" onClick={()=>choose(last.plan)}>Review last configuration</button></>}
      {source&&<p>LOI · {latest?.source?.name} · “{hints.find(h=>h.kind===plan?.kind)?.quote}”</p>}
      {hint?.terms&&["base","stop","modified"].includes(hint.kind)&&<div className="expense-preview">
        <strong>Review LOI terms before applying</strong>
        {[...citations].map(([citation,labels])=><p key={citation}><strong>{labels.join(", ")}</strong> {citation}</p>)}
        <p>Check the amount, units and share. Unconfirmed categories stay unchanged. Resolve missing or conflicting terms below.</p>
        {hint.terms.some(t=>t.field==="camYear")&&hint.terms.some(t=>t.field==="camStop")&&<p role="alert">CAM appears under both formulas. Choose one allocation.</p>}
      </div>}
      {last&&last.plan.kind!==plan?.kind&&<p>{keys.map(k=>categories[k]+" · "+allocations[last.plan[k]]).join(" / ")}</p>}
      <ExpenseEditor plan={plan} change={choose}/>
      {plan&&<><ExpensePreview spec={spec} plan={plan} answers={answers} intake={intake}/>
        <button className="primary" disabled={locked||!ready} onClick={save}>Confirm expense configuration</button></>}
      <p role="status">{message}</p>
      {!!records.length&&<details><summary>Expense history ({records.length})</summary>
        {records.slice().reverse().map((r,i)=><div className="pb-book" key={i}><strong>{names[r.plan.kind]}</strong> · {r.date.slice(0,16).replace("T"," ")} UTC
          <p>{r.origin}</p>{Object.entries(r.values).map(([k,v])=><p key={k}>{k} · {r.manual.length?show(v):allocation(r.plan,k,v)}</p>)}{r.manual.map(m=><p key={m}>Drafting required · {m}</p>)}</div>)}
      </details>}
    </details>
  </>;
}

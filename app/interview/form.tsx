"use client";
import {expenseSpec} from "@/standard/expenses.mjs";
import Link from "next/link";
import {protectDraft} from "@/app/draft-guard";

import type {UsageRow,IntakeAvailability} from "@/standard/ai-models";
import Quota from "../quota";
import Expenses from "./expenses";
import Profiles from "./profiles";
import Usage from "./usage";
import {answerSources} from "@/cloud/feedback/library-model.mjs";
import Conversation from "./conversation";
import type {Ledger,Original} from "@/standard/intake";
import {saveLease} from "./actions";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {interviewView, renderInterviewClause, type Answers, type Interview, type Section,
  type Question, type Path} from "@/standard/interview.mjs";

function allQuestions(group:Section):Question[] {
  return group.instances.flatMap(r=>[...r.questions,...r.subgroups.flatMap(allQuestions)]);
}
function counts(group:Section){
  const questions=allQuestions(group);
  return {answered:questions.filter(q=>q.value!==undefined).length,total:questions.length};
}
function record(answers:Answers,path:Path){
  let current=answers;
  for(let i=0;i<path.length;i+=2) current=(current[path[i]] as Answers[])[Number(path[i+1])];
  return current;
}
function inputValue(q:Question){
  return q.type==="trueFalse" ? q.value===undefined?"":q.value?"Yes":"No" : String(q.value??"");
}

export default function InterviewForm({initialUsage,spec:baseSpec,id,title,revision,initial,initialIntake,enabled,originals}:{initialUsage:UsageRow[];originals:Original[];initialIntake:Ledger;enabled:IntakeAvailability;spec:Interview;id:string;title:string;revision:string;initial:Answers}) {
  const [usage,setUsage]=useState(initialUsage);
  const [chat,setChat]=useState(true);
  const [intake,setIntake]=useState(initialIntake);
  const spec=useMemo(()=>expenseSpec(baseSpec,intake.expenseHistory?.at(-1)),[baseSpec,intake]);
  const [working,setWorking]=useState(false);
  const [answers,setAnswers]=useState<Answers>(initial);
  const [selected,select]=useState("transaction");
  const [clauseId,preview]=useState("");
  const [dirty,setDirty]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const token=useRef(revision);
  const changes=useRef(0);
  const busy=useRef(false);
  const form=useRef<HTMLElement>(null);
  const view=useMemo(()=>interviewView(spec,answers),[answers,spec]);
  const sections=view.sections;
  const group=sections.find(g=>g.id===selected)??sections[0];
  const number=sections.indexOf(group);
  const uses=new Set(group ? [...group.uses,...allQuestions(group).flatMap(q=>q.uses.map(u=>u.id))] : []);
  const clauses=spec.clauses.filter(c=>uses.has(c.id));
  const current=clauses.find(c=>c.id===clauseId)??clauses[0];
  const rendered=current&&renderInterviewClause(current,view.answers);

  const metrics=sections.map(counts);
  const done=metrics.reduce((a,x)=>a+x.answered,0);
  const total=metrics.reduce((a,x)=>a+x.total,0);

  useEffect(()=>{
    if(!dirty) return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    return protectDraft(warn);
  },[dirty]);

  function navigate(id:string){
    select(id);preview("");
    form.current?.scrollIntoView({block:"start"});
  }
  function update(path:Path, name:string, value:string|boolean|Answers[]){
    const next=structuredClone(answers);
    const row=record(next,path);
    if(value==="" || (Array.isArray(value)&&!value.length)) delete row[name];
    else row[name]=value;
    changes.current++;setAnswers(next);setDirty(true);setError("");
  }
  const save=useCallback(async ()=>{
    if (!dirty || busy.current) return;
    busy.current=true;
    setSaving(true);
    const change=changes.current;
    try {
      const result=await saveLease(id,token.current,view.answers);
      if ("error" in result) {setError(result.error??"Unable to save.");return;}
      token.current=result.revision;
      if(result.intake)setIntake(result.intake);
      setError("");
      if (changes.current===change) setDirty(false);
    } catch {
      setError("Cloud save failed. Keep this tab open and retry.");
    } finally {
      busy.current=false;
      setSaving(false);
    }
  },[id,dirty,view.answers]);

  useEffect(()=>{
    if (!dirty || saving || error) return;
    const timer=setTimeout(save,900);
    return ()=>clearTimeout(timer);
  },[save,dirty,saving,error]);

  function question(q:Question){
    const choices=q.type==="trueFalse"?["Yes","No"]:q.options;
    return <div className="deal-question" key={q.id}>
      <label>{q.label}
        {q.answerSource&&<small>Preferred source · {answerSources[q.answerSource]}</small>}
        {q.help&&<small>{q.help}</small>}
        {choices.length?<select aria-label={q.label} value={inputValue(q)} onChange={e=>{
          const v=e.target.value;update(q.path,q.id,q.type==="trueFalse"&&v?v==="Yes":v);
        }}><option value="">Unanswered</option>{choices.map(v=><option key={v}>{v}</option>)}</select>:
          <input autoComplete="off" aria-label={q.label} value={inputValue(q)} maxLength={10000}
            placeholder={q.type==="date"?"Enter date as it should appear":"Unanswered"}
            onChange={e=>update(q.path,q.id,e.target.value)}/>}
      </label>
      {q.uses.length ? <details><summary>Used in {q.uses.length} {q.uses.length===1?"clause":"clauses"}</summary>
        {q.uses.map(u=><div key={u.id}>
          <button type="button" className="inline" onClick={()=>{preview(u.id);
            document.getElementById("wording")?.scrollIntoView({block:"nearest"});}}>{u.title}</button>
          {q.different&&<small>{u.label} {u.help}</small>}</div>)}
      </details> : <small>Interview only</small>}
    </div>;
  }
  function section(s:Section,root=false){
    const rows=s.repeat?(record(answers,s.path)[s.repeat] as Answers[]??[]):[];
    const title=s.label;
    return <div key={s.id} className={root?"":"deal-sub"}>
      {!root&&<h3>{title}</h3>}
      {s.answerSource&&<small>Preferred source · {answerSources[s.answerSource]}</small>}
      {s.instances.map((r,i)=><div key={r.recordId??i} className={s.repeat?"deal-record":""}>
        {s.repeat&&<div className="deal-row"><strong>{title} · {i+1}</strong>
          <button className="inline" onClick={()=>{
            if(confirm("Remove this record and its nested answers?"))update(s.path,s.repeat!,rows.filter((_,j)=>j!==i));
          }}>Remove</button></div>}
        <div className="deal-grid">{r.questions.map(question)}</div>
        {r.subgroups.map(child=>section(child))}
      </div>)}
      {s.repeat&&<button className="outline" disabled={rows.length>=100}
        onClick={()=>update(s.path,s.repeat!,[...rows,{_recordId:crypto.randomUUID()}])}>
        + Add {s.repeat==="Lessors"?"landlord":s.repeat==="Lessees"?"tenant":s.repeat==="Guarantors"?"guarantor":
          s.repeat.startsWith("Signers for ")?"signatory":"record"}</button>}
    </div>;
  }
  return <>
    <main className="shell deal">
      <div className="deal-head"><div className="deal-row"><h1>{title}</h1>
        <button className="primary" disabled={!dirty||saving} onClick={save}>{saving?"Saving...":"Save now"}</button>
      </div>
        <p role="status">{saving?"Saving to your account...":dirty?"Unsaved changes":"Saved to your account"}</p>
        {error&&<p role="alert">{error}</p>}
        {spec.warnings.map(w=><p key={w} role="alert">{w}</p>)}
      </div>
      <Link className="inline" href={"/compare?lease="+id} target="_blank" prefetch={false}>Compare a Word draft with saved clause versions ↗</Link>
      <Profiles spec={baseSpec} lease={{id,revision:token.current,answers:view.answers,intake,locked:dirty||saving||working,working:setWorking,
        applied:result=>{changes.current++;token.current=result.revision;setIntake(result.intake);setAnswers(result.answers);setError("");}}}/>
      <Expenses id={id} spec={baseSpec} revision={token.current} answers={view.answers} intake={intake}
        locked={dirty||saving||working} working={setWorking} applied={result=>{
          changes.current++;token.current=result.revision;setIntake(result.intake);setAnswers(result.answers);setError("");
        }}/>
      <Quota refresh={usage}/>
      <Usage rows={usage}/>
      <div className="intake-switch">
        <button className="outline" aria-pressed={chat} disabled={working} onClick={()=>setChat(true)}>Conversation</button>
        <button className="outline" aria-pressed={!chat} disabled={working} onClick={()=>setChat(false)}>Guided form</button>
      </div>
      <div hidden={!chat}>
        <Conversation onUsage={rows=>setUsage(old=>[...rows,...old.filter(r=>!rows.some(n=>n.id===r.id))])}
          originals={originals} spec={spec} id={id} revision={token.current} answers={view.answers} ledger={intake}
          enabled={enabled} locked={dirty||saving} working={working} setWorking={setWorking}
          applied={result=>{token.current=result.revision;setIntake(result.intake);setAnswers(result.answers);setError("");}}/>
      </div>
      {chat?null:!group ? <p className="paper deal-form">No questions are currently visible for this lease.</p> :
      <div className="deal-columns" inert={working}>
        <aside>
          <strong>{done} of {total} visible questions answered</strong>
          <progress max={total||1} value={done}/>
          <nav aria-label="Interview groups">{sections.map((s,i)=>
            <button key={s.id} aria-current={group===s?"step":undefined} onClick={()=>navigate(s.id)}>
              {s.label}<small>{metrics[i].total?metrics[i].answered+"/"+metrics[i].total:"+"}</small></button>)}</nav>
          <select aria-label="Interview group" value={group.id} onChange={e=>navigate(e.target.value)}>
            {sections.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select>
        </aside>
        <section className="paper deal-form" ref={form}>
          <div className="reader-tools">Group {number+1} of {sections.length}</div>
          <h2>{group.label}</h2>
          {section(group,true)}
          <div className="deal-row deal-actions">
            <button className="outline" disabled={!number} onClick={()=>navigate(sections[number-1].id)}>Previous</button>
            {number+1<sections.length?<button className="primary" onClick={()=>navigate(sections[number+1].id)}>Next group →</button>:
              <button className="primary" disabled={!dirty||saving} onClick={save}>Save now</button>}
          </div>
        </section>
        <section id="wording" className="paper deal-preview">
          <div className="reader-tools">Clause preview</div>
          {current?<><select aria-label="Preview clause" value={current.id} onChange={e=>preview(e.target.value)}>
            {clauses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
            <small>{current.id}</small>
            <p className="legal">{rendered.text || "No wording selected with these answers."}</p>
            {rendered.issues.filter(x=>!x.startsWith("Check ")).map(x=><p className="muted" key={x}>{x}</p>)}</>:
            <p>{group.repeat && !group.instances.length ? "Add a record to preview the related clauses." : "No linked clause to preview for these questions."}</p>}
        </section>
      </div>}
      <p className="muted deal-end">Preview for review only. Unanswered questions can omit wording. The interview follows the saved layout and its inclusion settings. Assembly may need additional terms, including the security deposit and maintenance responsibilities.</p>
    </main>
  </>;
}

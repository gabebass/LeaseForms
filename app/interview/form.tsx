"use client";

import {useEffect, useMemo, useRef, useState} from "react";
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

export default function InterviewForm({spec}:{spec:Interview}) {
  const [answers,setAnswers]=useState<Answers>({});
  const [selected,select]=useState("transaction");
  const [clauseId,preview]=useState("");
  const [dirty,setDirty]=useState(false);
  const [note,message]=useState("");
  const [error,setError]=useState("");
  const lease=useRef("");
  const upload=useRef<HTMLInputElement>(null);
  const form=useRef<HTMLElement>(null);
  const view=useMemo(()=>interviewView(spec,answers),[answers,spec]);
  const sections=view.sections;
  const group=sections.find(g=>g.id===selected)??sections[0];
  const number=sections.indexOf(group);
  const uses=new Set([...group.uses,...allQuestions(group).flatMap(q=>q.uses.map(u=>u.id))]);
  const clauses=spec.clauses.filter(c=>uses.has(c.id));
  const current=clauses.find(c=>c.id===clauseId)??clauses[0];
  const rendered=current&&renderInterviewClause(current,view.answers);
  const versions=spec.clauses.map(c=>c.id);
  const metrics=sections.map(counts);
  const done=metrics.reduce((a,x)=>a+x.answered,0);
  const total=metrics.reduce((a,x)=>a+x.total,0);

  useEffect(()=>{
    if(!dirty) return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);

  function navigate(id:string){
    select(id);preview("");message("");setError("");
    form.current?.scrollIntoView({block:"start"});
  }
  function update(path:Path, name:string, value:string|boolean|Answers[]){
    const next=structuredClone(answers);
    const row=record(next,path);
    if(value==="" || (Array.isArray(value)&&!value.length)) delete row[name];
    else row[name]=value;
    setAnswers(next);setDirty(true);message("");setError("");
  }
  function save(){
    lease.current ||= crypto.randomUUID();
    const data={transaction:{id:lease.current,revisionId:crypto.randomUUID(),status:"draft"},
      interview:{layout:spec.layout,versions},answers:view.answers};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;link.download="lease-answers-"+lease.current.slice(0,8)+".json";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    setDirty(false);message("Downloaded the active answers. Keep this private file to resume your interview.");setError("");
  }
  async function open(file:File){
    try {
      if(file.size>3000000) throw Error("Choose a lease answer file smaller than 3 MB.");
      const data=JSON.parse(await file.text());
      if(data?.transaction?.status!=="draft" || typeof data.transaction.id!=="string" ||
        !/^[a-zA-Z0-9-]{1,100}$/.test(data.transaction.id) || !data.interview)
        throw Error("Choose a saved interview draft.");
      if(data.interview.layout!==spec.layout || !Array.isArray(data.interview.versions) ||
        JSON.stringify([...data.interview.versions].sort())!==JSON.stringify([...versions].sort()))
        throw Error("The published layout or clause versions have changed. This file has not been replaced.");
      interviewView(spec,data.answers);
      if(dirty&&!confirm("Replace the unsaved answers in this tab?"))return;
      lease.current=data.transaction.id;setAnswers(data.answers);setDirty(false);
      navigate("transaction");message("Interview reopened.");
    }catch(e){setError(e instanceof SyntaxError?"Choose a valid JSON file.":e instanceof Error?e.message:"Unable to read this file.");}
  }
  function question(q:Question){
    const choices=q.type==="trueFalse"?["Yes","No"]:q.options;
    return <div className="deal-question" key={q.id}>
      <label>{q.label}
        {q.help&&<small>{q.help}</small>}
        {choices.length?<select aria-label={q.label} value={inputValue(q)} onChange={e=>{
          const v=e.target.value;update(q.path,q.id,q.type==="trueFalse"&&v?v==="Yes":v);
        }}><option value="">Unanswered</option>{choices.map(v=><option key={v}>{v}</option>)}</select>:
          <input aria-label={q.label} value={inputValue(q)} maxLength={10000}
            placeholder={q.type==="date"?"Enter date as it should appear":"Unanswered"}
            onChange={e=>update(q.path,q.id,e.target.value)}/>}
      </label>
      <details><summary>Used in {q.uses.length} {q.uses.length===1?"clause":"clauses"}</summary>
        {q.uses.map(u=><div key={u.id}>
          <button type="button" className="inline" onClick={()=>{preview(u.id);
            document.getElementById("wording")?.scrollIntoView({block:"nearest"});}}>{u.title}</button>
          {q.different&&<small>{u.label} {u.help}</small>}</div>)}
      </details>
    </div>;
  }
  function section(s:Section,root=false){
    const rows=s.repeat?(record(answers,s.path)[s.repeat] as Answers[]??[]):[];
    const title=s.label;
    return <div key={s.id} className={root?"":"deal-sub"}>
      {!root&&<h3>{title}</h3>}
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
    <header className="topbar"><div className="topbar-inner">
      <a href="/" className="brand"><span className="brand-icon">L</span><strong>LeaseForms</strong></a>
      <div className="account"><a className="back-link" href="/">Clause index</a>
        <input hidden type="file" accept=".json" ref={upload} onChange={e=>{
          const file=e.target.files?.[0];e.target.value="";if(file)void open(file);
        }}/>
        <button className="outline" onClick={()=>upload.current?.click()}>Open answers</button>
        <button className="primary" onClick={save}>Save answers</button>
      </div>
    </div></header>
    <main className="shell deal">
      <div className="deal-head"><h1>Lease interview</h1>
        <p>Answer once for all applicable clauses. Your answers stay in this tab. Save a private JSON file to resume or use for assembly.</p>
        {note&&<p role="status">{note}</p>}{error&&<p role="alert">{error}</p>}
        {spec.warnings.map(w=><p key={w} role="alert">{w}</p>)}
      </div>
      <div className="deal-columns">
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
              <button className="primary" onClick={save}>Save answers</button>}
          </div>
        </section>
        <section id="wording" className="paper deal-preview">
          <div className="reader-tools">Clause preview</div>
          {current?<><select aria-label="Preview clause" value={current.id} onChange={e=>preview(e.target.value)}>
            {clauses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
            <small>{current.id}</small>
            <p className="legal">{rendered.text || "No wording selected with these answers."}</p>
            {rendered.issues.filter(x=>!x.startsWith("Check ")).map(x=><p className="muted" key={x}>{x}</p>)}</>:
            <p>Add a record to preview the related clauses.</p>}
        </section>
      </div>
      <p className="muted deal-end">Preview for review only. Unanswered questions can omit wording. This interview covers the published fields linked to clauses. Assembly may need additional terms, including the security deposit and maintenance responsibilities.</p>
    </main>
  </>;
}

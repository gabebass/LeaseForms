"use client";
import {useState,useEffect} from "react";
import Synchronization from "./synchronization";
import Register from "./register";
import {manageDevelopment} from "../actions";
import {protectDraft,mayLeave} from "../../draft-guard";
import type {Dashboard,Topic,Review} from "./model";

const libraryNames=["Clauses","Transaction elements","Rules","Templates","Defined terms"];
const links=["/admin","/admin/fields","/admin/rules","/admin/templates","/admin/terms"];
const done=(s:string)=>s==="Complete"||s==="Not applicable";
const finished=(t:Topic)=>!t.decision&&t.progress.every(done);
const pick=(t:Topic)=>({progress:t.progress,evidence:t.evidence,decision:t.decision});

export default function Tracker({initial,standalone=false}:{initial:Dashboard;standalone?:boolean}){
  const [data,setData]=useState(initial);
  const [register,view]=useState<string|null>(null);
  const [query,search]=useState("");
  const [filter,select]=useState("All");
  const [active,open]=useState("");
  const [form,set]=useState<Review|null>(null);
  const [busy,wait]=useState(false);
  const [status,tell]=useState("");
  const topics=data.families.flatMap(f=>f.topics);
  // During rollout the previous backend still serves four review columns.
  const names=libraryNames.slice(0,topics[0]?.records.length);
  const item=topics.find(t=>t.id===active);
  const dirty=item&&JSON.stringify(pick(item))!==JSON.stringify(form);
  useEffect(()=>{if(dirty||busy)return protectDraft(e=>{e.preventDefault();e.returnValue=true;});},[dirty,busy]);
  function show(t?:Topic){
    if(busy||!mayLeave())return;
    open(t?.id??"");set(t?pick(t):null);tell("");
  }
  async function save(){
    if(!item||!form||busy)return;
    wait(true);tell("");
    try{
      const result=await manageDevelopment({action:"development",op:"save",topic:active,revision:item.revision,...form});
      if("error" in result){tell(result.error);return;}
      setData(result.data);
      set(pick(result.data.families.flatMap(f=>f.topics).find(t=>t.id===active)!));
      tell("Progress saved.");
    }catch{tell("Could not confirm the save. Check your connection and reload.");}
    finally{wait(false);}
  }
  const groups=data.families.map(f=>({...f,matches:f.topics.filter(t=>
    [f.name,t.name,t.decision,t.evidence,...t.records.flat().map(r=>r.name)].join(" ").toLowerCase().includes(query.trim().toLowerCase())&&
    (filter==="All"||filter==="Decisions"&&t.decision||filter==="Incomplete"&&!finished(t)||filter==="Complete"&&finished(t))
  )})).filter(f=>f.matches.length);
  const decisions=topics.filter(t=>t.decision).length;
  if(standalone||register!==null)return <main className="shell development"><Register data={data} update={setData} start={register??""} back={()=>{if(standalone)window.location.assign("/admin/development");else view(null);}}/></main>;
  return <main className="shell development">
    <h1>Library Development</h1>
    {data.decisions&&<a href="/admin/decisions">Owner Decision Register</a>}
    <p>{data.families.filter(f=>f.topics.every(finished)).length} of {data.families.length} families complete · {topics.filter(finished).length} of {topics.length} topics complete</p>
    <div className="dev-stats">{names.map((name,i)=>{
      const count=topics.filter(t=>done(t.progress[i])).length;
      return <div key={name}><a href={links[i]}>{name} ↗</a><strong>{count} / {topics.length}</strong>
        <progress aria-label={name} value={count} max={topics.length}/></div>;
    })}</div>
    <p>{topics.reduce((sum,t)=>sum+t.progress.filter(done).length,0)} of {topics.length*names.length} library reviews closed across {topics.length} topics. Totals include documented exclusions. Linked records show coverage only. Select a family to review its topics.</p>
    <Synchronization report={data.sync}/>
    <div className="dev-tools">
      <input type="search" aria-label="Search library development" placeholder="Find a family, topic or record" value={query} onChange={e=>search(e.target.value)}/>
      {["All","Incomplete","Decisions","Complete"].map(s=><button key={s} aria-pressed={filter===s} onClick={()=>select(s)}>{s==="Decisions"?"Open questions ("+decisions+")":s}</button>)}
    </div>
    {data.gaps.length>0&&<details><summary>Unmapped records ({data.gaps.length})</summary><ul>{data.gaps.map(x=><li key={x}>{x}</li>)}</ul></details>}
    {!groups.length&&<p>No matching topics. Try another filter or clear the search.</p>}
    {groups.map(f=><details key={f.id} open={!!query||filter==="Decisions"||undefined}>
      <summary><b>{f.name}</b> · {f.topics.filter(finished).length}/{f.topics.length} topics
      {f.topics.some(t=>t.decision)&&" · Decision pending"}</summary>
      <div className="dev-row dev-head"><span>Topic</span>{names.map((n,i)=><span key={n}>{n} · {f.topics.filter(t=>done(t.progress[i])).length}/{f.topics.length}</span>)}</div>
      {f.matches.map(t=><button key={t.id} className="dev-row" onClick={()=>show(t)}>
        <b>{t.name}{t.decision&&<small>{t.decision}</small>}</b>
        {t.progress.map((s,i)=><span key={i} data-done={done(s)}><em>{names[i]} · </em>{s}<small>{t.records[i].length} linked</small></span>)}
      </button>)}
    </details>)}
    {item&&form&&<dialog ref={el=>{if(el&&!el.open)el.showModal();}} aria-label="Topic review" onCancel={e=>{e.preventDefault();show();}}>
      <button className="dev-close" disabled={busy} onClick={()=>show()}>Close</button>
      <small>{data.families.find(f=>f.topics.includes(item))?.name}</small><h2>{item.name}</h2>
      {data.decisions&&<button disabled={busy||!!dirty} onClick={()=>{show();view(item.id);}}>View decisions for this topic</button>}
      <p>Tracking only. Saving does not approve legal wording or publish changes.</p>
      <fieldset disabled={busy}>
        {names.map((name,i)=><div className="dev-line" key={name}>
          <label>{name}<select value={form.progress[i]} onChange={e=>set({...form,progress:form.progress.map((s,j)=>j===i?e.target.value:s)})}>
            {data.stages.map(stage=><option key={stage}>{stage}</option>)}
          </select></label>
          <details><summary>{item.records[i].length} linked records</summary>
            <ul>{item.records[i].map(r=><li key={r.name}>{r.href?<a href={r.href} target="_blank" rel="noreferrer">{r.name}</a>:r.name}</li>)}</ul>
            <a href={links[i]} target="_blank" rel="noreferrer">Open {name} ↗</a>
          </details></div>)}
        {!!item.related.length&&<p>Related clauses · {item.related.map(r=>r.name).join(", ")}</p>}
        <label>Owner decision needed<textarea value={form.decision} maxLength={1000} placeholder="Clear this question once resolved" onChange={e=>set({...form,decision:e.target.value})}/></label>
        <label>Evidence and review notes<textarea rows={4} maxLength={3000} placeholder="Record checks, approval references or reasons for exclusions" value={form.evidence} onChange={e=>set({...form,evidence:e.target.value})}/></label>
        <small>Evidence is required for validated, complete or excluded work. Resolve decisions before closing the topic.</small>
        <button className="primary" disabled={!dirty||busy} onClick={save}>{busy?"Saving…":"Save progress"}</button>
        {item.updated&&<small>Last saved {new Date(item.updated).toLocaleString()}</small>}
      </fieldset><p role="status">{status}</p>
    </dialog>}
  </main>;
}

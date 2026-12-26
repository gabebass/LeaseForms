"use client";
import {useEffect,useState} from "react";
import {manageDevelopment} from "../actions";
import {mayLeave,protectDraft} from "../../draft-guard";
import type {Dashboard,Decision,DecisionEntry} from "./model";

const outcomes=["Policy","Approved","Omitted","Retired","Rejected","Negotiated only"];
const libs=["Clauses","Defined terms","Transaction elements","Rules","Templates"];
const states=["Unverified","Pending","Partial","Implemented"];
const toggle=(a:string[],v:string)=>a.includes(v)?a.filter(x=>x!==v):[...a,v];
const clean=(s:string)=>s.split("\n").map(x=>x.trim()).filter(Boolean);

export default function Register({data,update,back,start}:{data:Dashboard;update:(d:Dashboard)=>void;back:()=>void;start:string}){
  const [filter,search]=useState(""),[topic,select]=useState(start),[outcome,choose]=useState("");
  const [family,group]=useState(""),[library,limit]=useState(""),[past,history]=useState(false);
  const [entry,edit]=useState<DecisionEntry|null>(null),[parent,replace]=useState<Decision|null>(null);
  const [busy,wait]=useState(false),[status,tell]=useState("");
  const all=data.families.flatMap(f=>f.topics.map(t=>({id:t.id,label:f.name+" / "+t.name,family:f.id})));
  const subjects=[{id:"*",label:"All families",family:""},...all];
  const labels=(ids:string[])=>ids.map(id=>subjects.find(t=>t.id===id)?.label??id).join(" · ");
  const newer=new Map(data.decisions.filter(d=>d.supersedes).map(d=>[d.supersedes,d.id]));
  const results=data.decisions.filter(d=>(past||!newer.has(d.id))&&(!outcome||d.outcome===outcome)&&
    (!library||d.libraries.includes(library))&&
    (d.topics.includes("*")||(!topic||d.topics.includes(topic))&&(!family||d.topics.some(id=>id.startsWith(family+"."))))&&
    [d.id,d.title,d.detail,d.reason,d.source,d.implementation,...d.items,labels(d.topics)].join(" ").toLowerCase().includes(filter.trim().toLowerCase()));
  useEffect(()=>{if(entry)return protectDraft(e=>{e.preventDefault();e.returnValue=true;});},[entry]);
  function begin(d?:Decision){
    replace(d??null);tell("");
    edit({title:d?.title??"",detail:d?.detail??"",reason:"",source:"",date:"",
      items:d?.items??[],implementation:d?.implementation??states[0],outcome:d?.outcome??outcomes[0],
      libraries:d?.libraries??[],topics:d?.topics??(topic?[topic]:[])});
  }
  function patch(change:Partial<DecisionEntry>){if(entry)edit({...entry,...change});}
  async function save(){
    if(!entry||busy)return;
    wait(true);tell("");
    try{
      const r=await manageDevelopment({action:"development",op:"record",entry:{...entry,items:clean(entry.items.join("\n"))},supersedes:parent?.id??null});
      if("error" in r){tell(r.error);return;}
      update(r.data);edit(null);choose("");select("");group("");limit("");search("");history(false);
      tell("Decision recorded. Library approvals and topic reviews are unchanged.");
    }catch{tell("Save could not be confirmed. Reload and check the register before retrying.");}
    finally{wait(false);}
  }
  return <section className="register">
    <button disabled={busy} onClick={()=>{if(mayLeave())back();}}>← Library progress</button>
    <h1>Owner Decision Register</h1>
    <p>Private editorial history. Recording a decision does not approve wording, publish content or close an open question.</p>
    {entry?<form onSubmit={e=>{e.preventDefault();void save();}}>
      <fieldset disabled={busy}>
        <h3>{parent?"Supersede "+parent.id:"Record a decision"}</h3>
        {parent&&<p>Previous decision · {parent.detail}</p>}
        <label>Title<input required maxLength={160} value={entry.title} onChange={e=>patch({title:e.target.value})}/></label>
        <label>Outcome<select value={entry.outcome} onChange={e=>patch({outcome:e.target.value})}>{outcomes.map(o=><option key={o}>{o}</option>)}</select></label>
        <label>Decision date<input required type="date" value={entry.date} onChange={e=>patch({date:e.target.value})}/></label>
        <label>Decision<textarea required maxLength={3000} value={entry.detail} onChange={e=>patch({detail:e.target.value})}/></label>
        <label>Reason, if documented<textarea maxLength={1800} value={entry.reason} onChange={e=>patch({reason:e.target.value})}/></label>
        <label>Evidence or source reference<input required maxLength={700} value={entry.source} onChange={e=>patch({source:e.target.value})}/></label>
        <label>Add scope<select value="" onChange={e=>{const id=e.target.value;if(id)patch({topics:id==="*"?["*"]:[...entry.topics.filter(x=>x!=="*"),id]});}}>
          <option value="">Select one or more topics</option>{subjects.filter(t=>!entry.topics.includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
        {entry.topics.map(id=><button key={id} type="button" onClick={()=>patch({topics:toggle(entry.topics,id)})}>{labels([id])} ×</button>)}
        <h3>Affected libraries</h3>
        {libs.map(l=><label key={l}><input type="checkbox" checked={entry.libraries.includes(l)} onChange={()=>patch({libraries:toggle(entry.libraries,l)})}/> {l}</label>)}
        <label>Item IDs or descriptions, one per line<textarea required value={entry.items.join("\n")} onChange={e=>patch({items:e.target.value.split("\n")})}/></label>
        <label>Implementation<select value={entry.implementation} onChange={e=>patch({implementation:e.target.value})}>{states.map(s=><option key={s}>{s}</option>)}</select></label>
        <label><input type="checkbox" required/> I confirm this records an explicit owner decision.</label>
        <button className="primary" disabled={!entry.topics.length||!entry.libraries.length}>Record decision</button>
        <button type="button" onClick={()=>{if(mayLeave()){edit(null);tell("");}}}>Cancel</button>
      </fieldset>
    </form>:<>
      <button className="primary" onClick={()=>begin()}>+ Record decision</button>
      <div className="dev-tools">
        <input type="search" placeholder="Search decisions, IDs and sources" aria-label="Search decisions" value={filter} onChange={e=>search(e.target.value)}/>
        <select aria-label="Family" value={family} onChange={e=>{group(e.target.value);select("");}}><option value="">All families</option>{data.families.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>
        <select aria-label="Topic" value={topic} onChange={e=>select(e.target.value)}><option value="">All topics</option>{all.filter(t=>!family||t.family===family).map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select>
        <select aria-label="Library" value={library} onChange={e=>limit(e.target.value)}><option value="">All libraries</option>{libs.map(l=><option key={l}>{l}</option>)}</select>
        <select aria-label="Outcome" value={outcome} onChange={e=>choose(e.target.value)}><option value="">All outcomes</option>{outcomes.map(o=><option key={o}>{o}</option>)}</select>
      </div>
      <label><input type="checkbox" checked={past} onChange={e=>history(e.target.checked)}/> Include superseded decisions</label>
      <p>{results.length} matching decisions{(family||topic)?" including global policies":""}</p>
      {results.map(d=><details key={d.id}>
        <summary><b>{d.title}</b> · {d.outcome}{newer.has(d.id)?" · Superseded":""}<small>{labels(d.topics)}</small></summary>
        <p>{d.detail}</p>
        {d.reason&&<p><b>Reason</b> · {d.reason}</p>}
        <p>{d.libraries.join(" · ")} — {d.implementation}</p>
        <ul>{d.items.map(id=><li key={id}>{id}</li>)}</ul>
        <p>Source · {d.source}</p>
        <small>{d.id} · {d.date||"Decision date undocumented"} · {d.origin} · Logged {new Date(d.recorded).toLocaleDateString()}</small>
        {d.supersedes&&<p>Supersedes {d.supersedes}</p>}
        {newer.has(d.id)?<p>Superseded by {newer.get(d.id)}</p>:<button onClick={()=>begin(d)}>Record a revision</button>}
      </details>)}
    </>}
    <p role="status">{status}</p>
  </section>;
}

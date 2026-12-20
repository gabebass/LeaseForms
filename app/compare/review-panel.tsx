"use client";

import {useState,useMemo} from "react";
import type {Finding} from "@/standard/document-review";
import {labels,excerpt,validBatch,limit,type Suggestion} from "@/standard/ai-review";
import Quota from "../quota";
import {reviewDocuments,reviewPassages} from "./review-actions";

export type Notes=Record<number,Suggestion & {model:string;at:string}>;
export function Commentary({note}:{note:Notes[number]}){
  return <aside className="ai-note">
    <strong>AI suggestion · {labels[note.category]}</strong>
    <p className="legal">“{note.quote}”</p>
    <p>{note.explanation}</p><p><strong>Verify</strong> · {note.check}</p>
    <small>{note.model} · {note.at.slice(0,16).replace("T"," ")} UTC</small>
  </aside>;
}

export function ReviewPanel({findings,lease,notes,save,lock}:{findings:Finding[];lease?:string;notes:Notes;save:(n:Notes)=>void;lock:(v:boolean)=>void}){
  const [docs,setDocs]=useState<Awaited<ReturnType<typeof reviewDocuments>>>();
  const [id,setId]=useState(lease??"");
  const [selected,setSelected]=useState<number[]>([]);
  const [consent,agree]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,tell]=useState("");
  const rows=useMemo(()=>findings.map((f,i)=>({i,f,data:excerpt(f)}))
    .filter(({f,data})=>f.location.startsWith("¶")&&!f.location.includes("text box")&&validBatch([data]))
    .sort((a,b)=>Number(b.f.change)-Number(a.f.change)||Number(b.f.uncertain)-Number(a.f.uncertain)),[findings]);
  const remaining=rows.filter(r=>!notes[r.i]);
  const chosen=remaining.filter(r=>selected.includes(r.i));
  const batch=chosen.map(r=>r.data);
  const ready=docs?.some(d=>d.id===id)&&validBatch(batch)&&consent;
  function choose(ids:number[]){setSelected(ids);agree(false);tell("");}
  async function connect(){
    setBusy(true);tell("");agree(false);
    try{setDocs(await reviewDocuments());}
    catch{tell("Unable to load your documents. Please try again.");}
    finally{setBusy(false);}
  }
  async function submit(){
    if(!ready||busy)return;
    lock(true);setBusy(true);agree(false);tell("Reviewing selected passages…");
    try{
      const result=await reviewPassages(id,batch);
      if(!result.results){tell(result.error);return;}
      const next={...notes};
      for(const row of result.results)next[chosen[row.index].i]={...row,model:result.model,at:result.at};
      save(next);setSelected([]);
      tell("Suggestions added below. "+(result.pending?"Usage recording is pending.":"See AI usage in the selected transaction."));
    }catch{tell("Review interrupted. Check transaction usage before retrying.");}
    finally{lock(false);setBusy(false);}
  }
  return <section className="report-config ai-panel paper">
    <h3>AI-assisted review</h3>
    <p>Get a suggested classification, explanation and question to check for each selected passage. Only body text that fits the request limit is eligible. Check omissions and other content manually.</p>
    <fieldset disabled={busy}>
      {(!docs?.length)&&<>
        {docs===null&&<p><a href="/sign-in?next=/compare" target="_blank" rel="noreferrer">Sign in in a new tab</a> and return here.</p>}
        {docs?.length===0&&<p><a href="/new" target="_blank" rel="noreferrer">Create a private document</a> to track usage and return here.</p>}
        <button className="outline" onClick={connect}>{docs===undefined?"Set up AI review":"Refresh documents"}</button>
      </>}
      {!!docs?.length&&<>
        <Quota refresh={busy}/>
        <label>Transaction for AI usage <select value={id} disabled={!!lease||!!Object.keys(notes).length} onChange={e=>{setId(e.target.value);agree(false);}}>
          <option value="">Select a saved document</option>{docs.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}
        </select></label>
        <p>This records usage only. Your baseline, saved answers and files stay unchanged.</p>
        <div className="review-buttons">
          <button className="outline" onClick={()=>{
            const next:typeof remaining=[];
            for(const row of remaining){
              if(validBatch([...next,row].map(r=>r.data)))next.push(row);
              if(next.length===limit)break;
            }
            choose(next.map(r=>r.i));
          }}>Select next batch</button>
          <button className="outline" onClick={()=>choose([])}>Clear selection</button>
          {chosen.length} selected · {remaining.length} eligible passages left
        </div>
        <div className="ai-choices">{remaining.map(({i,f,data})=><div key={i}>
          <label><input type="checkbox" checked={selected.includes(i)} disabled={!selected.includes(i)&&!validBatch([...batch,data])}
            onChange={e=>choose(e.target.checked?[...selected,i]:selected.filter(n=>n!==i))}/>
            {f.location} · {f.title??"Unassigned"} · {f.change?"Changed":f.uncertain?"Unverified":"Match"}</label>
          <details><summary>{f.text.slice(0,95)}{f.text.length>95?"…":""}</summary>
            <p>{data.draft}</p><p><b>Candidate baseline</b> · {data.baseline||"None"}</p>
            <p>Terms · {data.terms.join(", ")||"None"}<br/>Elections · {data.elections.join(", ")||"None"}<br/>Uncertain · {String(data.uncertain)}</p>
          </details>
        </div>)}</div>
        {!!chosen.length&&<p><strong>Sending only</strong> · {chosen.map(r=>r.f.location).join(", ")}</p>}
        <p>Expand passages to preview what goes to OpenAI through LeaseForms, including any names and amounts. Each batch uses one billable request for up to 8 passages or 24,000 characters including structure. Suggestions stay in this report until you clear it or leave.</p>
        <label><input type="checkbox" checked={consent} disabled={!id||!chosen.length} onChange={e=>agree(e.target.checked)}/> I authorize sending the selected text and comparison details to OpenAI.</label>
        <button className="primary" disabled={!ready} onClick={submit}>Review selected passages</button>
      </>}
    </fieldset>
    <p role="status">{message}</p>
  </section>;
}

"use client";

import {useState,useEffect,type FormEvent} from "react";
import Link from "next/link";
import {mayLeave,protectDraft} from "@/app/draft-guard";
import type {Version} from "@/standard/templates";
import {manageTemplates} from "../actions";

const empty:Version={code:"",revision:0,name:"",description:"",workflow:null,status:"hidden",position:10,changed:""};
const statusNames={available:"Available",planned:"Planned",hidden:"Hidden"};

export default function Manager({initial}:{initial:Version[]}){
  const [versions,setVersions]=useState(initial);
  const [selected,select]=useState<string|null>(null);
  const [draft,setDraft]=useState(empty);
  const [busy,wait]=useState(false);
  const [message,show]=useState("");
  const latest=versions.filter((v,i)=>!i||v.code!==versions[i-1].code)
    .sort((a,b)=>a.position-b.position||a.name.localeCompare(b.name));
  const history=versions.filter(v=>v.code===selected);
  const original=history[0];
  const dirty=selected!==null&&JSON.stringify(draft)!==JSON.stringify(original??empty);
  useEffect(()=>{
    if(dirty||busy)return protectDraft(e=>{e.preventDefault();e.returnValue=true;});
  },[dirty,busy]);
  function choose(v:Version|null){
    if(!mayLeave())return;
    select(v?.code??null);setDraft(v??empty);show("");
  }
  async function save(e:FormEvent){
    e.preventDefault();
    if(busy)return;
    wait(true);show("");
    try{
      const result=await manageTemplates({action:"templates",op:"save",template:draft});
      if("error" in result){show(result.error);return;}
      const saved=result.data.versions.find(v=>v.code===draft.code)!;
      setVersions(result.data.versions);setDraft(saved);select(saved.code);
      show("Saved version "+saved.revision+". "+(saved.status==="hidden"?"Hidden from New document.":"Visible on New document."));
    }catch{show("Could not confirm the save. Refresh to check the current version.");}
    finally{wait(false);}
  }
  return <main className="shell lf-templates">
    <div className="lf-heading"><h1>Template Library</h1>
      <Link href="/new" target="_blank" prefetch={false}>Preview New document ↗</Link></div>
    <p>Available templates start an interview. Planned templates appear as previews. Hidden templates stay private. Existing documents keep their original version.</p>
    <div className="template-workspace">
      <aside><button className="primary" disabled={busy} onClick={()=>choose(empty)}>+ Add template</button>
        {latest.map(v=><button key={v.code} disabled={busy} aria-pressed={selected===v.code} onClick={()=>choose(v)}>
          <strong>{v.name}</strong><small>{statusNames[v.status]} · Order {v.position} · v{v.revision}</small></button>)}
      </aside>
      {selected===null?<section className="paper"><h2>Manage document types</h2>
        <p>Select a template to edit its listing or view earlier versions. Add a template to reserve a new document type.</p></section>:
        <section className="paper"><h2>{original?"Edit template":"New template"}</h2>
          {!!original?.families?.length&&<details><summary>Related families ({original.families.length})</summary>
            {original.families.map(f=><p key={f.id}><strong>{f.name}</strong><br/>{f.topics.map(t=>t.name).join(", ")}</p>)}
          </details>}
          <form onSubmit={save}><fieldset disabled={busy}>
            <label>Template name<input required maxLength={120} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
            <label>Template ID<input required readOnly={!!original} pattern="[a-z][a-z0-9\-]{0,63}" maxLength={64} value={draft.code}
              onChange={e=>setDraft({...draft,code:e.target.value})}/></label>
            <small>Permanent link identifier. Start with a lowercase letter and use lowercase letters, numbers or hyphens.</small>
            <label>Description<textarea required maxLength={600} rows={3} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
            <label>Interview workflow<select value={draft.workflow??""} onChange={e=>setDraft({...draft,workflow:e.target.value?"commercial-lease":null,status:!e.target.value&&draft.status==="available"?"hidden":draft.status})}>
              <option value="">No workflow</option><option value="commercial-lease">Commercial lease interview</option>
            </select></label>
            <small>Only use the commercial lease workflow for documents that use its fields and clauses. Other document types need their own workflow before launch.</small>
            <label>Visibility<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value as Version["status"]})}>
              <option value="hidden">Hidden</option><option value="planned">Planned</option><option value="available" disabled={!draft.workflow}>Available</option>
            </select></label>
            <label>Display order<input type="number" min="0" max="99999" required value={Number.isNaN(draft.position)?"":draft.position}
              onChange={e=>setDraft({...draft,position:e.target.valueAsNumber})}/></label>
            <small>Lower numbers appear first within each section.</small>
            <p role="status">{message}</p>
            <button className="primary" disabled={!dirty}>{busy?"Saving…":"Save template"}</button>{" "}
            <button className="outline" type="button" onClick={()=>choose(null)}>Close</button>
          </fieldset></form>
          {!!history.length&&<><h3>Version history</h3>{history.map(v=><details key={v.revision}>
            <summary>v{v.revision} · {statusNames[v.status]} · {new Date(v.changed).toISOString().slice(0,16).replace("T"," ")} UTC</summary>
            <strong>{v.name}</strong><p>{v.description}</p>
            <p>{v.workflow??"No workflow"} · Order {v.position}</p>
            <button className="outline" disabled={busy} onClick={()=>{if(mayLeave()){setDraft({...v,revision:original.revision,changed:original.changed});show("Loaded for editing. Save to publish a new version.");}}}>Load for editing</button>
          </details>)}</>}
        </section>}
    </div>
  </main>;
}

"use client";
import {useEffect,useState} from "react";
import {protectDraft} from "../../draft-guard";
import {manageTerms} from "../actions";
import type {TermDraft} from "./model";
import {useRouter} from "next/navigation";

export function NewTerm({topics}:{topics:{id:string;label:string}[]}){
  const router=useRouter();
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [dirty,setDirty]=useState(false);
  useEffect(()=>{
    if(dirty)return protectDraft(event=>{event.preventDefault();event.returnValue="";});
  },[dirty]);
  return <details><summary>Add a defined term</summary>
    <form onChange={()=>setDirty(true)} onSubmit={async event=>{
      event.preventDefault();
      const form=event.currentTarget;
      const data=new FormData(form);
      setBusy(true);
      try{
        const result=await manageTerms({action:"terms",op:"create",name:String(data.get("name")),
          topic:String(data.get("topic")),text:String(data.get("text"))});
        if("error" in result)return setMessage(result.error);
        form.reset();
        setDirty(false);
        setMessage("Draft created.");
        router.refresh();
      }catch{setMessage("Could not confirm the save. Check the library before retrying.");}
      finally{setBusy(false);}
    }}>
      <fieldset disabled={busy}>
        <label>Term<input name="name" required maxLength={100}/></label>
        <label>Review topic<select name="topic" required defaultValue="">
          <option value="">Select a topic</option>
          {topics.map(t=><option value={t.id} key={t.id}>{t.label}</option>)}
        </select></label>
        <label>Proposed definition<textarea name="text" rows={4} required maxLength={4000}/></label>
        <button className="primary">Create draft</button> <span role="status">{message}</span>
      </fieldset>
    </form>
  </details>;
}

export default function TermEditor({initial}:{initial:TermDraft[]}){
  const [history,setHistory]=useState(initial);
  const current=history[0];
  const [text,setText]=useState(current.text);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const dirty=text.trim()!==current.text;
  useEffect(()=>{
    if(dirty)return protectDraft(event=>{event.preventDefault();event.returnValue="";});
  },[dirty]);

  async function save(){
    setBusy(true);
    setMessage("");
    try{
      const result=await manageTerms({action:"terms",op:"save",id:current.id,revision:current.revision,text});
      if("error" in result)return setMessage(result.error);
      const rows=result.data.filter(t=>t.id===current.id);
      setHistory(rows);
      setText(rows[0].text);
      setMessage("Draft saved.");
    }catch{setMessage("Could not confirm the save. Keep your edits and check the latest revision.");}
    finally{setBusy(false);}
  }
  return <section id={current.id}>
    <header><h2>{current.name}</h2><strong>Draft · {current.revision}</strong></header>
    <code>{current.id}</code>
    <p>Review topics · {current.topics.map(t=>t.split(".").at(-1)?.replaceAll("-"," ")).join(", ")}</p>
    <label>Proposed definition of {current.name}
      <textarea value={text} disabled={busy} maxLength={4000} rows={5}
        onChange={e=>{setText(e.target.value);setMessage("");}}/>
    </label>
    <button className="primary" disabled={busy||!dirty||!text.trim()} onClick={save}>
      {busy?"Saving…":"Save draft"}</button> <span role="status">{message}</span>
    {history.length>1&&<details><summary>Previous revisions ({history.length-1})</summary>
      {history.slice(1).map(row=><div key={row.revision}><b>Draft {row.revision} · {row.saved.slice(0,10)}</b>
        <p>{row.text}</p></div>)}</details>}
  </section>;
}

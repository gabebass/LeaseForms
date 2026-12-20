"use client";

import {useState} from "react";
import Link from "next/link";
import type {Variant} from "@/standard/catalog";
import {compare} from "@/standard/diff";
import SourcePreview from "../[variant]/source-preview";

type Group=Pick<Variant,"title"|"slug"|"versions">;

export default function Review({groups,initial}:{groups:Group[];initial?:string}){
  const [id,choose]=useState(initial??"");
  const group=groups.find(g=>g.versions.some(v=>v.id===id));
  const version=group?.versions.find(v=>v.id===id);
  const [draft,write]=useState("");
  const [result,setResult]=useState<{base:string;diff:ReturnType<typeof compare>|null}>();
  function review(base:string){
    const diff=result?.base===base?result.diff:undefined;
    return <>
      <label>Draft wording<textarea rows={7} spellCheck={false} autoComplete="off" value={draft}
        placeholder="Paste the corresponding clause from the draft" onChange={e=>{write(e.target.value);setResult(undefined);}}/></label>
      <p className="muted">Comparison runs in your browser. Pasted wording is never saved or sent to an AI model. Leaving the page clears it.</p>
      <div className="lf-buttons">
        <button className="primary" disabled={!draft.trim()||!base.trim()} onClick={()=>{
          setResult({base,diff:base===draft?null:compare(base,draft)});
        }}>Compare wording</button>
        <button className="outline" disabled={!draft} onClick={()=>{write("");setResult(undefined);}}>Clear draft</button>
      </div>
      {!base.trim()&&<p>These selections omit the clause. Choose an option that includes it to compare wording.</p>}
      <div aria-live="polite">
        {diff===null&&<h2>Exact wording match</h2>}
        {diff&&<><h2>Differences to review</h2>
          <p>Check whether each difference is an agreed deal term, an approved option or a negotiated exception. Spacing and punctuation can also appear as changes.</p>
          {diff.previous.length===1&&diff.previous[0].changed&&diff.current.length===1&&diff.current[0].changed&&<p>No alignment found. For long passages, compare shorter clauses.</p>}
          <div className="lf-redline">
            <section><h3>Standard · deletions</h3><p className="legal">{diff.previous.map((p,i)=>p.changed?<del key={i}>{p.text}</del>:p.text)}</p></section>
            <section><h3>Draft · additions</h3><p className="legal">{diff.current.map((p,i)=>p.changed?<ins key={i}>{p.text}</ins>:p.text)}</p></section>
          </div>
        </>}
        {diff!==undefined&&<p className="muted">Compared only the text shown here. This does not verify the complete document or determine the legal effect of a change.</p>}
      </div>
    </>;
  }
  return <div className="paper lf-review">
    {initial&&!groups.some(g=>g.versions.some(v=>v.id===initial))&&<p role="alert">This version is unavailable. Choose an approved clause.</p>}
    <label>Standard clause<select value={group?.slug??""} onChange={e=>{
      const list=groups.find(g=>g.slug===e.target.value)?.versions;
      choose((list?.find(v=>v.current)??list?.[0])?.id??"");setResult(undefined);
    }}><option value="">Choose a clause</option>{groups.map(g=><option key={g.slug} value={g.slug}>{g.title}</option>)}</select></label>
    {group&&version&&<>
      <label>Approved version<select value={id} onChange={e=>{choose(e.target.value);setResult(undefined);}}>
        {group.versions.map(v=><option key={v.id} value={v.id}>{v.id}</option>)}</select></label>
      <Link className="inline" target="_blank" href={"/"+group.slug+"?v="+encodeURIComponent(version.number)}>Open standard in a new tab ↗</Link>
      {version.variation?<SourcePreview key={id} version={version} edit after={review}/>:
        <><h3>Standard wording</h3><p className="legal">{version.text}</p>{review(version.text)}</>}
    </>}
  </div>;
}

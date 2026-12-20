"use client";


import {useMemo,useRef,useState} from "react";
import {compare} from "@/standard/diff";
import {analyze,checkReference,type Report,type Group,type Finding} from "@/standard/document-review";
import {ReviewPanel,Commentary,type Notes} from "./review-panel";
import {labels} from "@/standard/ai-review";
import {readWord} from "@/standard/read-word";

function Redline({item:f}:{item:Finding}){
  const changes=useMemo(()=>f.standard&&f.change?compare(f.standard,f.text):null,[f]);
  if(!changes)return f.text?<p className="legal">{f.text}</p>:null;
  return <div className="lf-redline">
    <section><h4>Standard with identified terms · deletions</h4><p className="legal">{changes.previous.map((p,i)=>p.changed?<del key={i}>{p.text}</del>:p.text)}</p></section>
    <section><h4>Draft · additions</h4><p className="legal">{changes.current.map((p,i)=>p.changed?<ins key={i}>{p.text}</ins>:p.text)}</p></section>
  </div>;
}

function exportReport(el:HTMLElement){
  const copy=el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("button").forEach(b=>b.remove());
  copy.querySelectorAll("details").forEach(d=>d.open=true);
  copy.querySelectorAll("a").forEach(a=>a.href=a.href);
  // All file text is escaped by React. No script, network asset or raw Word markup in the download.
  const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="referrer" content="no-referrer">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
    <title>LeaseForms exception report</title><style>
    body{max-width:960px;margin:32px auto;padding:0 20px;color:#183b36;font:15px/1.55 system-ui;overflow-wrap:anywhere}
    a{color:#155648}h2,h3{font-family:Georgia,serif}h2{font-size:30px}h3{font-size:23px}
    article,details{border-top:1px solid #abb;padding:12px 0}summary,h4{font-weight:bold}
    .legal{font:16px/1.6 Georgia,serif;white-space:pre-wrap}del{background:#ffe0db}ins{background:#d7f3db}
    .report-stats,.review-buttons{display:none}li{margin-bottom:7px}small{display:block}
    </style><body>`+copy.outerHTML+"</body></html>";
  const url=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download="LeaseForms-exception-report.html";
  a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function Findings({report,lease,lock}:{report:Report;lease?:string;lock:(v:boolean)=>void}){
  const [notes,save]=useState<Notes>({});
  const [done,setDone]=useState<number[]>([]);
  const content=useRef<HTMLDivElement>(null);
  const all=report.findings.map((item,i)=>({item,i}));
  const changes=all.filter(x=>x.item.change);
  const unresolved=all.filter(x=>!x.item.change&&x.item.uncertain);
  const matches=all.filter(x=>!x.item.change&&!x.item.uncertain);
  const terms=all.flatMap(({item,i})=>item.terms.map(c=>({item,i,c})));
  const elections=all.flatMap(({item,i})=>item.elections.map(c=>({item,i,c})));
  const schedule=(rows:typeof terms)=>rows.length?<ol className="report-list">{rows.map(({c,item,i},j)=>
    <li key={j}><strong>{c.name}</strong><div>{c.value}{c.options&&<small>Options · {c.options.join(" / ")}</small>}</div>
      <a href={"#passage-"+i}>{item.location} · {item.title??"Check source"}</a></li>)}</ol>:<p>No values identified. Review unassigned passages.</p>;
  function entries(items:typeof all){
    return items.length?items.map(({item:f,i})=><article key={i} id={"passage-"+i}>
      <h4>{f.location} · {f.title??"Unassigned text"}</h4>
      {f.href?<a href={f.href} target="_blank" rel="noreferrer">{f.id} ↗</a>:f.id}
      {f.notes.map((note,n)=><p className="report-note" key={n}>{note}</p>)}
      <Redline item={f}/>
      {notes[i]&&<Commentary note={notes[i]}/> }
      <small>{done.includes(i)?"Marked reviewed":"Not marked reviewed"}</small>
      <button className="outline" onClick={()=>setDone(done.includes(i)?done.filter(n=>n!==i):[...done,i])}>
        {done.includes(i)?"Reopen":"Mark reviewed"}</button>
    </article>):<p>None identified in the reviewed text.</p>;
  }
  return <>
    <ReviewPanel findings={report.findings} lease={lease} notes={notes} save={save} lock={lock}/>
    <div className="report-result">
    <div className="review-buttons">
      <button className="primary" onClick={()=>exportReport(content.current!)}>Download report</button>
      <button className="outline" onClick={()=>window.print()}>Print / Save PDF</button>
    </div>
    <div ref={content}>
      <p className="lf-kicker">LeaseForms · Review by exception</p>
      <h2>Consolidated exception report</h2>
      <p><strong>{report.name}</strong> · {report.paragraphs} body paragraphs · {report.at.slice(0,16).replace("T"," ")} UTC</p>
      <p>{terms.length} deal term{terms.length===1?"":"s"} · {elections.length} possible election{elections.length===1?"":"s"} · {changes.length} possible deviation{changes.length===1?"":"s"} · {unresolved.length} other passages to verify · {matches.length} wording {matches.length===1?"match":"matches"}</p>
      <p className="report-note"><strong>Manual review required.</strong> This is a text comparison, not a determination of conformity. Check each match, especially repeated parties, free-text values and inferred options. Paragraph references count Word paragraphs, including empty ones. Spacing is normalized. Formatting, automatic numbering and visual objects are not compared.</p>
      <p>Deletions and additions are relative to the selected standard with identified values inserted. Uncertain matches can reflect different options or document structure. Long changes may be highlighted as whole passages.</p>
      {!!Object.keys(notes).length&&<section className="ai-note">
        <strong>AI suggestions for {Object.keys(notes).length} of {all.length} findings</strong>
        <p>These passage-level suggestions may be incorrect. Verify each against the full document. Original categories and review marks are independent.</p>
        <ul>{Object.entries(notes).map(([key,n])=><li key={key}><a href={"#passage-"+key}>{report.findings[Number(key)].location} · {labels[n.category]}</a> — {n.check}</li>)}</ul>
      </section>}
      {report.warnings.map((w,i)=><p className="report-note" key={i}>{w}</p>)}
      <nav className="report-stats" aria-label="Report sections">
        {["Deal terms","Standard elections","Deviations","Unverified","Matches","Baseline"].map((s,i)=><a key={s} href={"#review-"+i}>{s}</a>)}
      </nav>
      <h3 id="review-0">Deal terms · {terms.length}</h3>
      <p>Values detected in standard fields or explicitly labeled in the draft. Check each value against its source.</p>{schedule(terms)}
      <h3 id="review-1">Standard elections · {elections.length}</h3>
      <p>Possible approved choices inferred from wording. Confirm these with the parties. Silence does not prove an election.</p>{schedule(elections)}
      <h3 id="review-2">Potential deviations · {changes.length}</h3>{entries(changes)}
      <h3 id="review-3">Unverified passages · {unresolved.length}</h3>
      <p>Check for added provisions, external language and sections that could not be confidently reconciled.</p>{entries(unresolved)}
      <h3 id="review-4">Matching wording · {matches.length}</h3>{entries(matches)}
      <h3 id="review-5">Standard reference list</h3>
      <p>Only clauses marked expected are checked for possible omission. Other absent clauses may be optional or outside the transaction.</p>
      <ul>{report.references.map(r=><li key={r.id}>{r.title} · {r.id} · {r.expected?"Expected":"Library"} · {r.found?"Located":"Not located"}</li>)}</ul>
    </div>
  </div></>;
}

export default function DocumentReview({groups,pins,lease}:{groups:Group[];pins?:string[];lease?:string}){
  const pinned=groups.flatMap(g=>g.versions.filter(v=>pins?.includes(v.id)).map(v=>v.id));
  const [source,file]=useState<File>();
  const [prior,reference]=useState<File>();
  const [report,show]=useState<Report>();
  const [busy,wait]=useState(false);
  const [error,fail]=useState("");
  const [versions,select]=useState(()=>Object.fromEntries(groups.map(g=>[g.slug,(g.versions.find(v=>pinned.includes(v.id))??g.versions.find(v=>v.current)??g.versions[0]).id])));
  const [required,expect]=useState<string[]>([]);
  const [reset,clear]=useState(0);
  async function run(){
    if(!source||busy)return;
    wait(true);fail("");
    try{
      const draft=await readWord(source);
      const previous=prior?await readWord(prior):undefined;
      const selection={versions,expected:required.map(slug=>versions[slug])};
      const result=analyze(draft,groups,selection);
      if(pins){
        const kept=pins.filter(id=>Object.values(versions).includes(id)).length;
        result.warnings.push(kept+" of "+pins.length+" saved version references selected. Other clauses use the library selections below. Confirm scope and options separately.");
      }
      if(previous)checkReference(result,analyze(previous,groups,{versions,expected:[]}));
      show(result);
    }catch(e){fail(e instanceof Error?e.message:"Could not compare this document.");}
    finally{wait(false);}
  }
  return <>
    <div className="report-config">
      <p>Upload a Word lease to separate deal terms and approved options from possible changes to standard language. Your files stay in this browser tab. Comparison runs locally. Optional AI review sends only selected passages and comparison details to OpenAI.</p>
      {pins&&<p className="report-note">Saved version references take priority where available. {pinned.length} of {pins.length} are in the approved catalog. Review the baseline below. The saved interview covers only part of the library and does not establish which clauses must appear.</p>}
      <fieldset className="paper" disabled={busy||!!report} key={reset}>
        <label>Draft lease (.docx)<input type="file" accept=".docx" onChange={e=>{file(e.target.files?.[0]);fail("");}}/></label>
        <p>Up to 12 MB. Uses Word’s final text, including insertions and excluding deletions.</p>
        <details><summary>Baseline and expected clauses · {required.length} marked</summary>
          <p>Check the approved version used for each clause. Select historical versions if needed. Mark clauses expected in this deal to flag possible omissions.</p>
          <label>Optional reference copy (.docx)<input type="file" accept=".docx" onChange={e=>reference(e.target.files?.[0])}/></label>
          <p>Recognized clauses in an earlier copy help identify missing or reordered sections. The standard remains the source for wording.</p>
          <div className="report-refs">{groups.map(g=><div key={g.slug}>
            <label><input type="checkbox" checked={required.includes(g.slug)} onChange={e=>expect(e.target.checked?[...required,g.slug]:required.filter(s=>s!==g.slug))}/> {g.title}</label>
            <select aria-label={g.title+" version"} value={versions[g.slug]} onChange={e=>select({...versions,[g.slug]:e.target.value})}>
              {g.versions.map(v=><option key={v.id} value={v.id}>{v.id}{pinned.includes(v.id)?" (saved)":""}</option>)}</select>
          </div>)}</div>
        </details>
        {!report&&<button className="primary" disabled={busy||!source} onClick={run}>{busy?"Comparing…":"Generate exception report"}</button>}
        {error&&<p role="alert">{error}</p>}
      </fieldset>
      {report&&<><p>Download an HTML copy or save a PDF before leaving. Review marks stay in this tab.</p>
        <button className="outline" disabled={busy} onClick={()=>{show(undefined);file(undefined);reference(undefined);clear(reset+1);}}>Clear files and report</button></>}
    </div>
    {report&&<Findings report={report} lease={lease} lock={wait}/>}
  </>;
}

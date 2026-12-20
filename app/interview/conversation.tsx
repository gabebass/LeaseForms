"use client";
import {protectDraft} from "@/app/draft-guard";
import type {UsageRow,IntakeAvailability} from "@/standard/ai-models";
import "./conversation.css";
import {useState,useRef,useEffect} from "react";
import type {Answers,Interview} from "@/standard/interview.mjs";
import {active,candidates,current,display,fieldsFor,topic,duties,type Original,type Source,type Ledger,type Proposal,type Turn,type Review} from "@/standard/intake";
import {intakeAction} from "./chat-actions";
import Documents,{retain} from "./documents";
import History from "./history";
import {readLOI} from "./upload";

type Props={onUsage:(rows:UsageRow[])=>void;originals:Original[];id:string;revision:string;spec:Interview;ledger:Ledger;answers:Answers;enabled:IntakeAvailability;
  locked:boolean;working:boolean;setWorking:(v:boolean)=>void;
  applied:(r:{revision:string;answers:Answers;intake:Ledger})=>void};

function ProposalCard({p,turn,props,review,open}:{p:Proposal;turn:Turn;props:Props;
  review:(r:Review)=>void;open:(f:string,key?:string)=>void}){
  const {spec,answers,ledger}=props;
  const [value,setValue]=useState(display(p.value));
  const definition=spec.groups.flatMap(g=>g.fields).find(f=>f.id===p.field);
  const options=fieldsFor(spec).get(p.field)??(definition?.type==="trueFalse"?["Yes","No"]:definition?.options??[]);
  const prior=current(answers,ledger,p);
  const pending=p.status==="pending"||p.status==="deferred";
  const binding=p.record&&p.status==="accepted"?p.field+" @ "+p.record:p.key;
  const linked=candidates(spec,answers,p.field,binding);
  const allowed=!!p.collection||duties.includes(p.field)||["Lessor Name","Lessee Name"].includes(p.field)||active(spec,answers).some(q=>q.id===p.field);
  const replacement=prior!==undefined&&display(prior)!==value;
  return <article className="paper term-card">
    <div className="deal-row"><strong>{p.field}</strong><small>{p.status}</small></div>
    {p.scope&&<small>{p.scope}</small>}
    <blockquote>“{p.quote}”<small>{p.page?turn.source?.name+(turn.source?.name.toLowerCase().endsWith(".pdf")?" · page "+p.page:""):"Your message"}</small></blockquote>
    {pending?<>{replacement&&<p className="attention">Currently recorded as {display(prior)}. Accepting replaces it.</p>}
      {options.length?<select aria-label={p.field} value={value} onChange={e=>setValue(e.target.value)}>
        {options.map(v=><option key={v}>{v}</option>)}</select>:
        <input aria-label={p.field} maxLength={1400} value={value} onChange={e=>setValue(e.target.value)}/>}
      {value!==display(p.value)&&<small>Originally proposed · {display(p.value)}</small>}
      {!allowed&&<small>Confirm the parent choice first or check this field in the guided form.</small>}
      <div className="term-actions"><button disabled={!allowed||!value.trim()} className="primary"
        onClick={()=>review({action:"accepted",id:p.id,value:typeof p.value==="boolean"?value==="Yes":value.trim()})}>
        {replacement?"Replace":p.record?"Add record":"Accept"}</button>
        <button className="outline" onClick={()=>review({action:"rejected",id:p.id})}>Reject</button>
        {p.status!=="deferred"&&<button className="inline" onClick={()=>review({action:"deferred",id:p.id})}>Defer</button>}
      </div></>:<p>{display(p.final??p.value)}{p.status==="accepted"&&prior!==p.final?" · no longer current":""}</p>}
    {!!linked.length&&<button className="inline" onClick={()=>open(p.field,binding)}>Review clauses ({new Set(linked.map(c=>c.id)).size})</button>}
  </article>;
}

export default function Conversation(props:Props){
  const {id,revision,answers,ledger,spec,enabled:availability,locked,working,setWorking,applied}=props;
  const [message,write]=useState(ledger.draft?.message??"");
  const [source,attach]=useState<Source|undefined>(ledger.draft?.source);
  const enabled=source?availability.extraction:availability.interview;
  const unsaved=message!==(ledger.draft?.message??"")||JSON.stringify(source)!==JSON.stringify(ledger.draft?.source);
  const [consent,permit]=useState(false);
  const [reading,read]=useState(false);
  const [error,fail]=useState("");
  const [field,select]=useState("");
  const [binding,bind]=useState<string>();
  const [history,showAll]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const [originals,setOriginals]=useState(props.originals);
  const [progress,report]=useState("");
  const pendingFile=useRef<File|undefined>(undefined);
  const file=useRef<HTMLInputElement>(null);
  const [focus,setFocus]=useState("");
  const latest=ledger.turns.at(-1);
  const ask=topic(spec,answers,ledger);
  const clauses=field?candidates(spec,answers,field,binding):[];
  const terms=ledger.turns.flatMap(turn=>turn.proposals.map(p=>({p,turn}))).reverse();
  const pending=terms.filter(({p})=>p.status==="pending"||p.status==="deferred");
  const linked=ask?new Set(candidates(spec,answers,ask.field,ask.key).map(c=>c.id)).size:0;
  function open(f:string,key?:string){select(f);bind(key);dialog.current?.showModal();dialog.current?.scrollTo(0,0);}
  useEffect(()=>{
    if(!unsaved&&!working)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    return protectDraft(warn);
  },[unsaved,working]);
  async function submit(review?:Review,next?:true,saveDraft=false){
    if(working||locked||reading)return;
    setWorking(true);fail("");
    try{
      let submitted=source;
      if(!review&&source&&pendingFile.current){
        try{
          const original=await retain(id,revision,pendingFile.current,report);
          setOriginals(items=>[original,...items.filter(i=>i.id!==original.id)]);
          submitted={...source,originalId:original.id};
          pendingFile.current=undefined;
          attach(submitted);
        }catch(e){fail(e instanceof Error?e.message:"Original file could not be saved.");return;}
        finally{report("");}
      }
      const result=await intakeAction(id,revision,saveDraft?{saveDraft:{message,source:submitted}}:review?{review}:{send:{message,source:submitted,consent,next}});
      if(result.usage.length||'error' in result)props.onUsage(result.usage);
      if("error" in result){fail(result.error??"Unable to save.");return;}
      applied(result);
      if(!review&&!saveDraft){write("");attach(undefined);showAll(false);}
    }catch{fail("Unable to save. Check your connection before retrying.");}
    finally{setWorking(false);}
  }
  return <div className="intake">
    <section className="paper dialogue">
      <div className="reader-tools">Lease assistant</div>
      <h2>{latest?"Continue the conversation":"Tell me about the deal"}</h2>
      {!latest&&<p>Describe what you know or attach a letter of intent. You can confirm each term and explore the standard wording before deciding.</p>}
      <History ledger={ledger}/>
      {latest&&<>
        <p className="bubble">{latest.source?.name} {latest.message}</p>
        <small>AI summary · verify against the source</small>
        <p>{latest.response||"Check the proposed terms against your source."}</p>
        <div id="party-suggestions"/>
        <div id="expense-hints"/>
        {latest.skipped>0&&<p className="attention">{latest.skipped} unsupported or unverified items omitted. Check the source before continuing.</p>}
        {pending.length>0&&<a className="inline" href="#term-review">Review open terms ({pending.length})</a>}
        <div className="next-question" aria-live="polite">
          {ask?<><small>{[ask.scope,ask.field].filter(Boolean).join(" / ")}</small><p>{ask.question}</p>{ask.purpose&&<small>Why this matters · {ask.purpose}</small>}
            {linked?<button className="outline" onClick={()=>open(ask.field,ask.key)}>Review clauses ({linked})</button>:
            <small>No applicable wording is available for this question in the saved layout. Check the guided form or reopen the lease to retry.</small>}</>:
          <p>{pending.length?"Check the proposed terms or tell me more about the deal.":"What would you like to address next? Check the guided form for any remaining questions."}</p>}
        </div>
      </>}
      <fieldset disabled={working||locked||reading}>
        <textarea aria-label="Message" maxLength={6000} rows={4} value={message} onChange={e=>write(e.target.value)}
          placeholder="The tenant will maintain the HVAC. We still need to decide who pays for replacement."/>
        <input hidden type="file" accept=".pdf,.docx,.txt" ref={file} onChange={async e=>{
          const f=e.target.files?.[0];e.target.value="";if(!f)return;
          pendingFile.current=undefined;read(true);attach(undefined);fail("");permit(false);
          try{attach(await readLOI(f));pendingFile.current=f;}
          catch(err){fail(err instanceof Error&&/^(Choose|Please|Cannot|No readable|Use an|Select)/.test(err.message)?err.message:"Unable to read this file. Try a searchable PDF, DOCX or pasted text.");}
          finally{read(false);}
        }}/>
        <div className="term-actions"><button className="outline" onClick={()=>file.current?.click()}>{reading?"Reading…":"+ Upload LOI"}</button>
          <small>PDF, DOCX or TXT · 5 MB</small></div>
        {source&&<><small>{source.originalId?"Original saved in Lease documents. Removing this attachment keeps the saved file.":pendingFile.current?"Saving or analyzing keeps the original file with this lease, even if analysis fails. Only extracted text goes to OpenAI.":"Only extracted text is available for this older upload."}</small><details><summary>Check extracted text · {source.name}</summary>
          {source.pages.map((s,i)=><p className="excerpt" key={i}>{s||"No text on this page"}</p>)}</details>
          {source.pages.some(s=>!s)&&<p className="attention">Some pages have no readable text. Add missing details manually.</p>}
          <button className="inline" onClick={()=>{pendingFile.current=undefined;attach(undefined);}}>Remove attachment</button></>}
        {(unsaved||ledger.draft)&&<div className="draft-note">
          <button className="outline" disabled={!unsaved||(!message.trim()&&!!message&&!source)}
            onClick={()=>submit(undefined,undefined,true)}>{!message&&!source?"Clear saved draft":"Save for later"}</button>
          <small role="status">{unsaved?"Unsent changes. Save the message and extracted text to this lease without sending them to OpenAI.":
            "Saved for later on "+new Date(ledger.draft!.date).toUTCString()+". This draft has not been sent to OpenAI."}</small>
        </div>}
        {enabled?<label className="consent"><input type="checkbox" checked={consent} onChange={e=>permit(e.target.checked)}/>
          <span>I authorize sending my message, lease answers, saved conversation and relevant text from current and earlier uploads to OpenAI for analysis. LeaseForms saves text and decisions with this draft. Only share authorized material. <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noreferrer">Data handling</a></span></label>:
          <p className="attention">{source?"Document analysis is unavailable.":"AI interview is unavailable."} {source&&availability.interview?"Remove the attachment to send a message.":!source&&availability.extraction?"Attach a document to analyze it.":"Use the guided form to save answers."}</p>}
        {availability.interview&&<button className="outline" disabled={!consent||!!message||!!source}
          onClick={()=>submit(undefined,true)}>{ask?"Ask another question":"Suggest a question"}</button>}{" "}
        <button className="primary" disabled={!enabled||!consent||(!message.trim()&&!source)} onClick={()=>submit()}>{source?"Analyze LOI":"Send message"}</button>
      </fieldset>
      <p role="status">{working?progress||"Processing your request…":locked?"Save guided edits before continuing.":""}</p>
      {error&&<p role="alert" className="attention">{error}</p>}
    </section>
    <section id="term-review" className="terms">
      <Documents id={id} items={originals} sources={[...ledger.turns,...(ledger.draft?[ledger.draft]:[])].flatMap(t=>t.source?[t.source]:[])}/>
      <div className="deal-row"><h2>Deal terms</h2>
      {!!terms.length&&<button className="inline" onClick={()=>showAll(!history)}>{history?"Open only":"All decisions"}</button>}</div>
      {!terms.length&&<div className="paper term-card"><strong>Review before saving terms</strong>
        <p>Each proposal will include the words it came from. Accept, correct, reject or defer it independently.</p></div>}
      {terms.length>0&&!pending.length&&!history&&<p>No proposals waiting for review. Check all decisions or open the guided form.</p>}
      <fieldset disabled={working||locked||reading}>{(history?terms:pending).map(({p,turn})=>
        <ProposalCard key={p.id} p={p} turn={turn} props={props} review={submit} open={open}/>)}</fieldset>
      {Object.keys(ledger.decisions).length>0&&<div className="paper term-card"><strong>Confirmed equipment decisions</strong>
        {Object.entries(ledger.decisions).map(([k,v])=><p key={k}>{k} · {v}</p>)}<small>Tracked separately for drafting review. These decisions do not automatically select a clause.</small></div>}
      <details className="paper term-card"><summary>Explore standard clauses by topic</summary>
        <p>Inspect the versions pinned to this lease without sending a message or changing an answer.</p>
        <select aria-label="Clause topic" value={focus} onChange={e=>setFocus(e.target.value)}>
          <option value="">Choose a topic</option>
          {spec.equipment.length>0&&duties.map(d=><option key={d}>{d}</option>)}
          {[...new Set(active(spec,answers).filter(q=>q.uses.length&&!q.path.length).map(q=>q.id))].sort().map(k=><option key={k}>{k}</option>)}
        </select>
        {focus&&(candidates(spec,answers,focus).length?
          <button className="outline" onClick={()=>open(focus)}>Review clauses</button>:
          <small>No wording for this topic is active with your current answers.</small>)}
        {!spec.equipment.length&&<small>This older lease has no pinned equipment alternatives. Start a new lease to review them.</small>}
      </details>
    </section>
    <dialog className="clause-sheet" ref={dialog} aria-labelledby="review-heading" onClose={()=>select("")}>
      <div className="deal-row"><span className="reader-tools">Standard clauses</span><button className="outline" autoFocus onClick={()=>dialog.current?.close()}>Close</button></div>
      <h2 id="review-heading">{field}</h2>
      <p>{ask?.field===field&&ask?.key===binding?ask?.question:"Review how this term affects the lease."}</p>
      <p className="muted">Approved versions saved with this lease. Brackets mark unresolved values. Comparing candidates does not change your answers.</p>
      {clauses.map(c=><article key={c.id+c.basis}><small>{c.basis} · {c.id}</small><h3>{c.title}</h3>
        <p className="legal">{c.text.split(/(HVAC|replacement|reimburse\w*|\[[^\]]+\])/gi).map((s,i)=>i%2?<mark key={i}>{s}</mark>:s)}</p>
        {c.issues.map(i=><small key={i}>{i}</small>)}</article>)}
    </dialog>
  </div>;
}

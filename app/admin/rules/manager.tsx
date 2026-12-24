"use client";

import {useEffect,useState,useTransition} from "react";
import {mayLeave,protectDraft} from "../../draft-guard";
import {manageRules} from "../actions";
import type {Conditions,Definition,RuleRegistry,Scope,Value,Version} from "./types";
import Applicability from "./applicability";

const title=(id:string)=>id.split("@")[0].split(".").at(-1)!.replaceAll("-"," ").replace(/^./,s=>s.toUpperCase());
const label=(key:string)=>/[ ._-]/.test(key)?key:key.replace(/[A-Z]/g,x=>" "+x.toLowerCase()).replace(/^./,s=>s.toUpperCase());
const display=(v:Value)=>v===null?"No value":v===""?"Empty":v===true?"Yes":v===false?"No":String(v);
const describe=(obj:Conditions|null)=>obj===null?"Always flag for review":Object.entries(obj)
  .map(([key,v])=>label(key)+" = "+(Array.isArray(v)?v:[v]).map(display).join(" or ")).join(" and ");
const rows=(d:Definition)=>[describe(d.when),describe(d.require),d.severity,d.message];
const headings=["Applies when","Requires","Outcome on failure","Message"];

function Criteria({name,value,fields,change}:{name:string;value:Conditions;fields:RuleRegistry["fields"];change:(c:Conditions)=>void}){
  const keys=Object.keys(fields).sort();
  const initial=(key:string)=>{
    const spec=fields[key];
    return Array.isArray(spec)?spec[0]:spec==="count"?0:spec==="pool"?null:"";
  };
  return <div className="criteria"><h3>{name}</h3>
    {Object.entries(value).map(([key,v])=>{
      const spec=fields[key];
      const set=(next:Value|Value[])=>change({...value,[key]:next});
      const omit=()=>Object.fromEntries(Object.entries(value).filter(([k])=>k!==key));
      const options=keys.filter(k=>k===key||!(k in value));
      return <div className="condition" key={key}>
        <select aria-label={name+" field "+label(key)} value={key} onChange={e=>{
          const k=e.target.value;change({...omit(),[k]:initial(k)});
        }}>{options.map(k=><option key={k} value={k}>{label(k)}</option>)}</select>
        {Array.isArray(spec)?<select aria-label={label(key)+" value"} value={JSON.stringify(v)}
          onChange={e=>set(JSON.parse(e.target.value))}>
          {Array.isArray(v)&&<option value={JSON.stringify(v)}>{v.map(display).join(" or ")}</option>}
          {spec.map(x=><option key={JSON.stringify(x)} value={JSON.stringify(x)}>{display(x)}</option>)}
        </select>:spec==="count"?<input aria-label={label(key)+" count"} type="number" min={0} step={1}
          value={String(v)} onChange={e=>set(e.target.value===""?"":Number(e.target.value))}/>:
          <input aria-label={label(key)+" value"} type={spec==="date"?"date":"text"} placeholder={spec==="text"||spec==="date"?"Exact value":spec==="version"?"Version IDs, comma separated":"Blank for no pool"}
            value={Array.isArray(v)?v.join(","):String(v??"")} onChange={e=>{
              const text=e.target.value;
              set(spec==="text"||spec==="date"?text:spec==="pool"?(text||null):text.includes(",")?text.split(",").map(s=>s.trim()):text);
            }}/>}
        <button type="button" disabled={Object.keys(value).length===1} onClick={()=>change(omit())}>Remove</button>
      </div>;
    })}
    {name==="Applies when" && fields.recoveryId==="version" && "recoveryId" in value && <small>Separate alternative version IDs with commas.</small>}
    <select aria-label={"Add condition to "+name} value="" onChange={e=>{
      const k=e.target.value;if(k)change({...value,[k]:initial(k)});
    }}><option value="">+ Add condition</option>{keys.filter(k=>!(k in value)).map(k=>
      <option key={k} value={k}>{label(k)}</option>)}</select>
  </div>;
}

function Summary({definition,prior}:{definition:Definition;prior?:Definition}){
  return <dl>{rows(definition).map((value,i)=>{
    const old=prior&&rows(prior)[i];
    return <div key={i}><dt>{headings[i]}</dt><dd>
      {old!==undefined&&old!==value?<><del>{old}</del><ins>{value}</ins></>:value}
    </dd></div>;
  })}</dl>;
}

export default function Manager({initial}:{initial:RuleRegistry}){
  const [data,update]=useState(initial);
  const [root,choose]=useState(initial.drafts[0]?.root??initial.versions[0]?.assemblyRoot??"");
  const [family,setFamily]=useState("");
  const [topic,setTopic]=useState("");
  const [location,move]=useState<Scope|null>(null);
  const [creating,create]=useState(false);
  const [filter,search]=useState("");
  const [status,notify]=useState("");
  const [busy,start]=useTransition();
  const [edits,edit]=useState<Definition|null>(null);
  const [review,show]=useState(false);
  const current=new Map<string,Version>();
  for(const v of data.versions)current.set(v.assemblyRoot,v);
  const draft=data.drafts.find(d=>d.root===root);
  const base=current.get(root);
  const screens=data.applicability??[];
  const screening=screens.find(r=>r.id===root);
  const library=root.startsWith("leaseforms.rule.library.");
  const priorScope=draft?.scope??base?.scope;
  // Display current family labels without rewriting signed scope metadata.
  const canonical=(id:string,name:string)=>data.subjects?.[id]?.family??data.familyAliases?.[name]??name;
  const scope=location??(priorScope&&{...priorScope,family:canonical(root,priorScope.family)});
  const fields=library?Object.fromEntries(Object.entries(data.elements).map(([k,v])=>[k,v.spec])):data.fields;
  const history=data.versions.filter(v=>v.assemblyRoot===root).reverse();
  const empty:Definition={when:{},require:null,severity:"review",message:""};
  const saved=draft?.definition??base?.definition??empty;
  const value=edits??saved;
  const dirty=creating||JSON.stringify(value)!==JSON.stringify(saved)||!!location;
  const patch=(next:Partial<Definition>)=>{notify("");edit({...value,...next});};
  const editable=[...current.keys(),...data.drafts.filter(d=>!current.has(d.root)).map(d=>d.root)].map(id=>{
    const v=current.get(id), d=data.drafts.find(item=>item.root===id);
    const meta=d?.scope??v!.scope;
    const definition=d?.definition??v!.definition;
    return {id,...meta,family:canonical(id,meta.family),name:meta.name??title(id),keywords:rows(definition),
      status:[v?"v"+v.number:"Unpublished",definition.severity==="block"?"Block":"Review",...(d?["Draft"]:[])].join(" · ")};
  });
  const entries=[...editable,...screens.map(({id,scope,definition})=>({
    id,...scope,name:scope.name??title(id),status:"v"+id.split("@")[1]+" · Applicability",
    keywords:[...definition.anyOf,definition.confirm].map(q=>q.label)
  }))].sort((a,b)=>a.family.localeCompare(b.family)||a.topic.localeCompare(b.topic)||a.name.localeCompare(b.name));
  const topicsFor=(name:string)=>[...new Set([
    ...(data.topicsByFamily?.[name]??[]),...entries.filter(e=>!name||e.family===name).map(e=>e.topic)
  ])].sort();
  const topics=topicsFor(family);
  const visible=entries.filter(e=>(!family||e.family===family)&&(!topic||e.topic===topic)&&
    [e.name,e.id,e.family,e.topic,...e.keywords].join(" ").toLowerCase().includes(filter.trim().toLowerCase()));
  const selected=visible.some(e=>e.id===root);
  const firstVisible=visible[0]?.id;
  function open(id:string){
    if(busy||!mayLeave())return;
    choose(id||"leaseforms.rule.library."+crypto.randomUUID()+"@1");create(!id);edit(null);show(false);notify("");
    move(id?null:{family:family||entries.find(e=>e.topic===topic)?.family||data.families[0],topic,name:""});
    if(window.matchMedia("(max-width:760px)").matches)
      requestAnimationFrame(()=>document.querySelector(".rule-library section")?.scrollIntoView());
  }
  useEffect(()=>{
    if(!selected&&!dirty&&!busy&&firstVisible){
      choose(firstVisible);show(false);notify("");edit(null);
    }
  },[selected,dirty,busy,firstVisible]);
  useEffect(()=>{
    if(dirty||busy)return protectDraft(e=>{e.preventDefault();e.returnValue=true;});
  },[dirty,busy]);
  function submit(op:"save"|"approve"|"discard"){
    if(busy || (op==="approve"&&(!review||dirty||!draft)))return;
    if(op==="discard"&&!window.confirm("Discard this draft and leave the published rule unchanged?"))return;
    notify("");
    start(async()=>{
      try{
        const result=await manageRules({action:"rules",op,baseId:base?.id??"",baseHash:base?.sha256??"",
          ...(library?{library,root,scope:op==="approve"?draft?.scope:scope&&{...scope,name:scope.name?.trim(),topic:scope.topic.trim()}}:{}),
          revision:draft?.revision??null,definition:value});
        if("error" in result){notify(result.error);return;}
        update(result.data);edit(null);move(null);create(false);show(op==="save");
        if(op==="discard"&&!base)choose(result.data.versions[0]?.assemblyRoot??"");
        if(library){setFamily(scope?.family??"");setTopic("");search("");}
        notify(op==="save"?"Draft saved. Review the changes before publishing.":op==="approve"?
          "Published version "+((base?.number??0)+1)+(library?" in the library.":". Existing lease pins are preserved."):"Draft discarded.");
      }catch{notify("Could not verify the result. Refresh before retrying.");}
    });
  }
  return <main className="shell lf-templates rule-library">
    <h1>Rule Library</h1>
    <p>{data.families.length} families · {current.size+screens.length} published rules · {data.drafts.length} drafts</p>
    <div className="template-workspace">
      <aside aria-label="Rule browser">
        <button className="primary" disabled={busy||!Object.keys(data.elements).length} onClick={()=>open("")}>+ New rule</button>
        {!Object.keys(data.elements).length&&<small>Publish transaction elements to create rules.</small>}
        <label>Family<select value={family} onChange={e=>{setFamily(e.target.value);setTopic("");}}>
          <option value="">All families</option>{data.families.map(f=><option key={f}>{f}</option>)}</select></label>
        <label>Topic<select value={topic} onChange={e=>setTopic(e.target.value)}>
          <option value="">All topics</option>{topics.map(t=><option key={t}>{t}</option>)}</select></label>
        <input type="search" aria-label="Search rules" placeholder="Search rules and conditions" value={filter} onChange={e=>search(e.target.value)}/>
        <small>{visible.length} of {entries.length} rules</small>
        {!visible.length&&<p>No matching rules. Create a rule or change the filters.</p>}
        <div className="rule-list">{visible.map(e=><button key={e.id} disabled={busy} aria-pressed={root===e.id} onClick={()=>{if(root!==e.id)open(e.id);}}>
          {e.name}<small>{e.family} · {e.topic}</small><small>{e.status}</small></button>)}</div>
      </aside>
      {!selected&&!dirty&&!busy&&!visible.length&&<section className="paper"><h2>No matching rules</h2>
        <p>Clear the search or start a rule in the selected family.</p>
        <button onClick={()=>{setFamily("");setTopic("");search("");}}>Reset filters</button></section>}
      {selected&&screening&&<Applicability key={root} rule={screening}/>}
      {scope&&(selected||dirty||busy)&&<section className="paper" key={root}>
        {!selected&&dirty&&!creating&&<p role="status">You are editing a rule outside the current filters.</p>}
        <small>{scope.family} · {scope.topic||"New topic"}</small>
        <h2>{creating?"New rule":scope.name??title(root)}</h2>
        <small>{base?.id??"Unpublished"} · {draft?"Draft saved "+new Date(draft.savedAt).toISOString().slice(0,10):creating?"Unsaved":"Published"}</small>
        {library&&<p>Library only. Publishing records this rule without running it during document assembly.</p>}
        <fieldset disabled={busy}>
          {review&&draft?<><h3>{base?"Review draft against v"+base.number:"Review first publication"}</h3>
            {library&&<><p>{base&&JSON.stringify(base.scope)!==JSON.stringify(scope)&&<del>{base.scope.family} / {base.scope.topic} / {base.scope.name}</del>}{scope.family} / {scope.topic} / {scope.name}</p>
            {Object.entries(draft.bindings??{}).map(([key,b])=><small key={key}>{key} · revision {b.revision}</small>)}</>}
            <Summary definition={draft.definition} prior={base?.definition}/>
            <p>Approval publishes v{(base?.number??0)+1}{library?" to the Rule Library.":" for new leases. Existing leases keep their pinned revisions."}</p>
            <div className="rule-buttons"><button className="primary" onClick={()=>submit("approve")}>Approve and publish</button>
              <button onClick={()=>show(false)}>Back to editor</button></div></>:<>
            {library&&<>
              <label>Rule family<select value={scope.family} onChange={e=>move({...scope,family:e.target.value,topic:""})}>
                {data.families.map(f=><option key={f}>{f}</option>)}</select></label>
              <label>Rule topic<select value={scope.topic} onChange={e=>move({...scope,topic:e.target.value})}>
                <option value="">Select a topic</option>
                {topicsFor(scope.family).map(t=><option key={t}>{t}</option>)}
              </select></label>
              <label>Rule name<input maxLength={100} value={scope.name??""} onChange={e=>move({...scope,name:e.target.value})}/></label>
            </>}
            <Criteria name="Applies when" fields={fields} value={value.when} change={when=>patch({when})}/>
            <label>Validation mode<select value={value.require===null?"always":"check"} onChange={e=>patch(e.target.value==="always"?
              {require:null,severity:"review"}:{require:base?.definition.require??{}})}>
              <option value="check">Check required conditions</option><option value="always">Always request review when applicable</option>
            </select></label>
            {value.require&&<Criteria name="Requires" fields={fields} value={value.require} change={require=>patch({require})}/>}
            <label>Outcome on failure<select disabled={!value.require} value={value.severity} onChange={e=>patch({severity:e.target.value as Definition["severity"]})}>
              <option value="block">Block final assembly</option><option value="review">Flag for review</option></select></label>
            <label>Message<textarea aria-label="Message" rows={3} maxLength={1200} value={value.message} onChange={e=>patch({message:e.target.value})}/></label>
            <div className="rule-buttons">
              <button className="primary" disabled={!dirty||!value.message.trim()||!Object.keys(value.when).length||!!value.require&&!Object.keys(value.require).length||library&&(!scope.name?.trim()||!scope.topic.trim())} onClick={()=>submit("save")}>Save draft</button>
              {creating?<button onClick={()=>open(initial.versions[0].assemblyRoot)}>Cancel</button>:dirty&&<button onClick={()=>{edit(null);move(null);}}>Undo edits</button>}
              {draft&&<><button disabled={dirty} onClick={()=>show(true)}>Review draft</button>
                <button disabled={dirty} onClick={()=>submit("discard")}>Discard draft</button></>}
            </div>
          </>}
        </fieldset>
        <p role="status">{busy?"Working…":status}</p>
        {base&&<h3>Publication history</h3>}
        {history.map(v=><details key={v.id}><summary>Version {v.number} · {new Date(v.publishedRevision).toISOString().slice(0,10)}
          {v.number===base?.number?" · Current":""}</summary>
          {v.scope.name&&<small>{v.scope.family} · {v.scope.topic} · {v.scope.name}</small>}
          {Object.entries(v.bindings??{}).map(([key,b])=><small key={key}>{key} · revision {b.revision}</small>)}
          <Summary definition={v.definition}/><small>{v.id} · {v.evidence}</small>
          {v.approver&&<small>Approved by {v.approver}</small>}<small>SHA-256 · {v.sha256}</small>
        </details>)}
      </section>}
    </div>
  </main>;
}

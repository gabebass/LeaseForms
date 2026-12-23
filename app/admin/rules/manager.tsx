"use client";

import {useEffect,useState,useTransition} from "react";
import {mayLeave,protectDraft} from "../../draft-guard";
import {manageRules} from "../actions";
import type {Conditions,Definition,RuleRegistry,Value,Version} from "./types";

const title=(id:string)=>id.split("@")[0].split(".").at(-1)!.replaceAll("-"," ").replace(/^./,s=>s.toUpperCase());
const label=(key:string)=>key.replace(/[A-Z]/g,x=>" "+x.toLowerCase()).replace(/^./,s=>s.toUpperCase());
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
          <input aria-label={label(key)+" value"} placeholder={spec==="version"?"Version IDs, comma separated":"Blank for no pool"}
            value={Array.isArray(v)?v.join(","):String(v??"")} onChange={e=>{
              const text=e.target.value;
              set(spec==="pool"?(text||null):text.includes(",")?text.split(",").map(s=>s.trim()):text);
            }}/>}
        <button type="button" disabled={Object.keys(value).length===1} onClick={()=>change(omit())}>Remove</button>
      </div>;
    })}
    {name==="Applies when" && "recoveryId" in value && <small>Separate alternative version IDs with commas.</small>}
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
  const [root,choose]=useState(initial.drafts[0]?.root??initial.versions[0].assemblyRoot);
  const [filter,search]=useState("");
  const [status,notify]=useState("");
  const [busy,start]=useTransition();
  const [edits,edit]=useState<Definition|null>(null);
  const [review,show]=useState(false);
  const current=new Map<string,Version>();
  for(const v of data.versions)current.set(v.assemblyRoot,v);
  const base=current.get(root)!;
  const history=data.versions.filter(v=>v.assemblyRoot===root).reverse();
  const draft=data.drafts.find(d=>d.root===root);
  const saved=draft?.definition??base.definition;
  const value=edits??saved;
  const dirty=JSON.stringify(value)!==JSON.stringify(saved);
  const patch=(next:Partial<Definition>)=>{notify("");edit({...value,...next});};
  const visible=[...current.values()].filter(v=>(title(v.id)+" "+v.definition.message).toLowerCase().includes(filter.trim().toLowerCase()));
  useEffect(()=>{
    if(dirty||busy)return protectDraft(e=>{e.preventDefault();e.returnValue=true;});
  },[dirty,busy]);
  function submit(op:"save"|"approve"|"discard"){
    if(busy || (op==="approve"&&(!review||dirty||!draft)))return;
    if(op==="discard"&&!window.confirm("Discard this draft and leave the published rule unchanged?"))return;
    notify("");
    start(async()=>{
      try{
        const result=await manageRules({action:"rules",op,baseId:base.id,baseHash:base.sha256,
          revision:draft?.revision??null,definition:value});
        if("error" in result){notify(result.error);return;}
        update(result.data);edit(null);show(op==="save");
        notify(op==="save"?"Draft saved. Review the changes before publishing.":op==="approve"?
          "Published version "+(base.number+1)+". Existing lease pins are preserved.":"Draft discarded.");
      }catch{notify("Could not verify the result. Refresh before retrying.");}
    });
  }
  return <main className="shell lf-templates rule-library">
    <h1>Rule Library</h1>
    <p>Maintenance and Repairs · HVAC · {current.size} rules · {data.drafts.length} drafts</p>
    <div className="template-workspace">
      <aside aria-label="HVAC rules">
        <input type="search" aria-label="Search rules" placeholder="Search HVAC rules" value={filter} onChange={e=>search(e.target.value)}/>
        {!visible.length&&<p>No matching rules.</p>}
        {visible.map(v=><button key={v.id} disabled={busy} aria-pressed={root===v.assemblyRoot} onClick={()=>{
          if(root===v.assemblyRoot||!mayLeave())return;
          choose(v.assemblyRoot);edit(null);show(false);notify("");
        }}>{title(v.id)}<small>v{v.number} · {v.definition.severity==="block"?"Blocks release":"Review"}
          {data.drafts.some(d=>d.root===v.assemblyRoot)?" · Draft":""}</small></button>)}
      </aside>
      <section className="paper" key={root}>
        <h2>{title(root)}</h2><small>{base.id} · {draft?"Draft saved "+new Date(draft.savedAt).toISOString().slice(0,10):"Published"}</small>
        <fieldset disabled={busy}>
          {review&&draft?<><h3>Review draft against v{base.number}</h3>
            <Summary definition={draft.definition} prior={base.definition}/>
            <p>Approval publishes v{base.number+1} for new leases. Existing leases keep their pinned revisions.</p>
            <div className="rule-buttons"><button className="primary" onClick={()=>submit("approve")}>Approve and publish</button>
              <button onClick={()=>show(false)}>Back to editor</button></div></>:<>
            <Criteria name="Applies when" fields={data.fields} value={value.when} change={when=>patch({when})}/>
            <label>Validation mode<select value={value.require===null?"always":"check"} onChange={e=>patch(e.target.value==="always"?
              {require:null,severity:"review"}:{require:base.definition.require??{present:true}})}>
              <option value="check">Check required conditions</option><option value="always">Always request review when applicable</option>
            </select></label>
            {value.require&&<Criteria name="Requires" fields={data.fields} value={value.require} change={require=>patch({require})}/>}
            <label>Outcome on failure<select disabled={!value.require} value={value.severity} onChange={e=>patch({severity:e.target.value as Definition["severity"]})}>
              <option value="block">Block final assembly</option><option value="review">Flag for review</option></select></label>
            <label>Message<textarea aria-label="Message" rows={3} maxLength={1200} value={value.message} onChange={e=>patch({message:e.target.value})}/></label>
            <div className="rule-buttons">
              <button className="primary" disabled={!dirty||!value.message.trim()} onClick={()=>submit("save")}>Save draft</button>
              {dirty&&<button onClick={()=>edit(null)}>Undo edits</button>}
              {draft&&<><button disabled={dirty} onClick={()=>show(true)}>Review draft</button>
                <button disabled={dirty} onClick={()=>submit("discard")}>Discard draft</button></>}
            </div>
          </>}
        </fieldset>
        <p role="status">{busy?"Working…":status}</p>
        <h3>Publication history</h3>
        {history.map(v=><details key={v.id}><summary>Version {v.number} · {new Date(v.publishedRevision).toISOString().slice(0,10)}
          {v.number===base.number?" · Current":""}</summary>
          <Summary definition={v.definition}/><small>{v.id} · {v.evidence}</small>
          {v.approver&&<small>Approved by {v.approver}</small>}<small>SHA-256 · {v.sha256}</small>
        </details>)}
      </section>
    </div>
  </main>;
}

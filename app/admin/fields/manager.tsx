"use client";
import {protectDraft} from "@/app/draft-guard";

import {useEffect, useState} from "react";
import {elementKinds,answerSources,libraryError,tree,types,type Model,type Group,type Field} from "@/cloud/feedback/library-model.mjs";
import {editClause, type SharedQuestion} from "../actions";
import {readFieldContext,type FieldContext} from "./context";
import {Panels,tabs,type Tab} from "./panels";
import QuestionBrowser from "../questions/browser";
import {Review,position} from "./review";

type Mode = "fields" | "groups";
const equal = (a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const values = (f?:Field) => f?.type==="trueFalse" ? [true,false] : f?.options ?? [];
const option = (v:string|boolean)=> typeof v==="boolean" ? v?"Yes":"No" : v;
function path(groups:Group[],g:Group):string {
  const parent=groups.find(x=>x.id===g.parent);
  return (parent ? path(groups,parent)+" / " : "")+g.label;
}
function swap<T>(list:T[],a:number,b:number){
  const copy=list.slice();
  [copy[a],copy[b]]=[copy[b],copy[a]];
  return copy;
}

export default function Manager({initial, field, group, initialTab, revision}:{
  initial:FieldContext; field?:string; group?:string; initialTab?:string; revision:number;
}){
  const [context,setContext]=useState(initial);
  const {library,questions}=context;
  const [tab,setTab]=useState<Tab>(initialTab && Object.hasOwn(tabs,initialTab)?initialTab as Tab:"definition");
  const [rev,setRev]=useState(revision || (!field && initialTab==="question" ? questions.find(q=>q.draft)?.fieldRevision : 0));
  const [sharedDirty,setSharedDirty]=useState(false);
  const [localDirty,setLocalDirty]=useState(false);
  const [refreshError,setRefreshError]=useState(false);
  const {published,draft}=library;
  const saved=draft?.model ?? published;
  const [model,setModel]=useState(saved);
  const {fields,groups}=model;
  const [mode,setMode]=useState<Mode>(group?"groups":"fields");
  const [selected,select]=useState(group ?? field ?? (initialTab==="question"?questions.find(q=>q.draft)?.id:undefined) ?? "Lessor Type");
  const [query,search]=useState("");

  const [adding,add]=useState(false);
  const [newId,setId]=useState("");
  const [newLabel,setLabel]=useState("");
  const [destination,setDestination]=useState("");
  const [move,setMove]=useState("");
  const [review,setReview]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const editingField=mode==="fields";
  const f=fields.find(x=>x.id===selected) ?? fields[0];
  const g=groups.find(x=>x.id===selected) ?? groups[0];
  const home=(id:string)=>groups.find(x=>x.fields.includes(id))!;
  const revisions=library.versions.filter(v=>v.id===f.id);
  const current=revisions[0];
  const rows:SharedQuestion[]=[...questions,...fields.filter(x=>!questions.some(q=>q.id===x.id)).map(x=>({
    ...x,fieldRevision:0,uses:[],draft:null,history:[{label:x.id,help:"",revision:0,publishedAt:""}]
  }))];
  const row=rows.find(q=>q.id===f.id&&q.fieldRevision===rev) ?? rows.find(q=>q.id===f.id)!;
  const historical=!!current && row.fieldRevision!==current.revision;
  const dirty=!equal(model,saved);
  const panelDirty=sharedDirty||localDirty;
  const modified=dirty||panelDirty||(adding&&!!(newId||newLabel));
  const changed=!equal(model,published);
  const stale=draft && draft.base!==library.fingerprint;
  const problem=libraryError(model,published);
  const parent=groups.find(x=>x.id===g.parent);
  const siblings=groups.filter(x=>x.parent===g.parent);
  const trigger=fields.find(x=>x.id===g.condition);
  const ordered=tree(groups);
  const sorted=fields.slice().sort((a,b)=>a.id.localeCompare(b.id));
  const matches=(...items:string[])=>items.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const filtered=ordered.filter(x=>matches(x.id,path(groups,x),...x.fields));
  useEffect(()=>{
    if(!modified) return;
    function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true;}
    return protectDraft(warn);
  },[modified]);

  async function sync(nextRows?:SharedQuestion[],publishedChange=false) {
    if(nextRows) setContext(old=>({...old,questions:nextRows}));
    if(!publishedChange)return;
    try{
      const fresh=await readFieldContext();
      if(!fresh)throw Error();
      // Never replace another tab's draft token under pending layout edits.
      if(!review) {
        if(fresh.library.draft?.token!==library.draft?.token || fresh.library.layout!==library.layout) {
          setRefreshError(true);
          return;
        }
      }
      setContext(fresh);
    }catch{setRefreshError(true);}
  }
  function url(id:string, view:Tab, version:number){
    const params=new URLSearchParams({field:id,tab:view});
    if(version)params.set("rev",String(version));
    history.replaceState(null,"","/admin/fields?"+params);
  }
  function choose(next:Mode,id:string,version=0,created=false){
    if(busy)return;
    if(next===mode && id===selected && !review && !adding && (next==="groups" || (version||current?.revision||0)===row.fieldRevision))return;
    if(adding && !created && (newId||newLabel) && !confirm("Leave without adding this item?"))return;
    if(panelDirty && !confirm("Leave this element and lose unsaved question or clause edits?"))return;
    setSharedDirty(false);setLocalDirty(false);
    const view=next==="fields" && next===mode && !adding && !review ? tab : "definition";
    setTab(view);setRev(version);
    if(next!==mode)search("");
    setMode(next);select(id);setReview(false);add(false);setMove("");setError("");setNotice("");
    if(next==="fields")url(id,view,version);
    else history.replaceState(null,"","/admin/fields?"+new URLSearchParams({group:id}));
  }
  function update(next:Model){
    setModel(next);setError("");setNotice("");
  }
  function patchGroup(change:Partial<Group>){
    const next=groups.map(x=>x.id===g.id?{...g,...change}:x);
    update({...model,groups:tree(next)});
  }
  function patchField(change:Partial<Field>){
    update({...model,fields:fields.map(x=>x.id===f.id?{...x,...change}:x)});
  }
  function transfer(id:string,to:string){
    const collection=fields.find(x=>x.id===id)?.type==="dialog";
    if(collection && groups.find(x=>x.id===to)?.repeat){
      setError("This group already has a repeat collection.");return;
    }
    update({...model,groups:groups.map(x=>x.id===to?
      {...x,fields:[...x.fields,id],...(collection?{repeatable:true,repeat:id}:{})}:
      x.fields.includes(id)?{...x,fields:x.fields.filter(k=>k!==id),...(x.repeat===id?{repeat:null,repeatable:false}:{})}:x)});
    setMove("");
  }
  function begin(){
    if(busy||panelDirty)return;
    setId("");setLabel("");setDestination(editingField?home(f.id).id:"");add(true);setError("");setNotice("");setReview(false);
  }
  function create(){
    const id=newId.trim();
    if(!id || (editingField?fields:groups).some(x=>x.id.toLowerCase()===id.toLowerCase()) ||
      !(editingField?/^[a-zA-Z0-9][^{}«»]*$/:/^[a-z0-9][a-z0-9.-]*$/).test(id) ||
      Object.hasOwn(Object.prototype,id) || /hotdocs/i.test(id)){
      setError("Enter a unique, valid ID.");return;
    }
    if(editingField){
      update({fields:[...fields,{id,type:"text",options:[]}],groups:groups.map(x=>
        x.id===destination?{...x,fields:[...x.fields,id]}:x)});
    }else{
      if(!newLabel.trim()){setError("Enter a group name.");return;}
      update({fields,groups:tree([...groups,{id,label:newLabel.trim(),fields:[],repeat:null,repeatable:false,
        parent:destination||null,condition:null,expected:null}])});
    }
    search("");choose(mode,id,0,true);
  }
  async function submit(action:"saveFields"|"approveFields"|"discardFields"){
    if(busy || (action==="approveFields"&&(!review||dirty||!draft||stale))) return;
    if(action==="discardFields"&&!confirm("Discard the entire private library draft and unsaved edits?"))return;
    setBusy(true);setError("");setNotice("");
    try{
      const res=await editClause({action,model,base:library.fingerprint,token:draft?.token??null});
      if("error" in res){setError(res.error);return;}
      if(!("fields" in res.data))throw Error();
      const next=res.data.fields;
      setContext(old=>({...old,library:next}));setModel(next.draft?.model??next.published);setReview(false);setMove("");
      if(action==="approveFields"){
        setRev(0);if(editingField)url(f.id,"definition",0);
        await sync(undefined,true);
      }
      setNotice(action==="saveFields"?"Private draft saved.":action==="approveFields"?"Published "+next.layout+".":"Draft discarded.");
    }catch{setError("Could not confirm the result. Refresh to check the saved library.");}
    finally{setBusy(false);}
  }
  const groupOptions=ordered.map(x=><option key={x.id} value={x.id}>{path(groups,x)}</option>);
  const kind=editingField?"element":"group";
  const newItem=editingField?"New element":"New group";
  const previous=published.fields.find(x=>x.id===f.id);
  return <>
    <main className="shell admin-shell field-admin shared-library">
      <aside>
        <h1>Transaction Element Library</h1>
        <div className="editor-filters">
          <button aria-pressed={editingField} onClick={()=>choose("fields",f.id)}>Elements {fields.length}</button>
          <button aria-pressed={!editingField} onClick={()=>choose("groups",editingField?home(f.id).id:g.id)}>Groups {groups.length}</button>
        </div>
        <button className="outline new-item" disabled={busy||panelDirty||adding} onClick={begin}>+ {newItem}</button>
        {editingField?<QuestionBrowser elements={fields} rows={rows} groups={groups} selected={row}
          choose={q=>{if(q!==row||review||adding)choose("fields",q.id,q.fieldRevision);}} busy={busy}
          edited={fields.filter(x=>!equal(x,published.fields.find(y=>y.id===x.id))).map(x=>x.id)}
          openGroup={id=>choose("groups",id)}/> : <>
          <input type="search" value={query} aria-label="Find a group" placeholder="Find a group or element" onChange={e=>search(e.target.value)}/>
          <nav aria-label="Element groups">{filtered.map(x=>{
            const original=published.groups.find(v=>v.id===x.id);
            return <button key={x.id} disabled={busy} aria-current={x.id===g.id&&!adding&&!review?"page":undefined}
              style={{paddingLeft:12+Math.min(4,path(groups,x).split(" / ").length-1)*12}}
              onClick={()=>choose("groups",x.id)}>
              <small>{x.fields.length} elements{x.repeatable?" - Repeats":""}</small>
              {x.label}{!original?<em>New</em>:!equal(x,original)&&<em>Edited</em>}
            </button>;
          })}{!filtered.length&&<p>No matches.</p>}</nav>
        </>}
      </aside>
      <section className="editor-main">
        <div className="reader-tools"><span>Layout {library.layout}</span><span>{dirty?"Layout edits":draft?"Layout draft":"Published layout"}</span></div>
        {refreshError&&<p role="alert">Publication succeeded. Reload before further edits to see the current versions.</p>}
        <h2>{adding?newItem:review?"Elements and groups":editingField?f.id:g.label}</h2>
        {!adding&&!review&&editingField&&current?.subjects?.map(s=>
          <small key={s.topicId}>{s.family} · {s.topic}</small>)}
        {editingField&&!adding&&!review&&<>
          <p className="group-path">{path(groups,home(f.id))} {row.fieldRevision?" / Element v"+row.fieldRevision:" / New element"}</p>
          <div className="edit-tabs" role="group" aria-label="Element editor">
            {(Object.keys(tabs) as Tab[]).map(t=><button key={t} aria-pressed={tab===t} disabled={busy} aria-label={tabs[t]}
              onClick={()=>{setTab(t);url(f.id,t,row.fieldRevision);}}>{tabs[t]}
              {t==="question"&&(sharedDirty||row.draft)?<em>{sharedDirty?"Edited":"Draft"}</em>:null}
              {t==="visibility"&&localDirty?<em>Edited</em>:null}
            </button>)}
          </div>
        </>}
        {editingField&&!adding&&row.fieldRevision>0&&<div hidden={review||tab==="definition"}>
          <Panels key={JSON.stringify([row.id,row.fieldRevision])} row={row} context={context} tab={tab}
            group={published.groups.find(x=>x.fields.includes(row.id))!} busy={busy} clauseDirty={localDirty}
            onBusy={setBusy} onShared={setSharedDirty} onLocal={setLocalDirty}
            onDrafts={drafts=>setContext(c=>({...c,registry:{...c.registry,drafts}}))}
            update={sync} editGroup={x=>choose("groups",x.id)}/>
        </div>}
        {editingField&&!adding&&!review&&tab!=="definition"&&!row.fieldRevision&&<p className="scope-note">
          Publish this new element from Definition to create its question and version history.</p>}
        {historical&&editingField&&!adding&&!review&&tab==="definition"&&<div className="paper editor-paper">
          <h3>Historical definition / Element v{row.fieldRevision}</h3>
          <p>{types[row.type]}</p><p>{row.options.join(", ")}</p>
          <button className="outline" disabled={busy} onClick={()=>choose("fields",f.id)}>Open latest definition</button>
        </div>}
        <div hidden={editingField&&!review&&!adding&&(tab!=="definition"||historical)}>
        <div className="paper editor-paper">
          {review?<Review library={library} model={model}/>:adding?
            <fieldset disabled={busy} className="question-form">
              <label>{editingField?"Element ID":"Group ID"}<input value={newId} maxLength={120}
                placeholder={editingField?"Example: Building name":"Example: premises.building"} onChange={e=>setId(e.target.value)}/></label>
              <small>IDs are permanent after publication.{!editingField&&" Use lowercase letters, numbers, periods and hyphens."}</small>
              {!editingField&&<label>Group name<input maxLength={160} value={newLabel} onChange={e=>setLabel(e.target.value)}/></label>}
              <label>{editingField?"Assign to group":"Parent group"}<select value={destination} onChange={e=>setDestination(e.target.value)}>
                {!editingField&&<option value="">Top level</option>}{groupOptions}</select></label>
              <div className="editor-actions"><button onClick={()=>{add(false);setError("");}}>Cancel</button>
                <button className="primary" onClick={create}>Add {kind}</button></div>
            </fieldset>:editingField?
            <fieldset className="question-form" disabled={busy}>
              <div className="field-pair">
                <label>Classification<select value={f.elementKind??""} onChange={e=>patchField({elementKind:e.target.value as Field["elementKind"]})}>
                  <option disabled value="">Choose classification</option>
                  {Object.entries(elementKinds).map(([value,label])=><option key={value} value={value}>{label}</option>)}
                </select></label>
                <small>{f.elementKind==="fact"?"Describes a party, property or circumstance.":f.elementKind==="dealTerm"?
                  "Records an agreed value or an election among permitted choices.":f.elementKind==="derived"?
                  "Follows from other values. Classification alone does not calculate the answer.":"Classify this element before saving."}</small>
              </div>
              <div className="field-pair">
                <label>Data type<select value={f.type} onChange={e=>{
                  const type=e.target.value;
                  const next=groups.map(x=>!x.fields.includes(f.id)?x:{...x,...(type==="dialog"&&!x.repeat?
                    {repeat:f.id,repeatable:true}:x.repeat===f.id?{repeat:null,repeatable:false}:{})});
                  update({groups:next,fields:fields.map(x=>x!==f?x:{...f,type,options:type==="multipleChoice"?previous?.options??[]:[]})});
                }}>{Object.entries(types).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
                <label>Element group<select value={home(f.id).id} onChange={e=>transfer(f.id,e.target.value)}>{groupOptions}</select></label>
              </div>
              <label>Answer source
                <select value={f.answerSource ?? "manual"} onChange={e=>{
                  const next={...f};
                  if (e.target.value==="manual") delete next.answerSource;
                  else next.answerSource=e.target.value as Field["answerSource"];
                  update({...model,fields:fields.map(item=>item===f?next:item)});
                }}>
                  {Object.entries(answerSources).map(([value,label])=><option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <small>{f.answerSource==="calculated" ? "Prefer a verified calculation."
                : f.answerSource==="profile" ? "Prefer a saved person or organization profile."
                : f.answerSource==="ai" ? "Prefer a value extracted from a document and confirmed by the drafter."
                : "Use a value entered by the drafter."} This preference does not fill answers or change visibility.</small>
              {f.inclusion==="never"&&!f.answerSource&&<p className="scope-note">Manual entry is hidden. Leave this element blank or supply the answer outside the interview.</p>}
              <label>Interview inclusion
                <select value={f.inclusion ?? "automatic"} onChange={e=>{
                  const next={...f};
                  if (e.target.value==="automatic") delete next.inclusion;
                  else next.inclusion=e.target.value as Field["inclusion"];
                  update({...model,fields:fields.map(item=>item===f?next:item)});
                }}>
                  <option value="automatic">Automatic</option>
                  <option value="always">Always</option>
                  <option value="never">Never</option>
                </select>
              </label>
              <small>{f.inclusion==="never"
                ? "Skip this question. Supply any required value separately. Dependent questions may stay hidden."
                : f.inclusion==="always"
                  ? "Ask even without a linked clause. Group and clause visibility rules still apply."
                  : "Ask when at least one approved clause uses this element and its visibility rules match."}
                {f.type==="dialog" && " This controls the entire repeating group, including nested records."}</small>
              {previous && previous.inclusion!==f.inclusion && <p className="scope-note">Inclusion changes apply to new interviews after layout approval. Saved interviews keep their settings.</p>}
              {f.type==="multipleChoice"&&<label>Answer choices · one per line<textarea rows={Math.min(10,Math.max(4,f.options.length))}
                value={f.options.join("\n")} onChange={e=>patchField({options:e.target.value.split("\n")})}/></label>}
              <button className="field-link" onClick={()=>choose("groups",home(f.id).id)}>Open {home(f.id).label} →</button>
              {previous&&(previous.type!==f.type||!equal(previous.options,f.options))&&<p className="scope-note">Publishing creates a new element revision for the layout. Existing clauses keep v{current.revision}.</p>}
              {!current&&<p className="muted">Publish to create this element and its shared question.</p>}
              {!previous&&<button className="field-link" onClick={()=>{
                update({fields:fields.filter(x=>x!==f),groups:groups.map(x=>({...x,fields:x.fields.filter(k=>k!==f.id),
                  ...(x.repeat===f.id?{repeat:null,repeatable:false}:{})}))});choose("groups",home(f.id).id);
              }}>Remove new element</button>}
            </fieldset>:
            <fieldset className="question-form" disabled={busy}>
              <code>{g.id}</code>
              <label>Group name<input maxLength={160} value={g.label} onChange={e=>patchGroup({label:e.target.value})}/></label>
              <div className="field-pair">
                <label>Parent group<select value={g.parent??""} onChange={e=>patchGroup({parent:e.target.value||null,condition:null,expected:null})}>
                  <option value="">Top level</option>{ordered.filter(x=>x!==g&&!tree(groups,g.id).includes(x)).map(x=>
                    <option key={x.id} value={x.id}>{path(groups,x)}</option>)}</select></label>
                <label>Position in parent<select value={position(groups,g)} onChange={e=>{
                  const list=groups.filter(x=>x!==g);
                  const index=Number(e.target.value)-1;
                  const target=siblings[index];
                  list.splice(list.indexOf(target)+(index>siblings.indexOf(g)?1:0),0,g);
                  update({...model,groups:tree(list)});
                }}>{siblings.map((x,i)=><option key={x.id} value={i+1}>{i+1}</option>)}</select></label>
              </div>
              {parent&&<div className="field-pair"><label>Show when<select value={g.condition??""} onChange={e=>{
                const id=e.target.value;
                patchGroup({condition:id||null,expected:values(fields.find(x=>x.id===id))[0]??null});
              }}><option value="">Always</option>
                {g.condition&&(!parent.fields.includes(g.condition)||!values(trigger).length)&&<option disabled value={g.condition}>Choose a valid element</option>}
                {parent.fields.filter(id=>values(fields.find(x=>x.id===id)).length>0).map(id=>
                <option key={id}>{id}</option>)}</select></label>
                {g.condition&&<label>Answer<select value={option(g.expected??"")} onChange={e=>patchGroup({expected:values(trigger).find(v=>option(v)===e.target.value)??null})}>
                  {!values(trigger).some(v=>v===g.expected)&&<option value={option(g.expected??"")} disabled>Choose a valid answer</option>}
                  {values(trigger).map((v,i)=><option key={i}>{option(v)}</option>)}</select></label>}</div>}
              <label>Repeat collection<select value={g.repeat??(g.repeatable?"_reserved":"")} onChange={e=>{
                const v=e.target.value;patchGroup({repeat:v==="_reserved"?null:v||null,repeatable:!!v});
              }}><option value="">Single record</option>{!g.fields.length&&<option value="_reserved">Reserved for repeated records</option>}
                {g.fields.filter(id=>fields.find(x=>x.id===id)?.type==="dialog").map(id=><option key={id}>{id}</option>)}</select></label>
              <small>Use an element of type Repeat collection to keep each record separate.</small>
              <h3>Elements in this group · {g.fields.length}</h3>
              <div>{g.fields.map((id,i)=><div key={id} className="member-row">
                <button onClick={()=>choose("fields",id)}>{id}</button>
                {[-1,1].map(d=><button key={d} aria-label={"Move "+id+(d<0?" up":" down")} disabled={!g.fields[i+d]}
                  onClick={()=>patchGroup({fields:swap(g.fields,i,i+d)})}>{d<0?"↑":"↓"}</button>)}
              </div>)}</div>
              <div className="transfer"><select aria-label="Move element into group" value={move} onChange={e=>setMove(e.target.value)}>
                <option value="">Choose an element to move here</option>
                {sorted.filter(x=>!g.fields.includes(x.id)).map(x=><option key={x.id} value={x.id}>{x.id} · {home(x.id).label}</option>)}
              </select><button disabled={!move} onClick={()=>transfer(move,g.id)}>Move here</button></div>
              <button className="field-link" onClick={()=>{choose("fields",f.id);add(true);setDestination(g.id);setId("");}}>+ New element in this group</button>
              {groups.filter(x=>x.parent===g.id).map(x=><button key={x.id} className="field-link" onClick={()=>choose("groups",x.id)}>Open subgroup · {x.label} →</button>)}
              {!g.fields.length&&!groups.some(x=>x.parent===g.id)&&<button className="field-link" onClick={()=>{
                const rest=groups.filter(x=>x!==g);update({...model,groups:rest});choose("groups",g.parent??rest[0].id);
              }}>Remove empty group from layout</button>}
            </fieldset>}
          {draft&&!review&&!adding&&<small className="muted">One private draft covers all elements and groups. Last saved {new Date(draft.saved).toISOString().slice(0,16).replace("T"," ")} UTC.</small>}
          {panelDirty&&<p className="muted">Save question and clause edits before reviewing the layout.</p>}
          {problem&&!adding&&<p role="alert">{problem}</p>}
          {stale&&<p role="alert">The published library changed. Save again and review the current references.</p>}
          {error&&<p role="alert">{error}</p>}
          <div role="status">{busy?"Saving…":notice}</div>
          {!adding&&<div className="editor-actions">
            {review?<><button className="outline" disabled={busy} onClick={()=>setReview(false)}>Back to editing</button>
              <button className="primary" disabled={busy||modified||!!stale} onClick={()=>submit("approveFields")}>Approve and publish</button></>:
            <>{draft&&<button className="discard" disabled={busy} onClick={()=>submit("discardFields")}>Discard draft</button>}
              {dirty&&<button className="outline" disabled={busy} onClick={()=>{if(confirm("Reset all unsaved library changes?")){setModel(saved);setError("");setMove("");}}}>Reset edits</button>}
              <button className="primary" disabled={busy||!!problem||!changed||(!dirty&&!stale)} onClick={()=>submit("saveFields")}>Save draft</button>
              {draft&&<button className="primary" disabled={busy||modified||!!stale} onClick={()=>{setReview(true);setNotice("");}}>Review changes</button>}</>}
          </div>}
        </div>
        </div>
        <details className="editor-history"><summary>Layout history</summary>
          {library.history.map(h=><p key={h.layout}>{h.layout}{editingField&&h.kinds?.[f.id]?" / "+elementKinds[h.kinds[f.id]]:""} · {new Date(h.published).toISOString().slice(0,10)}</p>)}
          <p>lease@1 · Original layout</p>
        </details>
      </section>
    </main>
  </>;
}

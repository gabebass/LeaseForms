import { useState } from "react";
import { types, type Group } from "@/cloud/feedback/library-model.mjs";
import type { Registry, SharedQuestion } from "../actions";
import type { FieldContext } from "./context";
import Editor from "../editor";
import { SharedEditor } from "../questions/library";

export const tabs = {definition:"Definition",question:"Question",visibility:"Visibility",history:"Usage & History"};
export type Tab = keyof typeof tabs;
const date = (t:string) => new Date(t).toISOString().slice(0,10);

export function Panels({ context, row, tab, group, busy, clauseDirty, onBusy, onShared, onLocal, onDrafts, update, editGroup }: {
  context:FieldContext; row:SharedQuestion; tab:Tab; group:Group; busy:boolean; clauseDirty:boolean;
  onBusy:(b:boolean)=>void; onShared:(b:boolean)=>void; onLocal:(b:boolean)=>void;
  onDrafts:(drafts:Registry["drafts"])=>void;
  update:(questions?:SharedQuestion[], published?:boolean)=>Promise<void>; editGroup:(g:Group)=>void;
}) {
  const { catalog, registry } = context;
  const [local,setLocal] = useState(false);
  const [target,setTarget] = useState("");
  const [notice,setNotice] = useState("");
  const uses = catalog.flatMap(g => g.versions.flatMap(v => {
    const field = Object.entries(v.hotdocs?.shared ?? {}).find(([,q]) =>
      q.fieldId === row.id && q.fieldRevision === row.fieldRevision)?.[0];
    return field ? [{g,v,field}] : [];
  }));
  const draftFor = (id:string) => registry.drafts.find(d => d.baseId === id);
  const active = uses.find(u=>u.v.id===target) ?? uses.find(u=>draftFor(u.v.id)) ?? uses[0];
  const conflict = active?.g.versions.find(v=>v.id!==active.v.id && draftFor(v.id));
  const visibility = tab==="visibility";
  const showClause = visibility || (tab==="question" && local);
  const dependents = Object.entries(active?.v.hotdocs?.visibility.when ?? {})
    .filter(([,paths])=>paths.some(path=>Object.hasOwn(path,active.field)))
    .map(([id])=>active.v.hotdocs?.shared?.[id]?.fieldId ?? id);
  const ancestry:Group[] = [];
  for (let item:Group|undefined=group; item; item=context.library.published.groups.find(g=>g.id===item?.parent))
    ancestry.unshift(item);

  return <>
    {tab==="question" && <div className="editor-filters" role="group" aria-label="Question scope">
      <button aria-pressed={!local} disabled={busy} onClick={()=>setLocal(false)}>Shared question</button>
      <button aria-pressed={local} disabled={busy} onClick={()=>setLocal(true)}>Clause overrides</button>
    </div>}
    <div hidden={tab!=="question" || local}>
      <SharedEditor row={row} onDirty={onShared} onBusy={onBusy} updated={update}/>
    </div>
    {visibility && <div className="paper editor-paper">
      <h3>Group visibility · {context.library.layout}</h3>
      <p className="muted">The interview applies each published condition within its parent record.</p>
      {ancestry.map(g=><div className="scope-note" key={g.id}>
        <strong>{g.label}</strong>{g.repeatable && " · Repeats"}
        <p>{g.condition ? g.condition+" is "+(typeof g.expected==="boolean" ? (g.expected?"Yes":"No") : g.expected) :
          g.parent ? "Whenever the parent appears" : "Always"}</p>
        <button className="outline" disabled={busy} onClick={()=>editGroup(g)}>Edit group</button>
      </div>)}
    </div>}
    <div hidden={!showClause} className="clause-scope">
      <h3>{visibility?"Clause visibility":"Clause-specific question"}</h3>
      {!active ? <p className="muted">No clause uses this element revision.</p> : <>
        <label>Clause version<select value={active.v.id} disabled={busy} onChange={e=>{
          if (clauseDirty && !confirm("Discard unsaved clause edits and switch versions?")) return;
          onLocal(false); setTarget(e.target.value); setNotice("");
        }}>{uses.map(({g,v,field})=><option value={v.id} key={v.id}>{g.title} · v{v.number}
          {v.hotdocs?.visibility.prompts?.[field]?" · Override":""}{draftFor(v.id)?" · Draft":""}</option>)}</select></label>
        {visibility && dependents.length>0 && <p className="scope-note">This answer controls {dependents.join(", ")}.</p>}
        <p className="muted">Changes here share the clause draft. Approval publishes the entire reviewed clause version.</p>
        {notice && <p role="status">{notice}</p>}
        {conflict ? <p className="scope-note">This clause has a draft based on {conflict.id}. <a className="inline"
          href={"/admin?"+new URLSearchParams({clause:active.g.slug,v:conflict.number})}>Open that draft</a></p> :
          <Editor key={active.v.id} groups={[active.g]} name="" selected={active.v.id} initial={registry}
            focus={{field:active.field,visibility,onDirty:onLocal,onBusy,onDrafts,published:async id=>{
              await update(undefined,true); setTarget(id); onLocal(false); setNotice("Published "+id+".");
            }}}/>}
      </>}
    </div>
    {tab==="history" && <div className="paper editor-paper">
      <h3>Element revisions</h3>
      {context.library.versions.filter(v=>v.id===row.id).map(v=><details key={v.revision} open={v.revision===row.fieldRevision}>
        <summary>Element v{v.revision} · {types[v.type]} · {v.uses.length} uses</summary>
        {!!v.options.length && <p>{v.options.join(" · ")}</p>}
        {v.uses.map(id=><code className="field-use" key={id}>{id}</code>)}
      </details>)}
      <h3>Question history · Element v{row.fieldRevision}</h3>
      {row.history.map(h=><section key={h.revision}><strong>v{h.revision} · {h.revision===1?"Initial field label":"Owner approved"} · {date(h.publishedAt)}</strong>
        <p>{h.label}</p>{h.help&&<p className="muted">{h.help}</p>}</section>)}
      <h3>Clause references · Element v{row.fieldRevision}</h3>
      {!uses.length && <p>No clause references.</p>}
      {uses.map(({g,v,field})=>{
        const record=registry.history.find(h=>h.id===v.id);
        return <section key={v.id}><a className="inline" href={"/"+g.slug+"?v="+encodeURIComponent(v.number)}>{g.title} · v{v.number}</a>
          <p>{v.hotdocs?.visibility.prompts?.[field]?"Clause override":"Shared question"} · {record?"Approved "+date(record.approvedAt)+" from "+record.baseId:v.status}</p>
        </section>;
      })}
    </div>}
  </>;
}

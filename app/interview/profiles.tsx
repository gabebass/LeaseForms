"use client";
import {useState} from "react";
import type {Interview,Answers} from "@/standard/interview.mjs";
import type {Ledger} from "@/standard/intake";
import {address,capture,display,equipment,preferences,roleLabel,applyProfile,type Book,type Profile,type Saved,type Selection} from "@/standard/profiles";
import {listProfiles,removeProfile,storeProfile,useProfileOnLease} from "./profile-actions";

type Lease={id:string;revision:string;answers:Answers;intake:Ledger;locked:boolean;working:(busy:boolean)=>void;
  applied:(data:{answers:Answers;intake:Ledger;revision:string})=>void};

function BookEditor({book,change,spec,lease}:{book:Book;change:(v:Book)=>void;spec:Interview;lease?:Lease}){
  const options=preferences(spec);
  const [field,choose]=useState("");
  const pending=Array.from(options).filter(([k])=>!Object.hasOwn(book.values,k));
  const set=(k:string,v?:string|boolean)=>{
    const values={...book.values};
    if(v===undefined)delete values[k];else values[k]=v;
    change({...book,values});
  };
  return <>
    <div className="deal-grid">
      <label>Playbook name<input required maxLength={120} value={book.name} placeholder="Retail center defaults" onChange={e=>change({...book,name:e.target.value})}/></label>
      <label>Property or property type<input maxLength={500} value={book.property} placeholder="Market Square · Retail" onChange={e=>change({...book,property:e.target.value})}/></label>
    </div>
    <label>Negotiating guidance<textarea rows={3} maxLength={5000} value={book.notes} placeholder="Fallback positions and points needing approval" onChange={e=>change({...book,notes:e.target.value})}/></label>
    <small>Guidance stays in the lease as a private review note. Only selected preferences populate answers.</small>
    {Object.entries(book.values).map(([key,v])=>{
      const option=options.get(key);
      return <div className="pb-line" key={key}>
        <label>{key}{option?.choices.length?<select required value={display(v)} onChange={e=>set(key,option.boolean?e.target.value==="Yes":e.target.value)}>
          <option value="">Choose</option>{option.choices.map(x=><option key={x}>{x}</option>)}</select>:
          <input required maxLength={2000} value={display(v)} onChange={e=>set(key,e.target.value)}/>}</label>
        <button type="button" className="inline" onClick={()=>set(key)}>Remove preference</button>
      </div>;
    })}
    <div className="pb-line">
      <label>Add a preference<select value={field} onChange={e=>choose(e.target.value)}>
        <option value="">Select a lease field</option>{pending.map(([key,o])=><option key={key} value={key}>{o.group} · {key}</option>)}
      </select></label>
      <button type="button" className="outline" disabled={!field||!options.has(field)||Object.hasOwn(book.values,field)}
        onClick={()=>{
          const value=equipment.includes(field)?lease?.intake.decisions[field]:lease?.answers[field];
          set(field,typeof value==="string"||typeof value==="boolean"?value:"");choose("");
        }}>Add preference</button>
    </div>
    {lease&&<small>Adding a field copies its current lease value when available. Check it before saving.</small>}
  </>;
}

function Editor({initial,spec,lease,save,cancel}:{initial:Profile;spec:Interview;lease?:Lease;save:(p:Profile)=>void;cancel:()=>void}){
  const [p,edit]=useState(initial);
  const choices=(key:string)=>spec.groups.flatMap(g=>g.fields).find(f=>f.id===p.role+" "+key)?.options??[];
  const [error,fail]=useState("");
  const patch=(values:Partial<Profile>)=>edit({...p,...values});
  return <form onSubmit={e=>{
    e.preventDefault();
    if(!p.name.trim()||p.signers.some(s=>!s.name.trim()))return fail("Enter the party and signer names.");
    if(p.books.some(b=>!b.name.trim()||Object.values(b.values).some(v=>typeof v==="string"&&!v.trim()))||
      new Set(p.books.map(b=>b.name.trim().toLowerCase())).size!==p.books.length)return fail("Give each playbook a different name and complete its preferences.");
    fail("");save({...p,name:p.name.trim()});
  }}>
    <h3>{roleLabel[p.role]} profile</h3>
    <div className="deal-grid">
      <label>Legal name<input required maxLength={200} value={p.name} onChange={e=>patch({name:e.target.value})}/></label>
      <label>Party type<select value={p.kind} onChange={e=>{
        const kind=e.target.value;
        if((p.entity||p.signers.length)&&kind!=="Entity"&&!confirm("Remove entity and signer details from this edit?"))return;
        patch({kind,...(kind!=="Entity"?{entity:"",signers:[]}:{} )});
      }}><option value="">Unspecified</option><option>Individual</option><option>Entity</option></select></label>
      {p.role==="Lessee"&&<label>Healthcare provider<select value={p.provider===undefined?"":display(p.provider)} onChange={e=>patch({provider:e.target.value?e.target.value==="Yes":undefined})}>
        <option value="">Unspecified</option><option>Yes</option><option>No</option></select></label>}
      {p.kind==="Entity"&&<label>Entity description<input maxLength={2000} value={p.entity} onChange={e=>patch({entity:e.target.value})}/></label>}
    </div>
    <h3>Notice address</h3>
    <div className="deal-grid">{address.map((key,i)=><label key={key}>{["Street address","Suite or unit","City","State","ZIP code"][i]}
      {choices(key).length?<select value={p.address[i]} onChange={e=>patch({address:p.address.map((x,j)=>i===j?e.target.value:x)})}>
        <option value="">Unspecified</option>{choices(key).map(x=><option key={x}>{x}</option>)}</select>:
        <input maxLength={500} value={p.address[i]} onChange={e=>patch({address:p.address.map((x,j)=>i===j?e.target.value:x)})}/>}</label>)}</div>
    {p.kind==="Entity"&&<>
      <h3>Authorized signers</h3>
      {p.signers.map((s,i)=><div className="pb-line" key={i}>
        {(["name","title"] as const).map(k=><label key={k}>Signer {k}<input required={k==="name"} maxLength={500} value={s[k]} onChange={e=>patch({signers:p.signers.map((x,j)=>j===i?{...s,[k]:e.target.value}:x)})}/></label>)}
        <button className="inline" type="button" onClick={()=>patch({signers:p.signers.filter((_,j)=>j!==i)})}>Remove signer</button>
      </div>)}
      <button className="outline" type="button" disabled={p.signers.length>=50} onClick={()=>patch({signers:[...p.signers,{name:"",title:""}]})}>Add signer</button>
    </>}
    <h3>Playbooks · {p.books.length}</h3>
    {p.books.map((b,i)=><section className="pb-book" key={i}>
      <BookEditor book={b} spec={spec} lease={lease} change={book=>patch({books:p.books.map((x,j)=>j===i?book:x)})}/>
      <button type="button" className="inline" onClick={()=>{if(confirm("Remove this playbook from the profile?"))patch({books:p.books.filter((_,j)=>i!==j)});}}>Remove playbook</button>
    </section>)}
    <button type="button" className="outline" disabled={p.books.length>=50} onClick={()=>patch({books:[...p.books,{name:"",property:"",notes:"",values:{}}]})}>Add playbook</button>
    {error&&<p role="alert">{error}</p>}
    <div className="pb-line"><button className="primary">Save profile</button><button className="outline" type="button" onClick={cancel}>Cancel</button></div>
  </form>;
}

function Review({saved,spec,lease,apply}:{saved:Saved;spec:Interview;lease:Lease;apply:(choice:Selection)=>void}){
  const p=saved.profile;
  const [index,pick]=useState(-1);
  const [keys,select]=useState<string[]>([]);
  const [party,include]=useState(true);
  const book=p.books[index];
  const choice={party,book:index,fields:keys};
  const current=(key:string)=>equipment.includes(key)?lease.intake.decisions[key]:lease.answers[key];
  let preview,error;
  try{preview=applyProfile(spec,lease.answers,lease.intake,saved,choice);}
  catch(e){error=e instanceof Error?e.message:"Check the saved profile.";}
  return <section className="pb-book">
    <h3>Review for this document</h3>
    <label><input type="checkbox" checked={party} onChange={e=>include(e.target.checked)}/> Add {p.name} or fill missing details for a matching legal name</label>
    <label>Playbook<select value={index} onChange={e=>{pick(Number(e.target.value));select([]);}}>
      <option value={-1}>Profile only</option>{p.books.map((b,i)=><option key={i} value={i}>{b.name} · {b.property}</option>)}
    </select></label>
    {book&&<>
      <p className="pb-notes">{book.notes}</p>
      <p>Select preferences to apply. Checked values replace existing answers. Unchecked values stay unchanged.</p>
      {Object.entries(book.values).map(([key,v])=>{
        const old=current(key);
        return <label key={key}><input type="checkbox" checked={keys.includes(key)} onChange={e=>select(e.target.checked?[...keys,key]:keys.filter(k=>k!==key))}/> {key} · {old===undefined?"Unanswered":String(typeof old==="boolean"?display(old):old)} → <strong>{display(v)}</strong></label>;
      })}
    </>}
    {preview?.kept.length?<p>Unchanged or skipped · {preview.kept.join(", ")}</p>:null}
    {preview&&<p>Fields to save · {preview.source.fields.join(", ")||"Playbook reference only"}</p>}
    {error&&<p role="alert">{error}</p>}
    <button className="primary" disabled={!preview||lease.locked} onClick={()=>apply(choice)}>Confirm and apply</button>
  </section>;
}

export default function Profiles({spec,lease,initial}:{spec:Interview;lease?:Lease;initial?:Saved[]}){
  const [rows,set]=useState(initial);
  const [busy,wait]=useState(false);
  const [message,tell]=useState("");
  const [selected,choose]=useState("");
  const [edit,start]=useState<{profile:Profile;row?:Saved}>();
  const [query,search]=useState("");
  const saved=rows?.find(r=>r.id===selected);
  async function run(action:()=>Promise<void>){
    if(busy)return;
    wait(true);tell("");
    try{await action();}
    catch{tell("Could not confirm the change. Check the profile and refresh the list before retrying.");}
    finally{wait(false);}
  }
  const refresh=()=>run(async()=>{set(await listProfiles());choose("");});
  const records=(["Lessor","Lessee"] as const).flatMap(role=>((lease?.answers[role+"s"]??[]) as Answers[])
    .map(row=>capture(role,row)).filter(p=>p.name));
  const matches=rows?.filter(({profile:p})=>[p.name,roleLabel[p.role],...p.books.map(b=>b.name+" "+b.property)]
    .join(" ").toLowerCase().includes(query.toLowerCase()))??[];
  return <details className="party-library paper" open={initial!==undefined} onToggle={e=>{if(e.currentTarget.open&&!rows&&!busy)void refresh();}}>
    <summary>Party profiles &amp; playbooks</summary>
    <p>Private to your account. Save a landlord or tenant once and reuse their details across documents. Changes here leave prior leases intact.</p>
    <fieldset disabled={busy}>
      {!edit&&<div className="pb-line">
        <button className="outline" onClick={()=>start({profile:capture("Lessor")})}>New landlord</button>
        <button className="outline" onClick={()=>start({profile:capture("Lessee")})}>New tenant</button>
        {!!records.length&&<label>Save from document<select value="" onChange={e=>{if(e.target.value)start({profile:records[Number(e.target.value)]});}}>
          <option value="">Select a party</option>{records.map((r,i)=><option key={i} value={i}>{roleLabel[r.role]} · {r.name}</option>)}
        </select></label>}
        <button className="inline" onClick={refresh}>Refresh list</button>
      </div>}
      {edit?<Editor initial={edit.profile} spec={spec} lease={lease} cancel={()=>start(undefined)} save={p=>run(async()=>{
        const item=await storeProfile(edit.row?.id??crypto.randomUUID(),edit.row?.revision??null,p);
        set([item,...(rows??[]).filter(x=>x.id!==item.id)]);start(undefined);choose(item.id);search("");tell("Profile saved.");
      })}/>:rows&&<>
        {!!rows.length&&<div className="deal-grid">
          <label>Search profiles<input type="search" value={query} placeholder="Name, playbook or property" onChange={e=>{search(e.target.value);choose("");}}/></label>
          <label>Saved parties<select value={selected} onChange={e=>{choose(e.target.value);tell("");}}>
            <option value="">{matches.length} profiles · Select a party</option>{matches.map(({id,profile:p})=><option key={id} value={id}>{roleLabel[p.role]} · {p.name} ({p.books.length})</option>)}
          </select></label>
        </div>}
        {saved&&<div key={saved.revision}>
          <h3>{saved.profile.name} · {roleLabel[saved.profile.role]}</h3>
          <p>{[saved.profile.kind,saved.profile.entity,...saved.profile.address].filter(Boolean).join(" · ")}</p>
          {saved.profile.provider!==undefined&&<p>Healthcare provider · {display(saved.profile.provider)}</p>}
          {saved.profile.signers.map((s,i)=><p key={i}>Signer · {s.name} {s.title}</p>)}
          <p>Playbooks · {saved.profile.books.map(b=>b.name).join(", ")||"None"}</p>
          <div className="pb-line">
            <button className="outline" onClick={()=>start({profile:saved.profile,row:saved})}>Edit profile &amp; playbooks</button>
            <button className="inline" onClick={()=>{if(confirm("Delete this private profile and all of its playbooks? Applied copies remain in documents."))void run(async()=>{
              await removeProfile(saved.id,saved.revision);set(rows.filter(r=>r.id!==saved.id));choose("");tell("Profile removed.");
            });}}>Delete profile</button>
          </div>
          {lease&&<Review saved={saved} spec={spec} lease={lease} apply={choice=>run(async()=>{
            lease.working(true);
            try{
              const result=await useProfileOnLease(lease.id,lease.revision,saved.id,saved.revision,choice);
              if("error" in result){tell(result.error??"Unable to apply.");return;}
              lease.applied(result);choose("");tell("Applied and saved to this document.");
            }finally{lease.working(false);}
          })}/>}
        </div>}
      </>}
    </fieldset>
    <p role="status">{busy?"Working…":message}</p>
    {!!lease?.intake.sources?.length&&<details><summary>Applied profiles and guidance ({lease.intake.sources.length})</summary>
      {lease.intake.sources.slice().reverse().map((s,i)=><div className="pb-book" key={i}>
        <strong>{[s.name,s.book,s.property].filter(Boolean).join(" · ")}</strong>
        <p className="pb-notes">{s.notes}</p><small>{s.date.slice(0,16).replace("T"," ")} UTC · {s.fields.join(", ")||"Reference only"}</small>
      </div>)}
    </details>}
  </details>;
}

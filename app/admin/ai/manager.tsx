"use client";

import {useState,type FormEvent} from "react";
import CacheReport from "./cache-report";
import {manageAI} from "../actions";
import type {AIState,Model} from "./types";

const date=(s:string|null)=>s?new Date(s).toISOString().slice(0,16).replace("T"," ")+" UTC":"Not checked";
const dollars=(n:number|string)=>"$"+(Number(n)/1e9).toFixed(6);
const labels:Record<string,string>={intake:"Lease interview",extraction:"Document analysis",review:"Review · exception reports",drafting:"Drafting · reserved"};
const rateLabels=["Input","Cached input","30m write","Output"];
const rates=(ns:number[])=>ns.map(n=>"$"+n/1000).join(" / ");
const tabs=["Assignments","Provider rates","Plans","Monthly report","History","Request limits","Caching"];

function ModelFields({item}:{item?:Model}){
  return <>
    <input type="hidden" name="existing" value={item?"yes":"no"}/>
    <label>OpenAI model ID<input name="model" required readOnly={!!item} maxLength={160} defaultValue={item?.model}/></label>
    <div className="ai-grid">{["input","cached","write","output"].map((name,i)=><label key={name}>{rateLabels[i]}
      <input type="number" name={name} min={i===0||i===3?0.001:0} step="0.001" max="1000" required defaultValue={item?item.rates[i]/1000:undefined}/></label>)}</div>
    <label><input type="checkbox" name="active" defaultChecked={item?.active??true}/> Available for assignment</label>
    <label><input type="checkbox" name="follow" defaultChecked={item?.follow}/> Follow published rates</label>
    <button className="primary">{item?"Save model":"Add model"}</button>
  </>;
}

export default function Manager({initial}:{initial:AIState}){
  const [state,set]=useState(initial),[tab,select]=useState(0),[busy,wait]=useState(false);
  const [message,show]=useState(""),[channel,choose]=useState("web");
  const [month,filter]=useState("");
  const customer=(id:string)=>state.customers.find(c=>c.id===id)?.label??id;
  function submit(op:string){
    return async(e:FormEvent<HTMLFormElement>)=>{
      e.preventDefault();
      const values=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;
      if(busy)return;
      wait(true);show("");
      try{
        const res=await manageAI({action:"ai",op,revision:state.revision,values});
        if("error" in res)show(res.error);
        else{
          set(res.data.ai);
          show(op==="check"?res.data.ai.problem??"Check complete. Review any flagged rates below.":"Saved in SQL.");
        }
      }catch{show("Could not confirm this change. Refresh before retrying.");}
      finally{wait(false);}
    };
  }
  const rows=state.statements.filter(r=>!month||r.month===month);
  return <main className="shell ai-management">
    <h1>AI Model Management</h1>
    <nav>{tabs.map((name,i)=><button key={name} aria-pressed={tab===i} onClick={()=>{select(i);show("");}}>{name}</button>)}</nav>
    <p role="status">{busy?"Working…":message}</p>
    {state.key&&<aside>Copy this MCP metering key now. It is shown once.<code>{state.key}</code>
      <button onClick={()=>set({...state,key:undefined})}>Hide key</button></aside>}
    <fieldset disabled={busy} key={state.revision}>
    {tab===6&&<CacheReport data={state.cache??[]}/>}
    {tab===5&&<section>
      <h2>Hourly AI request limits</h2>
      <p>Each account shares one allowance across documents, interviews, uploads analyzed by AI and review batches. It resets at the top of each hour. A reserved request counts even if the provider fails.</p>
      <p>Administrator settings take priority over web plans. Leave a plan blank to inherit the default. Zero disables requests. Changes apply immediately and preserve this hour's usage.</p>
      <form onSubmit={submit("limits")}>
        <div className="ai-grid">
          <label>Default per account<input name="standard" type="number" required min={0} max={1000000} defaultValue={state.default_hourly}/></label>
          <label>Administrators<input name="admin" type="number" required min={0} max={1000000} defaultValue={state.admin_hourly}/></label>
          {state.plans.filter(p=>p.channel==="web").map(p=><label key={p.id}>{p.name} (#{p.id})
            <input name={"plan_"+p.id} type="number" min={0} max={1000000} placeholder="Use default" defaultValue={p.hourly??""}/></label>)}
        </div>
        <button className="primary">Save request limits</button>
      </form>
    </section>}
    {tab===0&&<section><h2>Task assignments</h2>
      <p>Changes apply to the next request. Review applies to selected passages in exception reports. Drafting is reserved.</p>
      <form onSubmit={submit("assign")}><div className="ai-grid">
      {Object.keys(labels).map(task=><label key={task}>{labels[task]}
        <select name={task} defaultValue={state.tasks.find(t=>t.task===task)?.model??""}>
          <option value="">Disabled</option>{state.models.filter(m=>m.active).map(m=><option key={m.model}>{m.model}</option>)}
        </select></label>)}</div>
        <button className="primary">Save assignments</button>
      </form>
      <p>New models must support structured responses and be available to the configured OpenAI account.</p>
      <button className="outline" onClick={()=>select(1)}>Manage models and rates</button>
    </section>}
    {tab===1&&<section><h2>OpenAI · USD per million tokens</h2>
      <p>Standard short context. The first AI request after 24 hours checks the <a href="https://developers.openai.com/api/docs/pricing.md">published table</a>.
      Followed rates update automatically when every change is within 25%. Larger changes require your approval. Manual rates stay fixed when following is off.</p>
      <form onSubmit={submit("check")}><button className="outline">Check OpenAI pricing</button> Last attempt · {date(state.checked)}</form>
      {state.problem&&<aside>{state.problem}</aside>}
      <p>Amounts are shown in order of input, cached input, 30-minute write and output. Reassign a model’s tasks before deactivating it.</p>
      {state.models.map(m=><details key={m.model}>
        <summary>{m.model} · {m.active?"Active":"Inactive"} · {rates(m.rates)} {m.warning&&" · Review needed"}</summary>
        <p>{m.follow?"Following OpenAI":"Manual rates"} · Last verified {date(m.verified)}</p>
        {m.warning&&<aside>{m.warning}
          {m.pending&&!state.problem&&<form onSubmit={submit("approve")}>
            <input type="hidden" name="model" value={m.model}/>
            <button className="outline">Approve {rates(m.pending)}</button></form>}</aside>}
        <form onSubmit={submit("model")}><ModelFields item={m}/></form>
      </details>)}
      <details><summary>+ Add model</summary><form onSubmit={submit("model")}><ModelFields/></form></details>
    </section>}
    {tab===2&&<section><h2>Commercial plans</h2>
      <p>Estimates only. No payments are collected. Mix a monthly subscription with independent usage fees. Each new plan gets a permanent ID. Assign it to change future charges.</p>
      {state.plans.map(p=><p key={p.id}><b>#{p.id} {p.name} · {p.channel}</b> · {dollars(p.monthly)} monthly · {dollars(p.per_call)} per {p.channel==="web"?"completed request":"catalog read"}
        {p.channel==="web"&&" · "+dollars(p.per_lease)+" per new lease · $"+Number(p.per_token)/1000+" per million tokens"}</p>)}
      <label>Channel<select value={channel} onChange={e=>choose(e.target.value)}><option value="web">Website</option><option value="mcp">MCP</option></select></label>
      <form key={"plan"+channel} onSubmit={submit("plan")}>
        <input type="hidden" name="channel" value={channel}/>
        <label>New plan name<input required name="name" maxLength={80}/></label>
        <div className="ai-grid">{["Monthly USD", "USD per new lease",channel==="web"?"USD per completed request":"USD per catalog read","USD per million tokens"].map((label,i)=>{
          const name=["monthly","lease","call","tokens"][i];
          return channel==="mcp"&&(i===1||i===3)?<input key={name} type="hidden" name={name} value="0"/>:
            <label key={name}>{label}<input name={name} type="number" min="0" step={i===3?".001":".000001"} required defaultValue="0"/></label>;
        })}</div><button className="primary">Create plan</button>
      </form>
      <h2>Enroll or change a customer</h2>
      <p>The first plan active in a UTC month sets that month’s full subscription fee. Usage changes immediately. Reassigning an MCP plan rotates its key.</p>
      <form key={channel} onSubmit={submit("enroll")}><input type="hidden" name="channel" value={channel}/>
        {channel==="web"?<label>Lease owner<select required name="customer" defaultValue=""><option value="">Choose account</option>
          {state.customers.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>:
          <label>MCP customer reference<input required name="customer" pattern={"[a-zA-Z0-9_:\\-]+"} maxLength={140}/></label>}
        <label>Plan<select name="plan" defaultValue="choose"><option value="choose" disabled>Select plan</option>
          {state.plans.filter(p=>p.channel===channel).map(p=><option key={p.id} value={p.id}>#{p.id} {p.name}</option>)}
          <option value="">End enrollment</option></select></label>
        <button className="primary">Apply enrollment</button></form>
      {state.terms.map((t,i)=><p key={i}>{customer(t.customer)} · {t.channel} · #{t.plan} · {date(t.starts)} — {t.ends?date(t.ends):"Active"}</p>)}
    </section>}
    {tab===3&&<section><h2>Monthly report · USD</h2>
      <p>Estimated gross margin subtracts recorded AI costs only. Unpriced requests leave margin unknown. Unassigned usage has no customer charge.</p>
      <label>Month<select value={month} onChange={e=>filter(e.target.value)}><option value="">All months</option>
        {Array.from(new Set(state.statements.map(r=>r.month))).map(m=><option key={m}>{m}</option>)}</select></label>
      <div className="ai-scroll"><table><thead><tr>{["Month","Customer","Plan","Leases","Calls","Tokens","AI cost","Charge","Margin"].map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r,i)=><tr key={i}><td>{r.month}</td><td>{customer(r.customer)} · {r.channel}</td><td>{r.plan?"#"+r.plan+" "+r.name:"Unassigned"}</td>
        <td>{r.leases}</td><td>{r.calls}</td><td>{r.tokens}</td><td>{dollars(r.cost)} {Number(r.missing)>0&&" + "+r.missing+" unpriced"}</td>
        <td>{r.charge==null?"—":dollars(r.charge)}</td><td>{r.charge==null||Number(r.missing)?"—":dollars(Number(r.charge)-Number(r.cost))}</td></tr>)}</tbody></table></div>
      {!rows.length&&<p>No activity yet.</p>}
    </section>}
    {tab===4&&<section><h2>Provider rate history</h2>
      <p>Effective time · model · USD per million input / cached / write / output · source</p>
      {state.history.map(p=><p key={p.id}>{date(p.effective)} · <b>{p.model}</b> · {rates(p.rates)} · {p.source}</p>)}
      <h2>Recent owner changes</h2>{state.log.map((l,i)=><details key={i}><summary>{date(l.at)} · {l.operation}</summary>
        <code>{JSON.stringify(l.details)}</code></details>)}</section>}
    </fieldset>
  </main>;
}

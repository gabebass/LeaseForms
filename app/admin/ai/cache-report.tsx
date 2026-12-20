import {useState} from "react";
import type {AIState} from "./types";

const usd=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:6}).format(n/1e9);
const percent=(n:number,total:number)=>total?(100*n/total).toFixed(1)+"%":"—";
const metrics=["calls","measured","hits","input","reads","writes","priced","discount","premium"] as const;
type Metric=typeof metrics[number];
type Row=AIState["cache"][number];

export default function CacheReport({data}:{data:Row[]}){
  const [month,setMonth]=useState(""),[task,setTask]=useState(""),[model,setModel]=useState("");
  const rows=data.filter(r=>r.day.startsWith(month)&&(!task||r.task===task)&&(!model||r.model===model));
  const sum=(key:Metric)=>rows.reduce((n,r)=>n+Number(r[key]),0);
  const net=sum("discount")-sum("premium");
  function filter(label:string,value:string,set:(v:string)=>void,options:string[]){
    return <label>{label}<select value={value} onChange={e=>set(e.target.value)}>
      <option value="">All</option>{Array.from(new Set(options)).map(x=><option key={x}>{x}</option>)}
    </select></label>;
  }
  return <section>
    <h2>Prompt cache performance</h2>
    <div className="ai-grid">
      {filter("Month (UTC)",month,setMonth,data.map(r=>r.day.slice(0,7)))}
      {filter("Task",task,setTask,data.map(r=>r.task))}
      {filter("Model",model,setModel,data.map(r=>r.model))}
    </div>
    {!rows.length?<p>No finished requests for this selection.</p>:<>
      <h3>{sum("priced")?usd(Math.abs(net)):"Unavailable"} · Estimated {net<0?"extra cost":"net savings"}</h3>
      <p>{sum("priced")?usd(sum("discount"))+" in read discounts less "+usd(sum("premium"))+" in extra write costs. ":""}
        Compared with uncached input at the rates saved on each request. Customer charges are unchanged.</p>
      <p><strong>{percent(sum("reads"),sum("input"))} of input reused</strong> · {sum("reads").toLocaleString()} of {sum("input").toLocaleString()} input tokens · {sum("writes").toLocaleString()} written</p>
      <p>{sum("hits")} of {sum("measured")} measured requests had a cache hit ({percent(sum("hits"),sum("measured"))}).
        {" "}{sum("calls")-sum("measured")} without usage · {sum("calls")-sum("priced")} excluded from dollar estimates.</p>
      <div className="ai-scroll"><table><thead><tr>{["Day (UTC)","Task","Model","Hits / measured","Input","Read","Written","Reused","Net savings"].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(r=><tr key={JSON.stringify([r.day,r.task,r.model])}>
          <td>{r.day}</td><td>{r.task}</td><td>{r.model}</td><td>{r.hits} / {r.measured}</td>
          <td>{r.input??"—"}</td><td>{r.reads??"—"}</td><td>{r.writes??"—"}</td><td>{percent(Number(r.reads),Number(r.input))}</td>
          <td>{Number(r.priced)?usd(Number(r.discount)-Number(r.premium)):"—"}</td>
        </tr>)}</tbody></table></div>
    </>}
  </section>;
}

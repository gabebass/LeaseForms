import type {UsageRow} from "@/standard/ai-models";

const number=(n:number)=>n.toLocaleString("en-US");
const usd=(n:number)=>"$"+(n/1e9).toFixed(6);

export default function Usage({rows}:{rows:UsageRow[]}){
  const tokens=rows.reduce((sum,{metrics:m})=>sum+(m.input??0)+(m.output??0),0);
  const cost=rows.reduce((sum,r)=>sum+(r.metrics.cost??0),0);
  const missing=rows.filter(r=>r.metrics.cost==null).length;
  return <details className="ai-usage">
    <summary>AI usage · {number(rows.length)} {rows.length===1?"request":"requests"}
      {(!missing||tokens>0)&&" · "+number(tokens)+" tokens"}
      {(!missing||missing<rows.length)&&" · "+usd(cost)+" estimated"}
      {!!missing&&" · "+missing+" unpriced"}</summary>
    <p>Totals include recorded usage for this lease since tracking began. USD estimates use standard rates at request time. Unpriced requests are excluded from cost.</p>
    {rows.map(({id,task,model,requested,started,status,metrics:m})=>
      <div key={id}>
        <strong>{({extraction:"Document analysis",intake:"Interview",review:"Review",drafting:"Drafting"})[task]} · {model??requested}</strong>
        {model!==requested&&" (requested "+requested+")"}
        <br/>{new Date(started).toISOString().slice(0,16).replace("T"," ")} UTC · {status} · {m.cost==null?"Unpriced":usd(m.cost)}
        {m.input!=null&&<><br/>{number(m.input)} input ({number(m.cached??0)} cached, {number(m.written??0)} cache writes) · {number(m.output??0)} output ({number(m.reasoning??0)} reasoning)</>}
      </div>)}
  </details>;
}
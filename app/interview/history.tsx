import {questions} from "@/standard/history";
import {display,type Ledger} from "@/standard/intake";

function stamp(date:string){return new Date(date).toUTCString();}

export default function History({ledger}:{ledger:Ledger}){
  if(!ledger.turns.length)return null;
  return <details className="lease-history">
    <summary>Conversation history ({ledger.turns.length})</summary>
    <div className="history-scroll" tabIndex={0} role="region" aria-label="Saved conversation">
      {ledger.turns.map((turn,index)=><article key={turn.id}>
        <small>Exchange {index+1} · {stamp(turn.date)}</small>
        <strong>You</strong>
        {turn.message&&<p>{turn.message}</p>}
        {turn.source&&<details><summary>{turn.source.name} · saved text</summary>
          {turn.source.pages.map((text,i)=><div key={i}><small>Page {i+1}</small><p>{text}</p></div>)}
        </details>}
        <strong>Lease assistant</strong>
        <p>{turn.response||"Review the extracted terms."}</p>
        {questions(turn,ledger.turns[index+1]).map((q,i)=><div className="history-question" key={i}>
          <small>{[q.scope,q.field].filter(Boolean).join(" / ")}</small>
          <p>{q.question}</p>{q.purpose&&<small>Why this matters · {q.purpose}</small>}
        </div>)}
        {!!turn.proposals.length&&<details><summary>Terms and review history ({turn.proposals.length})</summary>
          {turn.proposals.map(p=><section key={p.id}>
            <strong>{[p.scope,p.field].filter(Boolean).join(" / ")}</strong>
            <p>{display(p.value)} · {p.status}</p>
            <small>“{p.quote}” · {p.page?turn.source?.name+" · page "+p.page:"Message"}</small>
            {ledger.events.filter(e=>e.proposal===p.id).map((e,i)=><div key={i}>
              <small>{stamp(e.date)} · {e.action}{e.value!==undefined?" · "+display(e.value):""}</small>
              {e.prior!==undefined&&<small>Previously recorded · {display(e.prior)}</small>}
              {!!e.versions.length&&<small>Related versions · {e.versions.join(", ")}</small>}
            </div>)}
          </section>)}
        </details>}
      </article>)}
    </div>
  </details>;
}

import type {Ledger,Turn,Topic} from "./intake";

export function questions(turn:Turn,next?:Turn){
  const shown=[...(turn.shown??[])];
  const reply=next?.replyTo;
  if(reply&&shown.at(-1)?.question!==reply.question)shown.push({...reply,date:next!.date});
  return shown;
}

// Only capture questions selected for display. Other ranked suggestions stay
// out of the transcript and the context supplied to later requests.
export function remember(ledger:Ledger,ask?:Topic){
  const turn=ledger.turns.at(-1);
  if(!turn||!ask)return false;
  const previous=turn.shown?.at(-1);
  if(previous&&previous.question===ask.question&&previous.key===ask.key)return false;
  (turn.shown??=[]).push({...ask,date:new Date().toISOString()});
  return true;
}

type Entry={turn:number;kind:string;text:string;page?:number;file?:string};
const measure=(v:unknown)=>JSON.stringify(v).length;

// Rebuild only from the authorized draft. For earlier
// turns keep relevant passages and recent messages within the request budget.
export function historyFor(ledger:Ledger,query:string,budget:number){
  const entries:Entry[]=[];
  function add(entry:Entry){
    for(let i=0;i<entry.text.length;i+=1500)entries.push({...entry,text:entry.text.slice(i,i+1500)});
  }
  ledger.turns.forEach((t,i)=>{
    const turn=i+1;
    add({turn,kind:"user",text:t.message});
    t.source?.pages.forEach((text,j)=>add({turn,kind:"source",text,file:t.source!.name,page:j+1}));
    add({turn,kind:"assistant",text:t.response});
    for(const q of questions(t,ledger.turns[i+1]))
      add({turn,kind:"question",text:[q.scope,q.field,q.question,q.purpose].filter(Boolean).join(" / ")});
    for(const p of t.proposals)add({turn,kind:p.status,text:JSON.stringify({
      field:p.key??p.field,scope:p.scope,proposed:p.value,confirmedAtReview:p.final,quote:p.quote,page:p.page
    })});
  });
  // Rank prior source excerpts separately. Current attachments are still sent in full.
  const stop=new Set("is it at of to be in as by if my or on do an we no so me us up he its his her you your our new next more yes the and for are with about what who when this that how does can please from was has have earlier lease uploaded document loi terms any will would should which there you our not".split(" "));
  const terms=[...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)??[])]
    .filter(t=>!stop.has(t)).slice(0,80);
  const documentQuery=/\b(attachment|uploaded|document|letter of intent|loi|file|page|summari[sz]e)\b/i.test(query);
  const ranked=entries.map((e,i)=>{
    const text=e.text.toLowerCase();
    const matches=terms.filter(t=>text.includes(t)).length;
    const named=e.file&&terms.some(t=>t.length>=3&&e.file!.toLowerCase().includes(t));
    const page=e.page&&new RegExp("\\bpage\\s+"+e.page+"\\b","i").test(query);
    const important=e.kind==="user"||e.kind==="deferred"||e.kind==="pending";
    const score=matches*6+(important?4:0)+(e.turn>ledger.turns.length-3?2:0)+(named?3:0)+(page?40:0);
    return {i,score,eligible:e.kind!=="source"||matches||named||documentQuery};
  }).filter(r=>r.eligible).sort((a,b)=>b.score-a.score||b.i-a.i);
  const chosen=new Set<number>();
  let left=Math.min(budget,24000)-100;
  let sourceBudget=6500;
  for(const {i} of ranked){
    const n=measure(entries[i])+1;
    if(entries[i].kind==="source"){
      if(n>sourceBudget)continue;
      sourceBudget-=n;
    }
    if(n<=left){chosen.add(i);left-=n;}
  }
  return {turnCount:ledger.turns.length,partial:chosen.size<entries.length,
    entries:entries.filter((_,i)=>chosen.has(i))};
}

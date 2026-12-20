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

// Rebuild only from the authorized draft. Prefer complete history. For longer
// leases keep relevant passages and recent messages within the request budget.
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
  const terms=[...new Set(query.toLowerCase().match(/[a-z0-9]{3,}/g)??[])].slice(0,80);
  const ranked=entries.map((e,i)=>{
    const text=(e.text+" "+(e.file??"")).toLowerCase();
    const matches=terms.filter(t=>text.includes(t)).length;
    const important=e.kind==="user"||e.kind==="deferred"||e.kind==="pending";
    return {i,score:matches*6+(important?4:0)+(e.turn>ledger.turns.length-3?2:0)};
  }).sort((a,b)=>b.score-a.score||b.i-a.i);
  const chosen=new Set<number>();
  let left=budget-100;
  for(const {i} of ranked){
    const n=measure(entries[i])+1;
    if(n<=left){chosen.add(i);left-=n;}
  }
  return {turnCount:ledger.turns.length,partial:chosen.size<entries.length,
    entries:entries.filter((_,i)=>chosen.has(i))};
}

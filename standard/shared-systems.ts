type Question={key:string;label:string};
export type Screening={anyOf:Question[];confirm:Question;term:string};
export type ScreeningAnswers=Partial<Record<string,boolean>>;

// Evaluate per property. Occupancy, leased space counts and building counts
// cannot establish which premises a particular system actually serves.
export function sharedSystemsStep(rule:Screening,answers:ScreeningAnswers){
  const flags=rule.anyOf.map(({key})=>answers[key]);
  const confirmed=answers[rule.confirm.key];
  if(!flags.includes(true)){
    if(!flags.length||!flags.every(v=>v===false))return "clarify";
    return confirmed===true?"conflict":"skip";
  }
  if(confirmed===false)return "skip";
  return confirmed===true?"allocate":"inventory";
}

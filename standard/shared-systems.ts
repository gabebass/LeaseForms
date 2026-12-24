type Question={key:string;label:string};
export type Screening={anyOf:Question[];confirm:Question;term:string};
export type ScreeningAnswers=Partial<Record<string,boolean>>;

// Evaluate each HVAC item separately, even for components of one installation.
// Eligibility never elects a service agreement or creates a tenant duty.
export function hvacResponsibilityBoundary(scope:{
  servesLeasedPremises?:boolean;servesOtherPremises?:boolean;servesCommonAreas?:boolean;
}){
  if(scope.servesCommonAreas)return "shared";
  if(scope.servesLeasedPremises===false)return "outside";
  if(scope.servesLeasedPremises!==true)return "clarify";
  if(scope.servesOtherPremises)return "shared";
  if(scope.servesOtherPremises===false&&scope.servesCommonAreas===false)return "exclusive";
  return "clarify";
}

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

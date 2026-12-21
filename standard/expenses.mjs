import {compileSource} from "./hotdocs.mjs";
import {positive,covered,additions} from "./expense-clauses.mjs";
import {interviewView} from "./interview.mjs";

export const names={
  nnn:"Triple Net (NNN)",gross:"Gross",modified:"Modified Gross",base:"Base Year",
  stop:"Fixed Expense Stop",single:"Single Net (N)",double:"Double Net (NN)"
};
export const categories={tax:"Real estate taxes",insurance:"Property insurance",cam:"Common area maintenance"};
export const allocations={landlord:"Landlord bears cost",tenant:"Tenant bears cost",base:"Tenant pays increases over base year",
  stop:"Tenant pays above fixed stop",none:"No common areas",keep:"Leave unchanged"};
export const fields={tax:"Responsibility for Real Estate Taxes",insurance:"Responsibility for Property Insurance",
  cam:"Party Responsible for Common Area Maintenance",has:"Property has Common Area Maintenance",
  share:"Include Tenant Proportionate Share of Expenses",taxYear:"Base Tax Year",insuranceYear:"Base Policy Year for Property Insurance"};

export function preset(kind){
  const [tax,insurance,cam]=({
    nnn:["tenant","tenant","tenant"],gross:["landlord","landlord","landlord"],
    modified:["keep","keep","keep"],base:["base","base","base"],stop:["stop","stop","stop"],
    single:["tenant","landlord","landlord"],double:["tenant","tenant","landlord"]
  })[kind];
  return {kind,tax,insurance,cam,share:cam==="tenant"?"yes":kind==="gross"?"no":"keep",
    taxYear:"",insuranceYear:"",camYear:"",area:"",amount:"",unit:"USD / sq ft / year"};
}

export function validateExpense(p){
  if(!p||!Object.hasOwn(names,p.kind)||typeof p.kind!=="string"||
    !["yes","no","keep"].includes(p.share)||!["USD / sq ft / year","USD / year"].includes(p.unit)||
    Object.keys(p).some(k=>!Object.hasOwn(preset(p.kind),k)))throw Error("Check the expense shortcut.");
  for(const k of Object.keys(categories)){
    if(typeof p[k]!=="string"||!Object.hasOwn(allocations,p[k])||k!=="cam"&&p[k]==="none")throw Error("Choose a valid cost allocation.");
    const year=p[k+"Year"];
    if(typeof year!=="string"||year&&!/^[12]\d{3}$/.test(year))throw Error("Use a four-digit base year.");
  }
  if(p.area!==undefined&&p.area!==""&&!positive(p.area))throw Error("Check the rentable square footage.");
  if(typeof p.amount!=="string"||p.amount&&(!/^\d{1,10}(\.\d{1,4})?$/.test(p.amount)||Number(p.amount)<=0))
    throw Error("Enter a positive annual expense stop.");
}

export function expenseChanges(p){
  validateExpense(p);
  const values={},manual=[];
  const stopped=[];
  for(const k of Object.keys(categories)){
    const option=p[k];
    if(option==="keep")continue;
    if(option==="stop"){stopped.push(categories[k]);continue;}
    if(k==="cam"){
      if(option==="base"){manual.push("CAM increases over "+(p.camYear||"an unspecified base year"));continue;}
      values[fields.has]=option!=="none";
      if(option!=="none")values[fields.cam]=option==="tenant"?"Tenant":"Landlord";
    }else if(option==="base"){
      values[fields[k]]=k==="tax"?"Increases over Base Tax Year Paid by Tenant":"Increases over Base Insurance Year Paid by Tenant";
      if(p[k+"Year"])values[fields[k+"Year"]]=p[k+"Year"];
    }else values[fields[k]]=option==="tenant"?"All Paid by Tenant":"All Paid by Landlord";
  }
  if(stopped.length){
    if(!p.amount)throw Error("Enter the annual stop and confirm its units.");
    manual.push(stopped.join(", ")+" above a combined stop of "+p.amount+" "+p.unit);
  }
  if(!Object.keys(values).length&&!manual.length)throw Error("Choose at least one expense allocation.");
  if(p.share!=="keep")values[fields.share]=p.share==="yes";
  return {values,manual};
}

// Validate against the pinned template, including dependent answers that a change could hide.
export function resolveExpense(spec,answers,p,previous){
  const prior=activeExpense(previous);
  if(prior&&Object.keys(categories).some(k=>covered(prior,k)&&p[k]==="keep"))
    throw Error("Choose an allocation for each previously covered expense. Review the last configuration to retain its terms.");
  const {values,manual}=expenseChanges(p);
  const native=manual.length>0&&!!spec.expenseClauses?.length;
  const record={manual,plan:p,values};
  if(native){
    if(p.share==="no"||p.share==="keep"&&answers[fields.share]!==true)
      throw Error("Include the proportionate share provision. Confirm 100% for a full allocation.");
    values[fields.share]=true;
    for(const k of Object.keys(categories))if(covered(p,k)){
      values[fields[k]]=k==="cam"?"Tenant":"All Paid by Tenant";
      if(k==="cam")values[fields.has]=true;
      if(answers["Lessee's Initial Monthly "+monthly[k]]!==undefined)
        throw Error("Clear the existing monthly "+monthly[k]+" estimate before applying this formula.");
    }
    manual.length=0;
  }
  const preview=expenseSpec(spec,record);
  const next={...answers,...values};
  if(next[fields.cam]==="Tenant"&&next[fields.has]&&next[fields.share]!==true&&
      (p.cam==="tenant"||p.share==="no"))throw Error("Tenant CAM uses a proportionate share. Include that share or review CAM separately.");
  const clean=interviewView(preview,next).answers;
  const omitted=Object.keys(next).filter(k=>!Object.hasOwn(clean,k));
  if(omitted.length)throw Error("This would hide or discard "+omitted.join(", ")+". Clear those answers in the guided form or adjust the shortcut.");
  const warnings=[];
  if(native&&!clean["Lessee's Initial Proportionate Share"])warnings.push("Complete the initial proportionate share in the interview before assembly.");
  if(native&&p.cam==="base")warnings.push("Confirm full-year CAM records. Review partial operations, missing records and unusual costs. No increase is due without a supportable base or written substitute.");
  for(const k of Object.keys(categories)){
    if(!native&&(p[k]==="stop"||k==="cam"&&p[k]==="base")&&next[fields[k]]!==undefined)
      warnings.push(categories[k]+" has an existing standard answer. Reconcile it with the custom terms before drafting.");
    if(k!=="cam"&&p[k]==="base"&&!next[fields[k+"Year"]])warnings.push("Confirm the "+categories[k].toLowerCase()+" base year.");
  }
  if([p.tax,p.insurance].some(v=>v==="base"||v==="tenant")&&next[fields.share]===undefined)
    warnings.push("Confirm whether the tenant pays the full amount or its proportionate share.");
  return {answers:clean,values,manual,warnings,preview};
}

const patterns={
  nnn:/\b(?:n\.?n\.?n|triple[ -]net|net[ -]net[ -]net)\b/i,
  modified:/\b(?:modified|mod\.?|industrial)[ -]gross\b/i,
  base:/\bbase[ -]year\b/i,
  stop:/\b(?:fixed[ -])?(?:(?:operating[ -])?expense|CAM|tax|insurance)[ -]stop\b/i,
  single:/^N$|\b(?:single[ -]net|net lease\s*\(N\))\b/i,
  double:/\b(?:double[ -]net|n\.?n|net[ -]net)\b/i,
  gross:/^gross$|\b(?:full[ -]service(?: gross)?|gross(?: lease| rent| basis| rental)|lease (?:structure|type)\s*[:\-]\s*gross)\b/i
};
export function expenseEvidence(raw,pages){
  if(!Array.isArray(raw))return [];
  const out=[];
  for(const item of raw.slice(0,10)){
    if(!item||!Number.isInteger(item.page)||item.page<1||typeof item.quote!=="string"||item.quote.length>400||
      !Object.hasOwn(patterns,item.kind)||typeof item.kind!=="string")continue;
    const quote=item.quote.trim().replace(/\s+/g," ");
    const page=pages[item.page-1]?.replace(/\s+/g," ");
    if(!page||!quote||!page.includes(quote)||!patterns[item.kind].test(quote))continue;
    const start=page.indexOf(quote);
    const prefix=page.slice(Math.max(0,start-30),start);
    const suffix=page.slice(start+quote.length,start+quote.length+25);
    const context=prefix+quote;
    if(/^(?:n|nn|nnn|gross)$/i.test(quote)&&(/\w$/.test(prefix)||/^\w/.test(suffix)))continue;
    if(/^gross$/i.test(quote)&&/^\s+(sales|receipts|revenue|income|area|square|floor|up)\b/i.test(suffix))continue;
    if(/\b(?:not|no|exclude|excluding|instead of|rather than)\s+(?:a\s+)?$/i.test(prefix)||/\b(?:not|exclude|excluding)\s+(?:a\s+)?(?:triple|single|double|modified|gross|nnn|nn|base year|expense stop)\b/i.test(quote))continue;
    if(item.kind==="gross"&&patterns.modified.test(context)||item.kind==="double"&&patterns.nnn.test(context))continue;
    let hint=out.find(r=>r.kind===item.kind);
    if(!hint){hint={kind:item.kind,quote,page:item.page};out.push(hint);}
    if(Array.isArray(item.terms)){
      hint.terms??=[];
      for(const term of item.terms.slice(0,18)){
        const t=verifiedTerm(term,pages);
        if(t&&!hint.terms.some(x=>x.field===t.field&&x.quote===t.quote&&x.page===t.page))hint.terms.push(t);
      }
    }
  }
  return out;
}


// Only prefill numeric terms when one explicit annual unit or year is present.
export function fromHint(hint){
  if(hint.terms&&["stop","base","modified"].includes(hint.kind))return prefill(hint);
  const p=preset(hint.kind);
  const years=hint.quote.match(/\b(?:19|20)\d{2}\b/g)??[];
  if(p.kind==="base"&&years.length===1&&!/\b(tax|insurance|cam|policy)\b/i.test(hint.quote)){
    p.taxYear=p.insuranceYear=p.camYear=years[0];
  }
  if(p.kind==="stop"&&!/\b(month|monthly|quarter|quarterly)\b/i.test(hint.quote)){
    const amounts=[...hint.quote.matchAll(/\$\s*(\d+(?:,\d{3})*(?:\.\d{1,4})?)(?![\d.,]\d)/g)];
    if(amounts.length===1&&/\b(year|annually|annual|annum|yr)\b/i.test(hint.quote)){
      const perFoot=/\b(psf|sf|sq\.?\s*ft|square (?:foot|feet))\b/i.test(hint.quote);
      p.unit=perFoot?"USD / sq ft / year":"USD / year";
      p.amount=amounts[0][1].replace(/,/g,"");
    }
  }
  return p;
}

const monthly={tax:"Real Estate Taxes",insurance:"Property Insurance",cam:"CAM"};
export function activeExpense(record){
  return record&&!record.manual.length&&Object.keys(categories).some(k=>covered(record.plan,k))?record.plan:undefined;
}
export function expenseSpec(spec,record){
  const p=activeExpense(record);
  if(!p)return spec;
  const locked=new Set([fields.share]), hidden=new Set();
  for(const k of Object.keys(categories))if(covered(p,k)){
    locked.add(fields[k]);
    if(k==="cam")locked.add(fields.has);
    hidden.add("Lessee's Initial Monthly "+monthly[k]);
  }
  if(spec.clauses.some(c=>c.recovery?.error&&covered(p,c.recovery.key)))throw Error("Review changed expense clauses before using this formula.");
  const clauses=spec.clauses.map(c=>c.recovery&&covered(p,c.recovery.key)?{...c,program:c.recovery.program}:c);
  const share=clauses.find(c=>c.id.startsWith("leaseforms.expense-share@"));
  if(!share)throw Error("Missing expense share definition.");
  for(const c of additions(spec.expenseClauses,p))clauses.push({...share,...c,program:compileSource(c.text)});
  return {...spec,clauses,locked,hidden};
}
export function checkExpenses(record,answers){
  const p=activeExpense(record);
  if(!p)return;
  if(p.share==="no")throw Error("Include the proportionate share provision.");
  for(const k of Object.keys(categories))if(covered(p,k)&&(
    answers[fields.share]!==true||answers[fields[k]]!==(k==="cam"?"Tenant":"All Paid by Tenant")||
    k==="cam"&&answers[fields.has]!==true||answers["Lessee's Initial Monthly "+monthly[k]]!==undefined))
    throw Error("Use Expense shortcuts to change the confirmed expense allocation.");
}

export const termNames={
  amount:"Annual expense stop",area:"Premises rentable area",taxStop:"Taxes under stop",
  insuranceStop:"Property insurance under stop",camStop:"CAM under stop",camYear:"CAM base year"
};
const camName=/\b(?:CAM|common[ -]area maintenance)\b/i;
const costNames={taxStop:/\b(?:real (?:estate|property) |property )?tax(?:es)?\b/i,
  insuranceStop:/\b(?:property |building )?insurance\b/i,camStop:camName};
const excluded=/\b(?:hypothetical|example|rejected|alternative|optional|excluding|excludes?|except|not|neither|waived|superseded|proposed only|withdrawn|no)\b/i;
function verifiedTerm(item,pages){
  if(!item||typeof item.field!=="string"||!Object.hasOwn(termNames,item.field)||
     !Number.isInteger(item.page)||item.page<1||typeof item.quote!=="string"||item.quote.length>400)return;
  const {field,page}=item, quote=item.quote.trim().replace(/\s+/g," ");
  const source=pages[page-1]?.replace(/\s+/g," ");
  if(!quote||!source?.includes(quote))return;
  const start=source.indexOf(quote);
  const prefix=source.slice(Math.max(0,start-50),start).split(/[.;!?]/).at(-1);
  if(excluded.test(prefix+" "+quote))return;
  const evidence={field,page,quote};
  if(field==="area"){
    if(/\b(?:building|project|center|usable|approximate(?:ly)?|estimated|subject to)\b/i.test(prefix+" "+quote))return;
    const labeled=/\brentable (?:area|square footage|size)\b/i.test(quote);
    const matches=[...quote.matchAll(/\b(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:rsf|(?:rentable )?(?:sf|sq\.?\s*ft\.?|square (?:feet|foot)))\b/gi)];
    if(matches.length!==1||!labeled&&!/\b(?:rsf|rentable)\b/i.test(matches[0][0])||/[.$,\d-]$/.test(quote.slice(0,matches[0].index)))return;
    const value=matches[0][0].match(/^[\d,.]+/)[0].replaceAll(",","");
    if(positive(value))return {...evidence,value};
    return;
  }
  if(field==="camYear"){
    const years=quote.match(/\b(?:19|20)\d{2}\b/g);
    if(camName.test(quote)&&patterns.base.test(quote)&&years?.length===1)
      return {...evidence,value:years[0]};
    return;
  }
  if(!patterns.stop.test(quote)||/\b(?:building[- ]wide|project[- ]wide|liability|base rent|monthly|month|quarterly|quarter)\b/i.test(quote))return;
  if(field!=="amount"){
    if(costNames[field].test(quote)&&!patterns.base.test(quote))return {...evidence,value:"stop"};
    return;
  }
  const dollars=[...quote.matchAll(/(?:\$|USD\s*)\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,4})?(?![\d,.]\d|\d)/gi)];
  if(dollars.length!==1||/\b(?:million|thousand|billion)\b/i.test(quote)||!/\b(?:annual(?:ly)?|year(?:ly)?|annum|yr)\b/i.test(quote))return;
  const value=dollars[0][0].replace(/[^\d.]/g,"");
  const perFoot=/\b(?:psf|prsf)\b|(?:per|\/)\s*(?:rentable\s+)?(?:rsf|sf|sq\.?\s*ft|square foot)\b/i.test(quote);
  if(!perFoot&&/\b(?:rsf|sf|sq|square|feet|foot)\b/i.test(quote))return;
  if(positive(value))return {...evidence,value,unit:perFoot?"USD / sq ft / year":"USD / year"};
}

function prefill(hint){
  const p=preset(hint.kind);
  const terms=hint.terms;
  const forField=field=>terms.filter(t=>t.field===field);
  const unique=field=>{
    const items=forField(field);
    return new Set(items.map(t=>t.value+" "+t.unit)).size===1?items[0]:undefined;
  };
  p.cam=p.tax=p.insurance="keep";
  const stop=unique("amount");
  if(stop){p.amount=stop.value;p.unit=stop.unit;}
  p.area=unique("area")?.value??"";
  for(const k of Object.keys(categories))if(unique(k+"Stop"))p[k]="stop";
  if(forField("camYear").length){
    p.cam=p.cam==="stop"?"keep":"base";
    if(p.cam==="base")p.camYear=unique("camYear")?.value??"";
  }
  if(Object.keys(categories).some(k=>covered(p,k)))p.share="yes";
  return p;
}

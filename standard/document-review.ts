import type {Variant,Version} from "./catalog";
import type {Paragraph,WordDraft} from "./read-word";
import {previewVariation} from "./hotdocs.mjs";

export type Group=Pick<Variant,"title"|"slug"|"versions">;
export type Choice={name:string;value:string;options?:string[]};
type Form={text:string;choices:Choice[];ambiguous:boolean;partial:boolean};
type Candidate=Form&{id:string;title:string;slug:string;number:string;words:string[]};
export type Finding={
  location:string;text:string;standard?:string;id?:string;title?:string;href?:string;
  terms:Choice[];elections:Choice[];notes:string[];change:boolean;uncertain:boolean;
};
export type Baseline={versions:Record<string,string>;expected:string[]};
export type Report={
  name:string;at:string;paragraphs:number;warnings:string[];findings:Finding[];
  references:{title:string;id:string;expected:boolean;found:boolean}[];
};
const tidy=(text:string)=>text.replace(/\s+/gu," ").trim();
const words=(text:string)=>text.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
const slots=/\[[^\]\n]{1,120}\]|\{[a-zA-Z][\w .-]{0,100}\}/g;
const valueText=(x:unknown)=>typeof x==="boolean"?(x?"Yes":"No"):String(x);
const key=(c:Choice)=>JSON.stringify([c.name,c.value]);

// Only enumerate finite elections in the approved visibility definition. Never use preview answers as evidence.
export function variations(version:Version):Form[]{
  const v=version.variation;
  if(!v)return [{text:tidy(version.text),choices:[],partial:false,ambiguous:false}];
  const {fields,program,visibility}=v;
  const fixed:Record<string,unknown>={};
  const dimensions:[string,(string|boolean)[]][]=[];
  for(const [name,f] of Object.entries(fields)){
    if(f.type==="dialog")fixed[name]=[{}];
    else if(visibility.elections.includes(name)){
      dimensions.push([name,f.type==="trueFalse"?[true,false]:f.options]);
    }else if(f.type!=="multipleChoice")fixed[name]="["+name+"]";
  }
  if(dimensions.reduce((n,[,values])=>n*values.length,1)>4096)throw Error("Too many combinations");
  const forms=new Map<string,Form>();
  function visit(i:number){
    if(i<dimensions.length){
      const [name,values]=dimensions[i];
      for(const value of values){fixed[name]=value;visit(i+1);}
      return;
    }
    const result=previewVariation(program,fixed,fields,visibility);
    const text=tidy(result.text);
    if(!text)return;
    const choices=dimensions.filter(([name])=>result.visible.has(name)).map(([name,values])=>({
      name,value:valueText(fixed[name]),options:values.map(valueText)
    }));
    const prior=forms.get(text);
    if(prior){
      const common=prior.choices.filter(c=>choices.some(x=>key(c)===key(x)));
      if(common.length!==prior.choices.length||common.length!==choices.length)prior.ambiguous=true;
      prior.choices=common;
    }else forms.set(text,{text,choices,ambiguous:false,partial:result.issues.some(s=>!s.startsWith("Check "))||
      Object.values(fields).some(f=>f.type==="dialog")});
  }
  visit(0);
  return [...forms.values()];
}

// Use literal context on both sides. Refuse repeated anchors, long free text and apparent extra obligations.
function fill(template:string,text:string){
  const terms:Choice[]=[];
  let incomplete=false;
  const matches=[...template.matchAll(slots)];
  let cursor=0;
  const standard=template.replace(slots,(slot:string,offset:number)=>{
    const index=matches.findIndex(m=>m.index===offset);
    const prev=matches[index-1],next=matches[index+1];
    const left=template.slice(prev?prev.index!+prev[0].length:0,offset).slice(-28);
    const right=template.slice(offset+slot.length,next?.index).slice(0,28);
    const startAt=left?text.indexOf(left,cursor):offset===0?0:-1;
    const start=startAt+left.length;
    const end=right?text.indexOf(right,start):!next?text.length:-1;
    const value=text.slice(start,end).trim();
    if(startAt<0||end<=start||!value||value===slot||(!left&&prev)||(!right&&next)||left.length+right.length<12||
      (left.length>4&&text.indexOf(left,start)>=0)||(right.length>4&&text.indexOf(right,end+right.length)>=0)||
      value.length>125||/[;\[\]{}]|_{2,}|\.\s+[A-Z]|\b(shall|must|except|provided|unless|notwithstanding|subject to|waive|only|not|waives|excludes?|liability|liable|obligated|however|agrees?|capped)\b/i.test(value)){
      incomplete=true;return slot;
    }
    cursor=end;
    terms.push({name:slot.slice(1,-1),value});
    return text.slice(start,end);
  });
  return {terms,standard,incomplete};
}

function labeled(text:string):Choice[]{
  const match=/^(landlord|lessor|tenant|lessee|guarantor|premises|property address|permitted use|lease term|term|base rent|monthly rent|monthly base rent|annual rent|security deposit|commencement date|expiration date|effective date|possession date|rent commencement date|rent|square footage|rentable area|lease date)\s*[:–—]\s*(.{1,150})$/i.exec(text);
  return match?[{name:match[1],value:match[2]}]:[];
}
function grams(ws:string[]){
  const result=new Set<string>();
  for(let i=2;i<ws.length;i++)result.add(ws[i-2]+" "+ws[i-1]+" "+ws[i]);
  return result;
}
type Hit={candidate:Candidate;start:number;end:number;score:number};
function locate(body:Paragraph[],candidates:Candidate[],warnings:string[]){
  const chunks=body.map(p=>words(p.text));
  const index=new Map<string,number[]>();
  chunks.forEach((ws,i)=>{
    for(const g of grams(ws)){
      const ids=index.get(g)??[];
      if(ids.length<101)ids.push(i);
      index.set(g,ids);
    }
  });
  const hits:Hit[]=[];
  let work=0;
  for(const candidate of candidates){
    const target=grams(candidate.words);
    if(target.size<2)continue;
    const near=new Map<number,number>();
    for(const g of target){
      const ids=index.get(g);
      if(ids&&ids.length<=100)for(const i of ids)near.set(i,(near.get(i)??0)+1);
    }
    // Evaluate adjoining paragraphs together so Word's paragraph boundaries can differ from the template.
    for(const [start,shared] of near){
      if(shared<2&&chunks[start].length>4)continue;
      let overlap=0;
      const seen=new Set<string>();
      let tail:string[]=[];
      for(let end=start;end<body.length&&end<start+50;end++){
        if((work+=chunks[end].length)>6000000){
          warnings.push("Matching limit reached. Check all unassigned passages manually.");
          return hits;
        }
        const ws=tail.concat(chunks[end]);
        tail=ws.slice(-2);
        for(const g of grams(ws)){
          if(!seen.has(g)&&target.has(g))overlap++;
          seen.add(g);
        }
        const score=2*overlap/(target.size+seen.size);
        if(score>=.49&&overlap>=Math.min(4,target.size))hits.push({candidate,start,end,score});
        if(seen.size>target.size*1.8||(!near.has(end)&&chunks[end].length>15))break;
      }
    }
  }
  return hits;
}

function reconcile(document:WordDraft,candidates:Candidate[],warnings:string[]){
  const hits=locate(document.body,candidates,warnings);
  const used=new Set<number>(),best=new Map<number,Hit>(),byStart=new Map<number,Hit[]>();
  hits.sort((a,b)=>b.score-a.score||b.candidate.words.length-a.candidate.words.length);
  for(const hit of hits){
    const list=byStart.get(hit.start)??[];
    list.push(hit);byStart.set(hit.start,list);
    if(used.has(hit.start))continue;
    let free=true;
    for(let n=hit.start;n<=hit.end;n++)if(used.has(n))free=false;
    if(!free)continue;
    best.set(hit.start,hit);
    for(let n=hit.start;n<=hit.end;n++)used.add(n);
  }
  const findings:Finding[]=[];
  const seen=new Set<string>();
  document.body.forEach((p,i)=>{
    const hit=best.get(i);
    if(!hit){
      if(!used.has(i))findings.push({location:p.location,text:p.text,terms:labeled(tidy(p.text)),elections:[],change:false,uncertain:true,
        notes:["No reliable match. Check for added wording, a heading, a deal term or an external provision."]});
      return;
    }
    const {candidate:c,end,score}=hit;
    const text=tidy(document.body.slice(i,end+1).map(row=>row.text).join(" "));
    const location=p.location+(end===i?"":" – "+document.body[end].location);
    const {standard,terms,incomplete}=fill(c.text,text);
    const notes:string[]=[];
    const alternatives=byStart.get(i)!.filter(h=>h.end===end&&h.candidate!==c&&score-h.score<.035&&
      (standard!==text||fill(h.candidate.text,text).standard===text));
    const ambiguous=alternatives.some(h=>h.candidate.id!==c.id);
    if(ambiguous)notes.push("Several clauses match. Verify the suggested reference.");
    if(score<.72&&standard!==text)notes.push("Partial wording match. Verify the alignment.");
    if(incomplete)notes.push("Some fields could not be isolated. Check placeholders and surrounding edits.");
    if(c.partial)notes.push("Check repeated entries, blanks or incomplete template logic.");
    if(c.ambiguous||alternatives.length)notes.push("More than one selection may explain this passage.");
    if(seen.has(c.id))notes.push("Repeated reference. Check for duplication.");
    seen.add(c.id);
    const elections=(score<.72&&!text.includes(standard))||ambiguous?[]:c.choices.filter(choice=>
      alternatives.every(h=>h.candidate.choices.some(x=>key(x)===key(choice))));
    const change=standard!==text;
    if(terms.length&&terms.some(t=>!/^(?:[$\d.,%\s]+|[\d/-]+)$/.test(t.value)))
      notes.push("Check free-text values for embedded conditions or negotiated wording.");
    if(change&&terms.length)notes.push("Verify extracted values separately from the wording changes.");
    findings.push({location,text,standard,id:c.id,title:c.title,href:"/"+c.slug+"?v="+encodeURIComponent(c.number),
      terms:ambiguous?[]:terms,elections,notes,uncertain:notes.length>0,change});
  });
  return findings;
}

export function analyze(document:WordDraft,groups:Group[],selection:Baseline):Report{
  const warnings=[...document.warnings],candidates:Candidate[]=[];
  const references:Report["references"]=[];
  for(const group of groups){
    const v=group.versions.find(v=>v.id===selection.versions[group.slug]&&v.status==="approved");
    if(!v)continue;
    references.push({title:group.title,id:v.id,expected:selection.expected.includes(v.id),found:false});
    try{
      for(const form of variations(v)){
        candidates.push({...form,id:v.id,title:group.title,number:v.number,slug:group.slug,words:words(form.text.replace(slots," "))});
      }
    }catch{warnings.push("Could not render "+v.id+". Check this reference manually.");}
  }
  const findings=reconcile(document,candidates,warnings);
  // A table label is evidence only for an adjacent value in a different cell of the same row.
  const byLocation=new Map(findings.map(f=>[f.location,f]));
  for(const [i,p] of document.body.entries()){
    const next=document.body[i+1];
    if(!p.row||next?.row!==p.row||p.cell===next.cell)continue;
    const value=byLocation.get(next.location);
    if(!value||value.id||value.terms.length)continue;
    const pair=labeled(tidy(p.text).replace(/:$/,"")+": "+tidy(next.text));
    if(pair.length){
      value.terms=pair;
      value.notes.push("Table value linked to label at "+p.location+". Verify the row.");
    }
  }
  const options=new Map<string,Set<string>>();
  for(const f of findings)for(const c of f.elections){
    if(!options.has(c.name))options.set(c.name,new Set());
    options.get(c.name)!.add(c.value);
  }
  for(const f of findings)for(const c of f.elections)if(options.get(c.name)!.size>1){
    f.uncertain=true;f.notes.push("Different selections for "+c.name+" appear elsewhere. Verify scope.");
  }
  for(const p of document.other)findings.push({...p,terms:[],elections:[],notes:["Outside the main document body. Inspect separately."],change:false,uncertain:true});
  for(const ref of references){
    ref.found=findings.some(f=>f.id===ref.id);
    if(ref.expected&&!ref.found)findings.push({id:ref.id,title:ref.title,location:"Not located",text:"",terms:[],elections:[],
      change:true,uncertain:true,notes:["Expected clause not located. Confirm whether deleted, moved or extensively rewritten."]});
  }
  return {name:document.name,paragraphs:document.body.length,at:new Date().toISOString(),warnings,findings,references};
}
// A supplied reference establishes expected occurrences, never approval of its wording.
export function checkReference(report:Report,prior:Report){
  report.warnings.push("Expected clauses also include matches in "+prior.name+". This file supplies scope and order only. The wording comparison uses approved library versions.");
  for(const warning of prior.warnings)report.warnings.push("Reference file · "+warning);
  const before=prior.findings.filter(f=>!!f.id&&!!f.text&&!f.uncertain);
  const unmatched=prior.findings.length-before.length;
  if(unmatched)report.warnings.push(unmatched+" uncertain or unmatched reference passages excluded from the expected list. Check these in the reference file.");
  const current=report.findings.filter(f=>!!f.id&&!!f.text);
  let last=-1;
  const counts=new Map<string,number>();
  for(const old of before){
    const id=old.id!;
    const ref=report.references.find(r=>r.id===id)!;
    ref.expected=true;
    const n=counts.get(id)??0;
    counts.set(id,n+1);
    const found=current.filter(f=>f.id===id)[n];
    if(!found){
      if(!n&&report.findings.some(f=>f.id===id&&!f.text))continue;
      report.findings.push({id,title:old.title,location:"Reference "+old.location,href:old.href,text:"",
        terms:[],elections:[],uncertain:true,change:true,notes:["Expected passage not located in the draft. Check for a deletion or rewrite."]});
      continue;
    }
    const index=current.indexOf(found);
    if(index<last){
      found.notes.push("Order differs from the reference at "+old.location+". Check for a moved clause.");
      found.uncertain=true;
    }
    last=Math.max(last,index);
  }
}

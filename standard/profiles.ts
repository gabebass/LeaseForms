import {interviewView,type Answers,type Interview} from "./interview.mjs";
import type {Ledger} from "./intake";

export type Role="Lessor"|"Lessee";
export type Book={name:string;property:string;notes:string;values:Record<string,string|boolean>};
export type Profile={role:Role;name:string;kind:string;entity:string;provider?:boolean;address:string[];signers:{name:string;title:string}[];books:Book[]};
export type Saved={id:string;revision:string;profile:Profile};
export type Selection={party:boolean;book:number;fields:string[]};
export type Source={id:string;revision:string;date:string;role:Role;name:string;recordId?:string;book?:string;property?:string;notes?:string;fields:string[]};
export const address=["Address1","Address2","City","State","Zipcode"];
export const roleLabel={Lessor:"Landlord",Lessee:"Tenant"};
export const equipment=["HVAC maintenance","HVAC repair","HVAC replacement","HVAC reimbursement"];
export const display=(value:string|boolean)=>typeof value==="boolean"?value?"Yes":"No":value;

export function preferences(spec:Interview){
  const repeat=new Set<string>();
  const options=new Map<string,{group:string;choices:string[];boolean:boolean}>();
  for(const g of spec.groups){
    if(g.repeat||g.parent&&repeat.has(g.parent)){repeat.add(g.id);continue;}
    if(g.id==="transaction")continue;
    for(const f of g.fields){
      if(f.inclusion==="never"||f.type==="dialog"||f.type==="date"||f.answerSource==="calculated")continue;
      options.set(f.id,{group:g.label,choices:f.type==="trueFalse"?["Yes","No"]:f.options,boolean:f.type==="trueFalse"});
    }
  }
  if(spec.equipment.length)for(const id of equipment)
    options.set(id,{group:"Equipment",choices:id===equipment[3]?[]:["Landlord","Tenant"],boolean:false});
  return options;
}

export function validate(p:Profile){
  const text=(v:string,max=500)=>typeof v==="string"&&v.length<=max;
  const list=(v:unknown[],max:number)=>Array.isArray(v)&&v.length<=max;
  if(!p||!["Lessor","Lessee"].includes(p.role)||!text(p.name,200)||!p.name.trim()||
    !["","Entity","Individual"].includes(p.kind)||(p.provider!==undefined&&(p.role!=="Lessee"||typeof p.provider!=="boolean"))||!text(p.entity,2000)||!list(p.address,5)||p.address.length!==5||
    !p.address.every(x=>text(x))||!list(p.signers,50)||p.signers.some(s=>!text(s.name)||!s.name.trim()||!text(s.title))||
    (p.kind!=="Entity"&&(p.entity||p.signers.length))||!list(p.books,50))throw Error("Invalid profile");
  const names=new Set<string>();
  for(const b of p.books){
    if(!text(b.name,120)||!b.name.trim()||names.has(b.name.trim().toLowerCase())||!text(b.property)||!text(b.notes,5000)||
      !b.values||Array.isArray(b.values)||typeof b.values!=="object"||Object.keys(b.values).length>200||
      Object.entries(b.values).some(([k,v])=>!k||k.length>160||Object.hasOwn(Object.prototype,k)||typeof v!=="boolean"&&(!text(v,2000)||!v.trim())))
      throw Error("Invalid playbook");
    names.add(b.name.trim().toLowerCase());
  }
}

export function capture(role:Role,row:Answers={}):Profile{
  const get=(id:string)=>String(row[role+" "+id]??"");
  return {role,...(role==="Lessee"&&typeof row["Lessee Healthcare Provider"]==="boolean"?{provider:row["Lessee Healthcare Provider"]}:{}),name:get("Name"),kind:get("Type"),entity:get("Entity Description"),address:address.map(get),
    signers:((row["Signers for "+role+" Entity"]??[]) as Answers[]).map(s=>({
      name:String(s["Signer for "+role+" Entity"]??""),title:String(s["Title of Signer for "+role+" Entity"]??"")})),books:[]};
}

export function applyProfile(spec:Interview,answers:Answers,ledger:Ledger,saved:Saved,choice:Selection){
  const p=saved.profile,r=p.role,book=p.books[choice.book];
  validate(p);
  if(typeof choice.party!=="boolean"||!Number.isInteger(choice.book)||choice.book< -1||
    (!book&&choice.book!==-1)||(!choice.party&&!book)||!Array.isArray(choice.fields)||
    choice.fields.length>200||new Set(choice.fields).size!==choice.fields.length)throw Error("Check your selection.");
  const next=structuredClone(answers),intake=structuredClone(ledger);
  const source:Source={date:new Date().toISOString(),id:saved.id,revision:saved.revision,name:p.name,role:r,fields:[]};
  const collection=r+"s",name=r+" Name",signers="Signers for "+r+" Entity";
  const parties=(next[collection]??[]) as Answers[];
  const matches=parties.filter(row=>String(row[name]??"").trim().toLowerCase()===p.name.trim().toLowerCase());
  if(matches.length>1)throw Error("Multiple parties have this name. Resolve duplicates first.");
  if(!choice.party&&!matches.length)throw Error("Add this party before applying its playbook.");
  const row=matches[0]??{_recordId:crypto.randomUUID()};
  const additions:Answers={};
  const kept:string[]=[];
  if(choice.party){
    if(!matches.length)next[collection]=[...parties,row];
    const set=(key:string,value:string|boolean|Answers[])=>{
      if(typeof value!=="boolean"&&!value.length)return;
      if(row[key]!==undefined){
        if(JSON.stringify(row[key])!==JSON.stringify(value))kept.push(key);
        return;
      }
      additions[key]=value;row[key]=value;
    };
    if(p.kind&&row[r+" Type"]&&row[r+" Type"]!==p.kind)throw Error("Party types conflict. Check the name and type.");
    set(name,p.name.trim());set(r+" Type",p.kind);
    if(p.provider!==undefined){
      if(spec.groups.some(g=>g.fields.some(f=>f.id==="Lessee Healthcare Provider"&&f.inclusion!=="never")))set("Lessee Healthcare Provider",p.provider);
      else kept.push("Healthcare status unavailable on this layout");
    }
    address.forEach((a,i)=>set(r+" "+a,p.address[i]));
    if(p.kind==="Entity"){
      set(r+" Entity Description",p.entity);
      set(signers,p.signers.map(s=>({_recordId:crypto.randomUUID(),["Signer for "+r+" Entity"]:s.name,
        ...(s.title?{["Title of Signer for "+r+" Entity"]:s.title}:{})})));
    }
  }
  source.recordId=String(row._recordId??"");
  source.fields=Object.keys(additions);
  const options=preferences(spec);
  if(book){
    source.book=book.name;source.property=book.property;source.notes=book.notes;
  }
  for(const key of choice.fields){
    const option=options.get(key),v=book?.values[key];
    if(!option||v===undefined||option.boolean!==(typeof v==="boolean")||
      option.choices.length&&!option.choices.includes(display(v)))throw Error("Check preferences against the draft template.");
    if(equipment.includes(key))intake.decisions[key]=String(v);
    else next[key]=v;
    source.fields.push(key);
  }
  if(intake.decisions[equipment[3]]&&intake.decisions[equipment[2]]!=="Landlord")
    throw Error("Reimbursement requires landlord replacement. Review equipment decisions.");
  const clean=interviewView(spec,next).answers;
  // An election must never silently erase a dependent answer or drop a hidden preference.
  if(choice.fields.some(key=>!equipment.includes(key)&&!Object.hasOwn(clean,key)))throw Error("Check the visibility of the selected fields.");
  for(const key of Object.keys(next)){
    if(!same(next[key],clean[key]))throw Error("This selection would hide or discard an answer in "+key+". Check the guided form or deselect that preference.");
  }
  if(!source.fields.length&&!book)throw Error("This party already has these details. Existing answers are kept.");
  (intake.sources??=[]).push(source);
  return {answers:clean,intake,kept,source};
}

function same(a:unknown,b:unknown):boolean{
  if(a===b)return true;
  if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;
  return Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>same(v,(b as Record<string,unknown>)[k]));
}

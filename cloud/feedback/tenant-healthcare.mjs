import {fieldAdmin} from "./field-admin.mjs";
import {sharedAdmin} from "./shared-admin.mjs";

const status="Lessee Healthcare Provider";
const election="Include Healthcare Tenant Provisions";

// Run inside a transaction for a specifically approved publication. Do not overwrite editorial work.
export async function publishTenantHealthcare(db,owner,expectedLayout){
  if(!(await db.query("SELECT 1 FROM standard_clause_owner WHERE account_id=$1 FOR SHARE",[owner])).rows.length)
    throw Error("Owner required");
  const current=(await fieldAdmin(db,{action:"fields"},owner)).data.fields;
  if(current.draft||current.layout!==expectedLayout)throw Error("Review the current layout first");
  const model=structuredClone(current.published);
  const tenant=model.groups.find(g=>g.repeat==="Lessees");
  const use=model.groups.find(g=>g.id==="premises.use");
  if(!tenant||tenant.parent||!use?.fields.includes(election)||model.fields.some(f=>f.id===status))
    throw Error("Unexpected tenant layout");
  const root="tenant-information";
  const group=(id,label,parent,fields)=>({id,label,parent,fields,repeat:null,repeatable:false,condition:null,expected:null});
  model.groups.splice(model.groups.indexOf(tenant),0,group(root,tenant.label,null,[]));
  tenant.label="Lessee details";
  tenant.parent=root;
  tenant.fields.splice(tenant.fields.indexOf("Lessee Type")+1,0,status);
  model.fields.push({id:status,elementKind:"fact",type:"trueFalse",options:[],inclusion:"always"});
  use.fields=use.fields.filter(id=>id!==election);
  model.groups.push(group(root+".healthcare","Healthcare provisions",root,[election]));
  const command={model,base:current.fingerprint,token:null};
  const save=await fieldAdmin(db,{...command,action:"saveFields"},owner);
  if(save.status!==200)throw Error("Could not stage tenant layout");
  const published=await fieldAdmin(db,{...command,token:save.data.fields.draft.token,action:"approveFields"},owner);
  if(published.status!==200)throw Error("Could not publish tenant layout");
  const q={id:status,fieldRevision:1,revision:1,token:null,label:"Is this lessee a healthcare provider?",
    help:"Record this separately for each lessee. Confirm whether to include healthcare provisions once for the lease."};
  const saved=await sharedAdmin(db,{...q,action:"saveQuestion"},owner);
  if(saved.status!==200)throw Error("Could not stage provider question");
  const entry=saved.data.library.find(f=>f.id===status);
  const approved=await sharedAdmin(db,{...q,action:"approveQuestion",token:entry.draft.token,uses:entry.uses},owner);
  if(approved.status!==200)throw Error("Could not publish provider question");
  return published.data.fields.layout;
}

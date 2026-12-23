import {templateFamilies} from "./taxonomy.mjs";

export async function publicTemplates(db){
  const {rows}=await db.query(`SELECT code,revision,name,description,status FROM document_templates
    WHERE status IN ('available','planned') ORDER BY position,name,code`);
  return rows;
}

const invalid={status:422,data:{error:"Invalid template"}};
const conflict={status:409,data:{error:"Template changed"}};

// The caller owns the transaction and has checked the current owner grant.
export async function templateAdmin(db,{op,template},owner){
  if(op==="save"){
    if(!template||typeof template!=="object")return invalid;
    const {code,revision,position,status,workflow}=template;
    const name=typeof template.name==="string"?template.name.trim().replace(/\s+/g," "):"";
    const description=typeof template.description==="string"?template.description.trim():"";
    if(typeof code!=="string"||!/^[a-z][a-z0-9-]{0,63}$/.test(code)||
      !Number.isInteger(revision)||revision<0||!name||name.length>120||!description||description.length>600||
      !Number.isInteger(position)||position<0||position>99999||!["available","planned","hidden"].includes(status)||
      ![null,"commercial-lease"].includes(workflow)||(status==="available"&&!workflow))return invalid;
    // Serialize name uniqueness and optimistic revision checks, including new codes.
    await db.query("LOCK TABLE document_template_versions IN SHARE ROW EXCLUSIVE MODE");
    const {rows}=await db.query("SELECT code,revision FROM document_templates WHERE code=$1 OR lower(name)=lower($2)",[code,name]);
    if(rows.some(r=>r.code!==code))return invalid;
    if((rows[0]?.revision??0)!==revision)return conflict;
    await db.query(`INSERT INTO document_template_versions
      (code,revision,name,description,position,status,workflow,changed_by)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[code,revision+1,name,description,position,status,workflow,owner]);
  }else if(op!=="list")return invalid;
  const {rows}=await db.query(`SELECT code,revision,name,description,position,status,workflow,changed_at AS changed
    FROM document_template_versions ORDER BY code,revision DESC`);
  return {status:200,data:{versions:rows.map(v=>({...v,families:templateFamilies(v.code)}))}};
}

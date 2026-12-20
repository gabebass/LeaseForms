import { randomUUID } from "node:crypto";
const chunk=524288;
const bucket=process.env.LEASE_DOCUMENT_BUCKET;
const host="https://storage.googleapis.com";
const base="/storage/v1/b/"+encodeURIComponent(bucket)+"/o";
const object=id=>"originals/"+id;
const fail=status=>({status,data:{error:"Document unavailable"}});
const options=()=>({redirect:"error",signal:AbortSignal.timeout(8000)});
async function auth(){
  if(!bucket)throw Error("Document storage not configured");
  const r=await fetch("http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
    {...options(),headers:{"Metadata-Flavor":"Google"}});
  if(!r.ok)throw Error("Storage identity unavailable");
  return {Authorization:"Bearer "+(await r.json()).access_token};
}

// Never expose a resumable session URI to clients or logs.
export const cloudStorage={
  async start(id,size){
    const r=await fetch(host+"/upload"+base+"?uploadType=resumable&ifGenerationMatch=0&name="+encodeURIComponent(object(id)),{
      ...options(),method:"POST",headers:{...await auth(),"Content-Type":"application/json",
        "X-Upload-Content-Length":String(size),"X-Upload-Content-Type":"application/octet-stream"},
      body:JSON.stringify({contentType:"application/octet-stream",cacheControl:"private, no-store"})});
    const url=r.headers.get("location");
    if(!r.ok||!url||new URL(url).origin!==host)throw Error("Cannot start upload");
    return url;
  },
  async write(url,id,offset,size,data){
    if(new URL(url).origin!==host)throw Error("Unknown storage endpoint");
    const end=offset+data.length-1;
    // GCS acknowledges each nonfinal chunk with 308 Resume Incomplete.
    // Read that status without either rejecting it or following redirects.
    const r=await fetch(url,{...options(),redirect:"manual",method:"PUT",headers:{"Content-Type":"application/octet-stream",
      "Content-Range":"bytes "+offset+"-"+end+"/"+size},body:data});
    if(end+1<size){
      if(r.status!==308||r.headers.get("range")!=="bytes=0-"+end)throw Error("Incomplete transfer");
      return null;
    }
    if(!r.ok)throw Error("Storage write failed");
    const meta=await r.json();
    if(meta.name!==object(id)||Number(meta.size)!==size||!meta.generation)throw Error("Unexpected object");
    return meta.generation;
  },
  async read(id,generation,offset,size){
    const r=await fetch(host+base+"/"+encodeURIComponent(object(id))+"?alt=media&generation="+encodeURIComponent(generation),
      {...options(),headers:{...await auth(),Range:"bytes="+offset+"-"+(offset+size-1)}});
    if(!r.ok)throw Error("Storage read failed");
    const bytes=Buffer.from(await r.arrayBuffer());
    if(bytes.length!==size)throw Error("Unexpected document size");
    return bytes;
  }
};

function validHeader(name,b){
  if(/\.pdf$/i.test(name))return b.subarray(0,5).toString()==="%PDF-";
  if(/\.docx$/i.test(name))return b.subarray(0,4).equals(Buffer.from([80,75,3,4]));
  return /\.txt$/i.test(name)&&!b.includes(0);
}

export async function documentPart(db,req,storage=cloudStorage){
  const {owner,id,operation,offset,documentId}=req;
  if(!Number.isInteger(offset)||offset<0||offset>=5000000||offset%chunk!==0)return fail(400);
  const start=operation==="upload"&&offset===0;
  if(!start&&(typeof documentId!=="string"||!(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/).test(documentId)))return fail(400);
  const {rows:[lease]}=await db.query("SELECT revision FROM lease_interviews WHERE id=$1 AND owner_id=$2",[id,owner]);
  if(!lease)return fail(404);
  if(operation==="upload"&&lease.revision!==req.revision)return fail(409);
  let file;
  if(!start){
    const result=await db.query("SELECT id,size,session_uri,generation,received FROM lease_documents WHERE lease_id=$1 AND id=$2",[id,documentId]);
    file=result.rows[0];
    if(!file||offset>=file.size)return fail(404);
  }
  if(operation==="download"){
    if(!file.generation)return fail(404);
    const data=await storage.read(file.id,file.generation,offset,Math.min(chunk,file.size-offset));
    return {status:200,data:{bytes:data.toString("base64")}};
  }
  if(operation!=="upload"||typeof req.bytes!=="string"||req.bytes.length>700000)return fail(400);
  const bytes=Buffer.from(req.bytes,"base64");
  if(start){
    const {name,size,sha256}=req;
    if(typeof name!=="string"||!name.trim()||name.length>180||/[\x00-\x1f/\\]/.test(name)||
      !Number.isInteger(size)||size<1||size>5000000||bytes.length!==Math.min(chunk,size)||
      typeof sha256!=="string"||!/^[0-9a-f]{64}$/.test(sha256)||!validHeader(name,bytes))return fail(400);
    const prior=await db.query("SELECT id,name,size,sha256,created_at AS saved FROM lease_documents WHERE lease_id=$1 AND name=$2 AND sha256=$3 AND size=$4 AND generation IS NOT NULL",[id,name,sha256,size]);
    if(prior.rows.length)return {status:200,data:{original:prior.rows[0]}};
    await db.query("DELETE FROM lease_documents WHERE lease_id=$1 AND generation IS NULL AND created_at<now()-interval '1 day'",[id]);
    const count=await db.query("SELECT count(*) AS n FROM lease_documents WHERE lease_id=$1",[id]);
    if(Number(count.rows[0].n)>=100)return fail(429);
    const uid=randomUUID();
    const session=await storage.start(uid,size);
    await db.query("INSERT INTO lease_documents(id,lease_id,name,size,sha256,session_uri) VALUES($1,$2,$3,$4,$5,$6)",[uid,id,name,size,sha256,session]);
    file={id:uid,session_uri:session,size,received:0};
  }
  if(file.generation||offset!==file.received||bytes.length!==Math.min(chunk,file.size-offset))return fail(409);
  const generation=await storage.write(file.session_uri,file.id,offset,file.size,bytes);
  const result=await db.query(
    "UPDATE lease_documents SET received=$3,generation=$4,session_uri=CASE WHEN $4::text IS NULL THEN session_uri ELSE NULL END "+
    "WHERE lease_id=$1 AND id=$2 AND received=$5 AND generation IS NULL RETURNING id,name,size,sha256,created_at AS saved",
    [id,file.id,offset+bytes.length,generation,offset]);
  if(!result.rows.length)return fail(409);
  return {status:200,data:generation?{original:result.rows[0]}:{documentId:file.id}};
}

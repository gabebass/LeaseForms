"use client";

import {useState} from "react";
import {transfer} from "./document-actions";
import type {Original,Source} from "@/standard/intake";
import {readLOI} from "./upload";

const chunk=524288;
async function checksum(file:Blob){
  const hash=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
}

export async function retain(id:string,revision:string,file:File,progress:(message:string)=>void){
  const sha256=await checksum(file);
  let documentId:string|undefined;
  for(let offset=0;offset<file.size;offset+=chunk){
    progress("Saving original · "+Math.floor(100*offset/file.size)+"%");
    const bytes=new Uint8Array(await file.slice(offset,offset+chunk).arrayBuffer());
    let text="";
    for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const result=await transfer(id,{operation:"upload",revision,documentId,sha256,offset,
      size:file.size,name:file.name,bytes:btoa(text)});
    if(result.original)return result.original;
    if(!result.documentId)throw Error(result.error||"Incomplete upload.");
    documentId=result.documentId;
  }
  throw Error("The original could not be saved.");
}

async function retrieve(id:string,item:Original){
  const bytes=new Uint8Array(item.size);
  for(let offset=0;offset<item.size;offset+=chunk){
    const result=await transfer(id,{operation:"download",documentId:item.id,offset});
    if(!result.bytes)throw Error(result.error||"Incomplete file.");
    bytes.set(Uint8Array.from(atob(result.bytes),s=>s.charCodeAt(0)),offset);
  }
  const file=new File([bytes],item.name,{type:"application/octet-stream"});
  if(await checksum(file)!==item.sha256)throw Error("File verification failed. Retry the download.");
  return file;
}

function SavedFile({id,item}:{id:string;item:Original}){
  const [busy,setBusy]=useState(false);
  const [error,fail]=useState("");
  const [preview,show]=useState<Source>();
  async function load(download:boolean){
    setBusy(true);fail("");
    try{
      const file=await retrieve(id,item);
      if(!download){show(await readLOI(file));return;}
      const link=document.createElement("a");
      link.href=URL.createObjectURL(file);link.download=item.name;
      document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch(e){fail(e instanceof Error?e.message:"Unable to open this file.");}
    finally{setBusy(false);}
  }
  return <section className="saved-file">
    <strong>{item.name}</strong>
    <small>{Math.ceil(item.size/1024)} KB · {new Date(item.saved).toUTCString()}</small>
    <div className="term-actions">
      <button className="outline" disabled={busy} onClick={()=>preview?show(undefined):load(false)}>{preview?"Close preview":"Review text"}</button>
      <button className="inline" disabled={busy} onClick={()=>load(true)}>Download original</button>
    </div>
    {busy&&<small role="status">Retrieving and verifying…</small>}
    {error&&<p role="alert">{error}</p>}
    {preview&&<div className="excerpt" tabIndex={0}><small>Text preview · download for original formatting</small>
      {preview.pages.map((page,i)=><div key={i}><small>Page {i+1}</small>{page||"No readable text"}</div>)}</div>}
  </section>;
}

export default function Documents({id,items,sources}:{id:string;items:Original[];sources:Source[]}){
  const older=sources.filter(s=>!s.originalId);
  if(!items.length&&!older.length)return null;
  return <section className="paper term-card originals">
    <h3>Lease documents</h3>
    {items.map(item=><SavedFile key={item.id} id={id} item={item}/>)}
    {older.map((s,i)=><details key={i}><summary>{s.name} · text only</summary>
      <small>The original was not retained for this earlier upload.</small>
      {s.pages.map((text,j)=><p className="excerpt" key={j}>{text}</p>)}</details>)}
  </section>;
}

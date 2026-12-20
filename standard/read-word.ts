import {unzipSync} from "fflate";

export type Paragraph={location:string;text:string;row?:number;cell?:number};
export type WordDraft={name:string;body:Paragraph[];other:Paragraph[];warnings:string[]};

const ns=["http://schemas.openxmlformats.org/wordprocessingml/2006/main","http://purl.oclc.org/ooxml/wordprocessingml/main"];
const isWord=(e:Element)=>ns.includes(e.namespaceURI??"");
const unsupported="Choose a readable, unencrypted Word .docx file.";
export async function readWord(file:File):Promise<WordDraft>{
  if(!/\.docx$/i.test(file.name)||!file.size||file.size>12000000)throw Error("Choose a Word .docx file up to 12 MB. Convert older .doc files in Word first.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  const warnings=new Set<string>(),body:Paragraph[]=[],other:Paragraph[]=[];
  let size=0,count=0;
  const names=new Set<string>();
  let parts:Record<string,Uint8Array>;
  try{
    parts=unzipSync(bytes,{filter:entry=>{
      if(++count>2000)throw Error();
      if(/^word\/(media|embeddings)\//i.test(entry.name))warnings.add("Images and embedded objects require visual review in Word.");
      if(!/^word\/(document|header\d*|footer\d*|footnotes|endnotes|comments)\.xml$/.test(entry.name))return false;
      size+=entry.originalSize;
      if(size>16000000||names.has(entry.name))throw Error();
      names.add(entry.name);
      return true;
    }});
  }catch{throw Error("Invalid, encrypted or oversized Word archive. Save a smaller .docx copy.");}
  if(!parts["word/document.xml"])throw Error(unsupported);
  let chars=0;
  for(const [path,xml] of Object.entries(parts)){
    const text=new TextDecoder("utf-8",{fatal:true}).decode(xml);
    if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error(unsupported);
    const doc=new DOMParser().parseFromString(text,"application/xml");
    const main=path==="word/document.xml";
    const root=doc.documentElement;
    if(doc.querySelector("parsererror")||!isWord(root)||(main&&root.localName!=="document"))throw Error(unsupported);
    const part=path.slice(5,-4);
    if(main&&!doc.getElementsByTagNameNS("*","body").length)throw Error(unsupported);
    if(doc.getElementsByTagNameNS("*","altChunk").length)warnings.add("Embedded document parts were not interpreted. Inspect them in Word.");
    if(doc.getElementsByTagNameNS("*","instrText").length)warnings.add("Field results are shown as saved. Verify cross-references and calculated fields.");
    if(["del","ins","moveFrom","moveTo","delText"].some(k=>doc.getElementsByTagNameNS("*",k).length))
      warnings.add("Tracked changes detected. The comparison uses inserted text and excludes deleted or moved-from text. Verify revisions in Word.");
    const rows=new Map(Array.from(doc.getElementsByTagNameNS("*","tr"),(row,i)=>[row,i+1]));
    const cells=new Map(Array.from(doc.getElementsByTagNameNS("*","tc"),(cell,i)=>[cell,i+1]));
    let number=0;
    for(const p of Array.from(doc.getElementsByTagNameNS("*","p"))){
      if(!isWord(p))continue;
      number++;
      let box=false,skip=false;
      let row:number|undefined,cell:number|undefined;
      for(let a=p.parentElement;a;a=a.parentElement){
        if(a.localName==="txbxContent")box=true;
        if(a.localName==="tc")cell??=cells.get(a);
        if(a.localName==="tr")row??=rows.get(a);
        if(["del","moveFrom","Fallback"].includes(a.localName))skip=true;
      }
      if(skip)continue;
      const buf:string[]=[];
      const walker=doc.createTreeWalker(p,NodeFilter.SHOW_ELEMENT,{
        acceptNode(n){
          const e=n as Element;
          if(["del","moveFrom","Fallback","p"].includes(e.localName))return NodeFilter.FILTER_REJECT;
          return isWord(e)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP;
        }
      });
      for(let n=walker.nextNode();n;n=walker.nextNode()){
        const tag=(n as Element).localName;
        if(tag==="t")buf.push(n.textContent??"");
        if(["br","cr","tab"].includes(tag))buf.push(" ");
        if(tag==="noBreakHyphen")buf.push("-");
        if(tag==="sym")warnings.add("Symbol font characters require visual review.");
      }
      const value=buf.join("").trim();
      if(!value)continue;
      chars+=value.length;
      if(chars>600000||body.length+other.length>=4500||value.length>60000)
        throw Error("Document exceeds the review limit of 600,000 characters, 4,500 paragraphs or 60,000 characters per paragraph. Split it into parts.");
      const location=(main?"":part+" ")+"¶"+number+(cell?" · table":"")+(box?" · text box":"");
      (main&&!box?body:other).push({location,text:value,row,cell});
    }
  }
  if(!body.length)throw Error("No editable document text found. Scanned pages require text recognition before comparison.");
  if(other.length)warnings.add("Headers, footers, notes, comments and text boxes are listed separately for manual review.");
  return {name:file.name,body,other,warnings:[...warnings]};
}

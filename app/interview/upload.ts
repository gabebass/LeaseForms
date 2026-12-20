import type {Source} from "@/standard/intake";

// Read only text locally. Never upload binaries, follow relationships or insert document markup.
export async function readLOI(file:File):Promise<Source>{
  if(!file.size || file.size>5000000 || file.name.length>180)throw Error("Choose a nonempty file up to 5 MB with a shorter name.");
  const bytes=new Uint8Array(await file.arrayBuffer());
  let pages:string[];
  if(/\.pdf$/i.test(file.name)){
    const {getDocumentProxy,extractText}=await import("unpdf");
    const pdf=await getDocumentProxy(bytes);
    try{
      if(pdf.numPages>40)throw Error("Please upload at most 40 pages.");
      pages=(await extractText(pdf,{mergePages:false})).text;
    }finally{await pdf.loadingTask.destroy();}
  }else if(/\.docx$/i.test(file.name)){
    const {unzipSync}=await import("fflate");
    const xml=unzipSync(bytes,{filter:f=>f.name==="word/document.xml"&&f.originalSize<6000000})["word/document.xml"];
    if(!xml)throw Error("Cannot read the main Word document.");
    const body=new TextDecoder().decode(xml);
    if(/<!DOCTYPE/i.test(body))throw Error("Unsupported Word document.");
    const doc=new DOMParser().parseFromString(body,"application/xml");
    if(doc.querySelector("parsererror"))throw Error("Malformed Word file.");
    pages=[Array.from(doc.getElementsByTagNameNS("*","p"),p=>
      Array.from(p.getElementsByTagNameNS("*","t"),n=>n.textContent).join("")).join("\n")];
  }else if(/\.txt$/i.test(file.name))pages=[new TextDecoder("utf-8",{fatal:true}).decode(bytes)];
  else throw Error("Select a PDF, DOCX or TXT file.");
  pages=pages.map(p=>p.replaceAll("\0","").trim());
  if(!pages.some(Boolean))throw Error("No readable text. Paste the text or upload a searchable document.");
  if(pages.join("").length>60000)throw Error("Use an excerpt of up to 60,000 characters.");
  return {name:file.name,pages};
}

import {redirect} from "next/navigation";
import {auth} from "@/auth";
import {manageTerms} from "../actions";
import TermEditor,{NewTerm} from "./editor";
import taxonomy from "../../../cloud/feedback/taxonomy.json";
import "./terms.css";

export const metadata={title:"Defined Terms Library | LeaseForms"};

export default async function DefinedTerms(){
  const viewer=(await auth())?.standardViewer;
  if(!viewer)redirect("/sign-in?next=/admin/terms");
  const result=viewer.editor?await manageTerms({action:"terms",op:"list"}):{error:"Owner access required."};
  return <main className="shell term-library">
    <h1>Defined Terms Library</h1>
    {"error" in result?<p role="alert">{result.error}</p>:<>
      <p>Private drafts for owner review. Saving a revision leaves approved clauses and existing leases unchanged.</p>
      <NewTerm topics={taxonomy.flatMap(f=>f.topics.map(t=>({id:f.id+"."+t.id,label:f.name+" · "+t.name})))}/>
      <nav aria-label="Defined terms">{Array.from(new Map(result.data.map(t=>[t.id,t.name]))).map(([id,name])=>
        <a key={id} href={"#"+id}>{name}</a>)}</nav>
      {Array.from(new Set(result.data.map(t=>t.id))).map(id=>
        <TermEditor key={id} initial={result.data.filter(t=>t.id===id)}/>)}
    </>}
  </main>;
}

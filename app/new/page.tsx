import Link from "next/link";
import {readStandard} from "@/standard/library";
import type {Template} from "@/standard/templates";

export const metadata={title:"New document | LeaseForms"};
export default async function NewDocument({searchParams}:{searchParams:Promise<{changed?:string}>}){
  const templates=await readStandard<Template[]>("/templates");
  const available=templates.filter(t=>t.status==="available");
  const planned=templates.filter(t=>t.status==="planned");
  return <main className="shell lf-inner">
    <p className="lf-kicker">Templates</p><h1>New document</h1>
    {(await searchParams).changed&&<p role="alert">That template has changed or is unavailable. Review the current options below.</p>}
    <p>{available.length?"Choose the document you’re preparing.":"There are no available templates right now. You can still reopen saved documents."}</p>
    {!available.length&&<Link className="outline" href="/interview">My documents</Link>}
    {available.map(t=><Link key={t.code} className="lf-template" href={"/interview?new="+t.code} prefetch={false}>
      <div><h2>{t.name}</h2><p>{t.description}</p></div><span>Choose template →</span></Link>)}
    {!!planned.length&&<h2>Planned templates</h2>}
    {planned.map(t=><div className="lf-planned" key={t.code}><h3>{t.name}</h3><p>{t.description}</p></div>)}
  </main>;
}

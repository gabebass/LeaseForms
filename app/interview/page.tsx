import type {IntakeAvailability,UsageRow} from "@/standard/ai-models";
import type {Template} from "@/standard/templates";
import {readStandard} from "@/standard/library";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { backend, BackendError } from "@/standard/backend";
import { prepareInterview, type Answers } from "@/standard/interview.mjs";
import type {Ledger,Original} from "@/standard/intake";
import Profiles from "./profiles";
import {listProfiles} from "./profile-actions";
import InterviewForm from "./form";
import "./interview.css";

export const dynamic = "force-dynamic";
export const metadata = {title:"My documents | LeaseForms"};

type Lease = {templateName:string;id:string;title:string;updated:string};
export const maxDuration=60;
type Draft = {usage:UsageRow[];originals:Original[];intake:Ledger;title:string;revision:string;answers:Answers;snapshot:unknown};

export default async function InterviewPage({searchParams}:{searchParams:Promise<{lease?:string;new?:string;profiles?:string}>}) {
  const {lease,new:kind,profiles} = await searchParams;
  const id = typeof lease==="string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(lease) ? lease : "";
  const destination=profiles==="1"?"/interview?profiles=1":typeof kind==="string"?"/interview?new="+encodeURIComponent(kind):"/interview";
  const viewer = (await auth())?.standardViewer;
  if (!viewer || !/^(google|account):/.test(viewer.id))
    redirect("/sign-in?next="+encodeURIComponent(id?"/interview?lease="+id:destination));
  const owner = viewer.id;
  if(profiles==="1"){
    const [library,snapshot]=await Promise.all([listProfiles(),readStandard<unknown>("/interview")]);
    return <main className="shell deal"><Link href="/interview">← My documents</Link>
      <h1>Party profiles</h1><Profiles initial={library} spec={prepareInterview(snapshot)}/></main>;
  }
  const template=!id&&kind?(await readStandard<Template[]>("/templates")).find(t=>t.code===kind&&t.status==="available"):undefined;
  if(!id&&kind&&!template)redirect("/new?changed=1");
  const off={interview:false,extraction:false};
  const enabled=(id||template)&&process.env.OPENAI_API_KEY?.trim()
    ? await backend<IntakeAvailability>("/leases","POST",undefined,{operation:"availability",owner}).catch(()=>off)
    : off;
  if (id) {
    try {
      const draft = await backend<Draft>("/leases","POST",undefined,{operation:"open",owner,id});
      return <InterviewForm key={id} id={id} title={draft.title} initial={draft.answers} initialUsage={draft.usage??[]}
        originals={draft.originals??[]} initialIntake={draft.intake} enabled={enabled} revision={draft.revision} spec={prepareInterview(draft.snapshot)}/>;
    } catch (error) {
      if (error instanceof BackendError && error.status===404) notFound();
      throw error;
    }
  }
  async function create(form:FormData) {
    "use server";
    const user = (await auth())?.standardViewer;
    if(!template)redirect("/new");
    if (!user || user.id!==owner) redirect("/sign-in?next="+encodeURIComponent(destination));
    const title = String(form.get("title")??"").trim();
    if (!title || title.length>120) redirect(destination);
    const result = await backend<{id:string}>("/leases","POST",undefined,
      {owner:user.id,operation:"create",title,template:template.code,templateRevision:template.revision})
      .catch(error=>{
        if(error instanceof BackendError&&error.status===409)redirect("/new?changed=1");
        throw error;
      });
    redirect("/interview?lease="+result.id);
  }
  if(template)return <main className="shell deal my-leases">
    <Link href="/new" className="back-link">← All templates</Link>
    <div className="deal-head"><h1>{template.name}</h1>
      <p>{enabled.interview&&enabled.extraction?"Name your document, then describe the deal, upload a letter of intent or use the guided form.":
        enabled.interview?"Name your document, then describe the deal or use the guided form.":
        enabled.extraction?"Name your document, then upload a letter of intent or use the guided form.":"Name your document to explore standard clauses and fill out the guided form."} Drafts are private to this account.</p></div>
    <form className="paper" action={create}>
      <label>Document name<input name="title" required pattern=".*\S.*" maxLength={120}
        placeholder="e.g. Market Street · Suite 200" autoComplete="off"/></label>
      <button className="primary">Create document</button>
    </form>
  </main>;
  const leases = await backend<Lease[]>("/leases","POST",undefined,{owner,operation:"list"});
  return <main className="shell deal my-leases">
    <div className="deal-head deal-row"><h1>My documents</h1>
      <Link className="primary" href="/new">+ New document</Link></div>
    <p>Your drafts are private to this account. Select a document to continue.</p>
    <Link className="outline" href="/interview?profiles=1" prefetch={false}>Party profiles &amp; playbooks</Link>
    <h2>Saved drafts</h2>
    {!leases.length && <p>No saved drafts yet. Choose New document to begin.</p>}
    {leases.map(item=><Link className="paper" key={item.id} prefetch={false} href={"/interview?lease="+item.id}>
      <strong>{item.title}</strong><small>{item.templateName} · Updated {new Date(item.updated).toUTCString()} →</small>
    </Link>)}
  </main>;
}

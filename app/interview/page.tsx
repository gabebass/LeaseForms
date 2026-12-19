import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { backend, BackendError } from "@/standard/backend";
import { prepareInterview, type Answers } from "@/standard/interview.mjs";
import InterviewForm from "./form";
import "./interview.css";

export const dynamic = "force-dynamic";
export const metadata = {title:"My leases | LeaseForms"};

type Lease = {id:string;title:string;updated:string};
type Draft = {title:string;revision:string;answers:Answers;snapshot:unknown};

export default async function InterviewPage({searchParams}:{searchParams:Promise<{lease?:string}>}) {
  const {lease} = await searchParams;
  const id = typeof lease==="string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(lease) ? lease : "";
  const viewer = (await auth())?.standardViewer;
  if (!viewer || !/^(google|account):/.test(viewer.id))
    redirect("/sign-in?next="+encodeURIComponent(id?"/interview?lease="+id:"/interview"));
  const owner = viewer.id;
  if (id) {
    try {
      const draft = await backend<Draft>("/leases","POST",undefined,{operation:"open",owner,id});
      return <InterviewForm key={id} id={id} title={draft.title} initial={draft.answers}
        revision={draft.revision} spec={prepareInterview(draft.snapshot)}/>;
    } catch (error) {
      if (error instanceof BackendError && error.status===404) notFound();
      throw error;
    }
  }
  async function create(form:FormData) {
    "use server";
    const user = (await auth())?.standardViewer;
    if (!user || user.id!==owner) redirect("/sign-in?next=/interview");
    const title = String(form.get("title")??"").trim();
    if (!title || title.length>120) redirect("/interview");
    const result = await backend<{id:string}>("/leases","POST",undefined,
      {owner:user.id,operation:"create",title});
    redirect("/interview?lease="+result.id);
  }
  async function logout() {
    "use server";
    await signOut({redirectTo:"/"});
  }
  const leases = await backend<Lease[]>("/leases","POST",undefined,{owner,operation:"list"});
  return <main className="shell deal my-leases">
    <div className="deal-row"><Link href="/">← Clause index</Link>
      <form action={logout}>{viewer.name} · <button className="inline">Sign out</button></form></div>
    <div className="deal-head"><h1>My leases</h1>
      <p>Your interviews are private to this account. Sign in on any device to continue.</p></div>
    <form className="paper" action={create}>
      <label>Lease name<input name="title" required pattern=".*\S.*" maxLength={120}
        placeholder="e.g. Market Street · Suite 200" autoComplete="off"/></label>
      <button className="primary">Start lease interview</button>
    </form>
    <h2>Saved interviews</h2>
    {!leases.length && <p>Start your first lease above. Changes save automatically.</p>}
    {leases.map(item=><Link className="paper" key={item.id} prefetch={false} href={"/interview?lease="+item.id}>
      <strong>{item.title}</strong><small>Updated {new Date(item.updated).toUTCString()} →</small>
    </Link>)}
  </main>;
}

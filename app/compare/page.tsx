import {auth} from "@/auth";
import {backend,BackendError} from "@/standard/backend";
import {notFound,redirect} from "next/navigation";
import Link from "next/link";
import {publicCatalog} from "@/standard/public-catalog";
import Review from "./review";
import DocumentReview from "./document-review";
import "./report.css";

export const maxDuration=90;
export const metadata={title:"Review by exception | LeaseForms"};
export default async function ComparePage({searchParams}:{searchParams:Promise<{version?:string;mode?:string;lease?:string}>}){
  const {version,mode,lease}=await searchParams;
  const single=!!version||mode==="clause";
  const groups=(await publicCatalog()).map(({title,slug,versions})=>({
    title,slug,versions:versions.filter(v=>v.status==="approved")
  })).filter(g=>g.versions.length).sort((a,b)=>a.title.localeCompare(b.title));
  let pins:string[]|undefined;
  if(!single&&lease){
    if(typeof lease!=="string"||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(lease))notFound();
    const owner=(await auth())?.standardViewer?.id;
    if(!owner)redirect("/sign-in?next="+encodeURIComponent("/compare?lease="+lease));
    try{
      const draft=await backend<{snapshot:{clauses:{id:string}[];expenseClauses?:{id:string}[];equipment?:{id:string}[]}}>("/leases","POST",undefined,{owner,operation:"open",id:lease});
      pins=[...draft.snapshot.clauses,...(draft.snapshot.expenseClauses??[]),...(draft.snapshot.equipment??[])].map(c=>c.id);
    }catch(e){
      if(e instanceof BackendError&&e.status===404)notFound();
      throw e;
    }
  }
  return <main className="shell lf-inner lf-compare">
    <p className="lf-kicker">Review by exception</p>
    <h1>{single?"Compare a draft clause":"Compare a Word draft"}</h1>
    <nav className="report-modes" aria-label="Comparison scope">
      <Link href="/compare" aria-current={!single?"page":undefined}>Full document</Link>
      <Link href="/compare?mode=clause" aria-current={single?"page":undefined}>Single clause</Link>
    </nav>
    {single?<><p>Choose the standard version the parties used. Match the deal terms and approved options, then check one clause at a time for different wording.</p>
      <Review groups={groups} initial={version}/></>:<DocumentReview key={lease??"catalog"} lease={lease} groups={groups} pins={pins}/>}
  </main>;
}

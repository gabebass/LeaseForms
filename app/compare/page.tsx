import {publicCatalog} from "@/standard/public-catalog";
import Review from "./review";

export const metadata={title:"Compare a draft clause | LeaseForms"};
export default async function ComparePage({searchParams}:{searchParams:Promise<{version?:string}>}){
  const {version}=await searchParams;
  const groups=(await publicCatalog()).map(({title,slug,versions})=>({
    title,slug,versions:versions.filter(v=>v.status==="approved")
  })).filter(g=>g.versions.length).sort((a,b)=>a.title.localeCompare(b.title));
  return <main className="shell lf-inner lf-compare">
    <p className="lf-kicker">Review by exception</p><h1>Compare a draft clause</h1>
    <p>Choose the standard version the parties used. Match the deal terms and approved options, then check one clause at a time for different wording.</p>
    <Review groups={groups} initial={version}/>
  </main>;
}

import {redirect} from "next/navigation";
import {auth} from "@/auth";
import {manageDevelopment} from "../actions";
import Tracker from "./tracker";
import "./tracker.css";

export default async function Dashboard({decisions=false}:{decisions?:boolean}){
  const path=decisions?"/admin/decisions":"/admin/development";
  const title=decisions?"Owner Decision Register":"Library Development";
  const viewer=(await auth())?.standardViewer;
  if(!viewer)redirect("/sign-in?next="+path);
  const result=viewer.editor?await manageDevelopment({action:"development",op:"list"}):{error:"Owner access required."};
  if("error" in result)return <main className="shell intro"><h1>{title}</h1><p>{result.error}</p></main>;
  if(decisions&&!result.data.decisions)return <main className="shell intro"><h1>{title}</h1><p>Register unavailable.</p></main>;
  return <Tracker initial={result.data} standalone={decisions}/>;
}

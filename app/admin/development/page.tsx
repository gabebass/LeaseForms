import {redirect} from "next/navigation";
import {auth} from "@/auth";
import {manageDevelopment} from "../actions";
import Tracker from "./tracker";
import "./tracker.css";

export const metadata={title:"Library Development | LeaseForms"};
export default async function Development(){
  const viewer=(await auth())?.standardViewer;
  if(!viewer)redirect("/sign-in?next=/admin/development");
  const result=viewer.editor?await manageDevelopment({action:"development",op:"list"}):{error:"Owner access required."};
  if("error" in result)return <main className="shell intro"><h1>Library Development</h1><p>{result.error}</p></main>;
  return <Tracker initial={result.data}/>;
}

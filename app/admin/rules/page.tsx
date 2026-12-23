import {auth} from "@/auth";
import {redirect} from "next/navigation";
import {manageRules} from "../actions";
import Manager from "./manager";
import "../templates/templates.css";
import "./rules.css";

export const metadata = {title:"Rule Library | LeaseForms"};
export default async function Rules(){
  const viewer=(await auth())?.standardViewer;
  if(!viewer) redirect("/sign-in?next=/admin/rules");
  const result=viewer.editor ? await manageRules({action:"rules",op:"list"}) : {error:"Owner access required."};
  if("error" in result) return <main className="shell intro"><h1>Rule Library</h1><p>{result.error}</p></main>;
  return <Manager initial={result.data}/>;
}

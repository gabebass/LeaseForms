import {auth} from "@/auth";
import {redirect} from "next/navigation";
import {manageTemplates} from "../actions";
import Manager from "./manager";
import "./templates.css";

export const metadata={title:"Template Library | LeaseForms"};
export default async function Templates(){
  const viewer=(await auth())?.standardViewer;
  if(!viewer)redirect("/sign-in?next=/admin/templates");
  const result=viewer.editor?await manageTemplates({action:"templates",op:"list"}):{error:"Owner access required."};
  if("error" in result)return <main className="shell intro"><h1>Template Library</h1><p>{result.error}</p></main>;
  return <Manager initial={result.data.versions}/>;
}

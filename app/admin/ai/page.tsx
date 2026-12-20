import {auth} from "@/auth";
import {redirect} from "next/navigation";
import {manageAI} from "../actions";
import Manager from "./manager";
import "./models.css";

export const metadata={title:"AI Model Management | LeaseForms"};
export default async function Models(){
  const viewer=(await auth())?.standardViewer;
  if(!viewer)redirect("/sign-in?next=/admin/ai");
  const result=viewer.editor?await manageAI({action:"ai",op:"list"}):{error:"Owner access required."};
  if("error" in result)return <main className="shell intro"><h1>AI Model Management</h1><p>{result.error}</p></main>;
  return <Manager initial={result.data.ai}/>;
}

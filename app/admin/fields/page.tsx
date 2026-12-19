import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { editClause } from "../actions";
import Manager from "./manager";
import "../editor.css";
import "./fields.css";

export const metadata = { title: "Fields and groups | LeaseForms" };

export default async function FieldsPage({ searchParams }: {
  searchParams: Promise<{field?:string; group?:string}>;
}) {
  const viewer = (await auth())?.standardViewer;
  if (!viewer) redirect("/sign-in?next=/admin/fields");
  if (!viewer.editor) redirect("/admin");
  const result = await editClause({action:"fields"});
  if ("error" in result || !("fields" in result.data))
    return <main className="shell intro"><h1>Fields and groups</h1>
      <p>{"error" in result ? result.error : "Field library unavailable."}</p><a href="/admin">Manage clauses</a></main>;
  const {field,group} = await searchParams;
  return <Manager initial={result.data.fields} field={field} group={group}/>;
}

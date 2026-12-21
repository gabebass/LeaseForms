import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { readFieldContext } from "./context";
import Manager from "./manager";
import "../editor.css";
import "./fields.css";

export const metadata = { title: "Transaction Element Library | LeaseForms" };

export default async function FieldsPage({ searchParams }: {
  searchParams: Promise<{field?:string; group?:string; tab?:string; rev?:string}>;
}) {
  const viewer = (await auth())?.standardViewer;
  const {field,group,tab,rev} = await searchParams;
  if (!viewer) {
    const params = new URLSearchParams();
    for (const [key,value] of Object.entries({field,group,tab,rev}))
      if (typeof value === "string") params.set(key,value);
    redirect("/sign-in?next=" + encodeURIComponent("/admin/fields" + (params.size ? "?" + params : "")));
  }
  if (!viewer.editor) redirect("/admin");
  const context = await readFieldContext();
  if (!context) return <main className="shell intro"><h1>Transaction Element Library</h1>
    <p>Transaction Element Library unavailable. Check your owner session and try again.</p><a href="/admin">Clause Library</a></main>;
  return <Manager initial={context} field={field} group={group} initialTab={tab} revision={Number(rev)}/>;
}

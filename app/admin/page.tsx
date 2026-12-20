import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { loadCatalog } from "@/standard/library";
import { editClause } from "./actions";
import Editor from "./editor";
import "./editor.css";

export const metadata = { title: "Clause Library | LeaseForms Standard" };

export default async function Admin({ searchParams }: {
  searchParams: Promise<{ clause?: string; v?: string }>;
}) {
  const viewer = (await auth())?.standardViewer;
  if (!viewer) redirect("/sign-in?next=/admin");
  const result = viewer.editor ? await editClause({ action: "list" }) : { error: "This page requires the owner account. If access was just granted, sign out and sign in again." };
  if ("error" in result || !("drafts" in result.data)) return <main className="shell intro">
    <h1>Clause Library</h1><p>{"error" in result ? result.error : "Editor unavailable."}</p>
    <Link className="back-link" href="/clauses">← Clause library</Link></main>;
  const variants = await loadCatalog();
  const { clause, v } = await searchParams;
  const selected = variants.find(group => group.slug === clause);
  return <Editor groups={variants} initial={result.data} name={viewer.name}
    selected={selected?.versions.find(item => item.number === v)?.id ?? selected?.versions[0].id} />;
}

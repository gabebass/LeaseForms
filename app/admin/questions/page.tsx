import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { editClause } from "../actions";
import Library from "./library";
import "../editor.css";

export const metadata = { title: "Shared questions | LeaseForms" };

export default async function QuestionLibrary({ searchParams }: {
  searchParams: Promise<{ field?: string; rev?: string }>;
}) {
  const viewer = (await auth())?.standardViewer;
  if (!viewer) redirect("/sign-in?next=/admin/questions");
  if (!viewer.editor) redirect("/admin");
  const result = await editClause({ action: "questions" });
  if ("error" in result || !("library" in result.data) || !result.data.library.length)
    return <main className="shell intro"><h1>Shared questions</h1>
      <p>{"error" in result ? result.error : "Question library unavailable."}</p>
      <a href="/admin">Manage clauses</a></main>;
  const { field, rev } = await searchParams;
  return <Library initial={result.data.library} field={field} rev={rev} />;
}

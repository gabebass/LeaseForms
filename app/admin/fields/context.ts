"use server";

import { loadCatalog } from "@/standard/library";
import { editClause } from "../actions";

// Recheck the owner grant before returning any private data, including on refresh.
export async function readFieldContext() {
  const [layout, questions, clauses] = await Promise.all([
    editClause({action:"fields"}), editClause({action:"questions"}), editClause({action:"list"}),
  ]);
  if ("error" in layout || !("fields" in layout.data) ||
      "error" in questions || !("library" in questions.data) ||
      "error" in clauses || !("drafts" in clauses.data)) return null;
  const catalog = (await loadCatalog()).filter(g => g.versions.some(v => v.hotdocs?.shared));
  return { library:layout.data.fields, questions:questions.data.library, registry:clauses.data, catalog };
}

export type FieldContext = NonNullable<Awaited<ReturnType<typeof readFieldContext>>>;

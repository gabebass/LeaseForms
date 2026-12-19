import type { SharedQuestion } from "../actions";
export type QuestionGroup = { id: string; label: string; parent: string | null; fields: string[] };
export type Branch = { id: string; label: string; questions: SharedQuestion[]; nested: Branch[]; count: number; drafts: number };
export function questionNavigation(rows: SharedQuestion[], groups: QuestionGroup[], query: string, draftsOnly: boolean): {
  roots: Branch[];
  matches: { question: SharedQuestion; path: Pick<QuestionGroup, "id" | "label">[] }[];
  alphabetical: SharedQuestion[];
};

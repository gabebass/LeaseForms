export type SourceFields = Record<string, { type: string; options: string[] }>;
export function renderSource(text: string, answers: Record<string, unknown>, fields: SourceFields):
  { text: string; issues: string[] };

export type SourceFields = Record<string, { type: string; options: string[] }>;
export function compileSource(text: string): unknown[];
export function renderProgram(program: unknown[], answers: Record<string, unknown>, fields: SourceFields):
  { text: string; issues: string[] };
export function renderSource(text: string, answers: Record<string, unknown>, fields: SourceFields):
  { text: string; issues: string[] };

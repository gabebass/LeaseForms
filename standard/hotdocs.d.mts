export function fieldId(name: string): string;
export type SourceFields = Record<string, { type: string; options: string[] }>;
export function sampleDefaults(text: string, fields: SourceFields): Record<string,string>;
export function compileSource(text: string): unknown[];
export function renderProgram(program: unknown[], answers: Record<string, unknown>, fields: SourceFields, rules?: Visibility):
  { text: string; issues: string[] };
export type Visibility = { version: 1; prompts?: Record<string, { label: string; help: string }>; elections: string[]; when: Record<string, Record<string, boolean | string>[]> };
export function previewVariation(program: unknown[], answers: Record<string, unknown>, fields: SourceFields, rules: Visibility):
  { text: string; issues: string[]; visible: Set<string> };
export function renderSource(text: string, answers: Record<string, unknown>, fields: SourceFields):
  { text: string; issues: string[] };

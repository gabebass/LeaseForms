export type SharedPrompts = Record<string, {
  label: string; help: string; revision: number; fieldId: string; fieldRevision: number;
}>;

export type Version = {
  id: string; number: string; status: string; current: boolean; text: string;
  variation?: { program: unknown[]; visibility: import("./hotdocs.mjs").Visibility; fields: import("./hotdocs.mjs").SourceFields; defaults: Record<string,string> };
  sourceHash?: string;
  hotdocs?: { shared?: SharedPrompts; visibility: import("./hotdocs.mjs").Visibility; start: number; end: number; fields: import("./hotdocs.mjs").SourceFields; conditions: number };
  retired?: boolean; assemblyRoot?: string; publishedAt?: string;
  preview: string; previewBasis: string; alternatives: { label: string; text: string }[];
};
export type Variant = {
  slug: string; family: string; familyId: string; topic?:string; topicId?:string; topics?: string[]; relatedTopics?:{family:string;familyId:string;topicId:string;topic:string}[]; title: string; description: string;
  explanation: string; versions: Version[];
};

export const feedbackKinds = ["comment", "question", "revision-request"] as const;
export type FeedbackKind = (typeof feedbackKinds)[number];
export const kindLabels: Record<FeedbackKind, string> = {
  comment: "Comment", question: "Question", "revision-request": "Revision request",
};

export type Feedback = {
  id: string; version: string; kind: FeedbackKind; body: string; author: string;
  status: "pending" | "published" | "hidden"; createdAt: string;
};

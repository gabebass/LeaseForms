import catalog from "./catalog.generated.json";

export const variants = catalog;
export type Variant = (typeof variants)[number];
export type Version = Variant["versions"][number];

export function findVersion(id: string) {
  for (const variant of variants) {
    const version = variant.versions.find((entry) => entry.id === id);
    if (version) return { variant, version };
  }
  return undefined;
}

export const feedbackKinds = ["comment", "question", "revision-request"] as const;
export type FeedbackKind = (typeof feedbackKinds)[number];
export const kindLabels: Record<FeedbackKind, string> = {
  comment: "Comment", question: "Question", "revision-request": "Revision request",
};

export type Feedback = {
  id: string; version: string; kind: FeedbackKind; body: string; author: string;
  status: "pending" | "published" | "hidden"; createdAt: string;
};

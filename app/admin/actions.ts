"use server";

import type { Visibility } from "@/standard/hotdocs.mjs";
import { headers } from "next/headers";
import { getToken } from "next-auth/jwt";
import { backend, BackendError } from "@/standard/backend";

export type Draft = { baseId: string; text: string; questions?: Visibility | null; revision: string; savedAt: string };
export type Publication = { id: string; baseId: string; approvedAt: string };
export type Registry = { drafts: Draft[]; history: Publication[] };
export type SharedQuestion = {
  id: string; fieldRevision: number; type: string; options: string[];
  history: { revision: number; label: string; help: string; publishedAt: string }[];
  uses: { id: string; override: boolean }[];
  draft: { token: string; label: string; help: string; savedAt: string } | null;
};
type Library = { library: SharedQuestion[] };
export type Command = { action: "questions" } | {
  action: "saveQuestion" | "discardQuestion" | "approveQuestion"; id: string; fieldRevision: number;
  revision: number; token: string | null; label: string; help: string; uses: SharedQuestion["uses"];
} | { action: "list" } | {
  action: "save" | "discard" | "approve"; baseId: string; revision: string | null;
  text?: string; questions?: Visibility | null; original?: string;
};
type Result = { error: string } | { data: Draft | Registry | Library | { id: string } | { discarded: true } };

export async function editClause(command: Command): Promise<Result> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return { error: "Sign in with the owner account." };
  const requestHeaders = await headers();
  const token = await getToken({ req: { headers: requestHeaders }, secret,
    secureCookie: requestHeaders.get("cookie")?.includes("__Secure-authjs.session-token") ?? false });
  if (typeof token?.editorGrant !== "string" || typeof token.standardId !== "string" ||
      !token.standardId.startsWith("account:")) return { error: "Sign in again with the owner account." };
  try {
    const data = await backend<Draft | Registry | Library | { id: string } | { discarded: true }>(
      "/clause-admin", "POST", undefined, { ...command, actor: token.standardId, grant: token.editorGrant });
    return { data };
  } catch (error) {
    const status = error instanceof BackendError ? error.status : 503;
    if (status === 403) return { error: "Editor access expired or was revoked. Sign in again." };
    if (status === 409) return { error: "This draft changed elsewhere. Copy your edits, then refresh before continuing." };
    if (status === 422) return { error: "Check the question text, guidance and rules. Preserve the original merge fields." };
    return { error: "Could not confirm the result. Reload to check the saved version before retrying." };
  }
}

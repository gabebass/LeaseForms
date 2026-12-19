"use server";

import { databaseKey } from "@/standard/library";
import { publicId } from "@/standard/identifiers";
import { headers } from "next/headers";
import { getToken } from "next-auth/jwt";
import { backend, BackendError } from "@/standard/backend";

export type Draft = { baseId: string; text: string; revision: string; savedAt: string };
export type Publication = { id: string; baseId: string; approvedAt: string };
export type Registry = { drafts: Draft[]; history: Publication[] };
export type Command = { action: "list" } | {
  action: "save" | "discard" | "approve"; baseId: string; revision: string | null;
  text?: string; original?: string;
};
type Result = { error: string } | { data: Draft | Registry | { id: string } | { discarded: true } };

export async function editClause(command: Command): Promise<Result> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return { error: "Sign in with the owner account." };
  const requestHeaders = await headers();
  const token = await getToken({ req: { headers: requestHeaders }, secret,
    secureCookie: requestHeaders.get("cookie")?.includes("__Secure-authjs.session-token") ?? false });
  if (typeof token?.editorGrant !== "string" || typeof token.standardId !== "string" ||
      !token.standardId.startsWith("account:")) return { error: "Sign in again with the owner account." };
  try {
    const request = command.action === "list" ? command : { ...command, baseId: await databaseKey(command.baseId) };
    const data = await backend<Draft | Registry | { id: string } | { discarded: true }>(
      "/clause-admin", "POST", undefined, { ...request, actor: token.standardId, grant: token.editorGrant });
    if ("drafts" in data) {
      for (const draft of data.drafts) draft.baseId = publicId(draft.baseId);
      for (const record of data.history) {
        record.id = publicId(record.id);
        record.baseId = publicId(record.baseId);
      }
    } else if ("baseId" in data) data.baseId = publicId(data.baseId);
    else if ("id" in data) data.id = publicId(data.id);
    return { data };
  } catch (error) {
    const status = error instanceof BackendError ? error.status : 503;
    if (status === 403) return { error: "Editor access expired or was revoked. Sign in again." };
    if (status === 409) return { error: "This draft changed elsewhere. Copy your edits, then refresh before continuing." };
    if (status === 422) return { error: "Change the wording and keep every field in braces exactly as written." };
    return { error: "Could not confirm the result. Reload to check the saved version before retrying." };
  }
}

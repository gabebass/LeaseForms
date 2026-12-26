"use server";
import type {RuleCommand,RuleRegistry} from "./rules/types";
import {revalidatePath} from "next/cache";
import type {TemplateCommand,Version} from "@/standard/templates";

import type {AICommand,AIState} from "./ai/types";
import type { FieldLibrary, Model } from "@/cloud/feedback/library-model.mjs";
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
type FieldResult = { fields: FieldLibrary };
export type Command = { action:"fields" } | {
  action:"saveFields"|"discardFields"|"approveFields"; model:Model; base:string; token:string|null;
} | { action: "questions" } | {
  action: "saveQuestion" | "discardQuestion" | "approveQuestion"; id: string; fieldRevision: number;
  revision: number; token: string | null; label: string; help: string; uses: SharedQuestion["uses"];
} | { action: "list" } | {
  action: "save" | "discard" | "approve"; baseId: string; revision: string | null;
  text?: string; questions?: Visibility | null; original?: string;
};
type Result = { error: string } | { data: Draft | Registry | Library | FieldResult | { id: string } | { discarded: true } };

export async function editClause(command: Command): Promise<Result> {
  return ownerAction<Extract<Result,{data:unknown}>["data"]>(command);
}

export async function manageAI(command:AICommand){
  return ownerAction<{ai:AIState}>({...command,action:"ai"});
}

export async function manageTemplates(command:TemplateCommand){
  const result=await ownerAction<{versions:Version[]}>({...command,action:"templates"});
  if(command.op==="save"&&"data" in result)revalidatePath("/new");
  return result;
}

export async function manageRules(command:RuleCommand){
  return ownerAction<RuleRegistry>({...command, action:"rules"});
}

import type {DevelopmentCommand,Dashboard} from "./development/model";
import type {TermCommand,TermDraft} from "./terms/model";
export async function manageTerms(command:TermCommand){
  return ownerAction<TermDraft[]>({...command,action:"terms"});
}
export async function manageDevelopment(command:DevelopmentCommand){
  return ownerAction<Dashboard>({...command,action:"development"});
}

async function ownerAction<T>(command:TermCommand|DevelopmentCommand|Command|AICommand|TemplateCommand|RuleCommand):Promise<{error:string}|{data:T}>{
  const secret = process.env.AUTH_SECRET;
  if (!secret) return { error: "Sign in with the owner account." };
  const requestHeaders = await headers();
  const token = await getToken({ req: { headers: requestHeaders }, secret,
    secureCookie: requestHeaders.get("cookie")?.includes("__Secure-authjs.session-token") ?? false });
  if (typeof token?.editorGrant !== "string" || typeof token.standardId !== "string" ||
      !token.standardId.startsWith("account:")) return { error: "Sign in again with the owner account." };
  try {
    const data = await backend<T>(
      "/clause-admin", "POST", undefined, { ...command, actor: token.standardId, grant: token.editorGrant });
    return { data };
  } catch (error) {
    const status = error instanceof BackendError ? error.status : 503;
    if (status === 403) return { error: "Editor access expired or was revoked. Sign in again." };
    if(command.action==="terms"&&status===409)return {error:command.op==="create"?"This term already exists.":"A newer draft exists. Copy your edits and reload to compare."};
    if(command.action==="terms"&&status===422)return {error:"Check the term, review topic and definition (up to 4,000 characters)."};
    if(command.action==="development"&&command.op==="record"&&status===409)return {error:"This decision already exists or has been superseded. Reload the register."};
    if(command.action==="development"&&command.op==="record"&&status===422)return {error:"Check the decision, scope, date, source, affected items and library selections."};
    if(command.action==="development"&&status===422)return {error:"Check the topic, evidence and outstanding decision before completing a review."};
    if(command.action==="ai"&&status===409)return {error:"Settings changed. Reload this page before saving."};
    if(command.action==="ai"&&status===422)return {error:"Check rates, plan and account. Model IDs must be unique. Reassign any tasks before disabling a model."};
    if(command.action==="rules"&&status===409)return {error:"The rule changed or this name is in use for the topic. Check the name or refresh before retrying."};
    if(command.action==="rules"&&status===422)return {error:"Check the conditions, message and severity. Save a change from the published version."};
    if(command.action==="templates"&&status===409)return {error:"This ID exists or the template changed. Refresh before editing an existing version."};
    if(command.action==="templates"&&status===422)return {error:"Check the ID, unique name, order and workflow. Available templates need a workflow."};
    if (status === 409) return { error: "This draft changed elsewhere. Copy your edits, then refresh before continuing." };
    if (status === 422 && command.action.endsWith("Fields")) return {error:"Check field types, membership and group conditions before saving."};
    if (status === 422) return { error: "Check the question text, guidance and rules. Preserve the original merge fields." };
    return { error: "Could not confirm the result. Reload to check the saved version before retrying." };
  }
}

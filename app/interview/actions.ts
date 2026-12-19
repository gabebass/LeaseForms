"use server";

import { auth } from "@/auth";
import { backend, BackendError } from "@/standard/backend";
import { prepareInterview, interviewView, type Answers } from "@/standard/interview.mjs";

export async function saveLease(id:string,revision:string,input:Answers) {
  const owner = (await auth())?.standardViewer?.id;
  if (!owner || !/^(account|google):/.test(owner))
    return {error:"Sign in again in another tab, then retry saving."};
  const conflict = "This lease changed elsewhere. Your edits have not been saved. Open the latest version in another tab to compare.";
  try {
    const draft = await backend<{snapshot:unknown;revision:string}>("/leases","POST",undefined,
      {owner,id,operation:"open"});
    if (draft.revision!==revision) return {error:conflict};
    const {answers} = interviewView(prepareInterview(draft.snapshot),input);
    return await backend<{revision:string}>("/leases","POST",undefined,
      {owner,id,operation:"save",revision,answers});
  } catch (error) {
    if (error instanceof BackendError && error.status===409) return {error:conflict};
    return {error:"Unable to save. Check your connection and account, then try again."};
  }
}

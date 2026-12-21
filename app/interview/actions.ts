"use server";

import {expenseSpec,checkExpenses} from "@/standard/expenses.mjs";
import {remember} from "@/standard/history";
import {topic,type Ledger} from "@/standard/intake";
import { auth } from "@/auth";
import { backend, BackendError } from "@/standard/backend";
import { prepareInterview, interviewView, type Answers } from "@/standard/interview.mjs";

export async function saveLease(id:string,revision:string,input:Answers) {
  const owner = (await auth())?.standardViewer?.id;
  if (!owner || !/^(account|google):/.test(owner))
    return {error:"Sign in again in another tab, then retry saving."};
  const conflict = "This lease changed elsewhere. Your edits have not been saved. Open the latest version in another tab to compare.";
  try {
    const draft = await backend<{snapshot:unknown;revision:string;intake:Ledger}>("/leases","POST",undefined,
      {owner,id,operation:"open"});
    if (draft.revision!==revision) return {error:conflict};
    const spec=expenseSpec(prepareInterview(draft.snapshot),draft.intake.expenseHistory?.at(-1));
    const {answers} = interviewView(spec,input);
    checkExpenses(draft.intake.expenseHistory?.at(-1),answers);
    const changed=remember(draft.intake,topic(spec,answers,draft.intake));
    const saved=await backend<{revision:string}>("/leases","POST",undefined,
      {owner,id,operation:"save",revision,answers,...(changed?{intake:draft.intake}:{})});
    return {...saved,intake:changed?draft.intake:undefined};
  } catch (error) {
    if (error instanceof BackendError && error.status===409) return {error:conflict};
    return {error:"Unable to save. Check your connection and account, then try again."};
  }
}

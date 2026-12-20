export type Task="intake"|"extraction"|"review"|"drafting";

export function modelFor(task:Task) {
  const policy={
    intake:process.env.OPENAI_INTERVIEW_MODEL?.trim()||"gpt-6.2-sol",
    extraction:process.env.OPENAI_EXTRACTION_MODEL?.trim()||"gpt-6.1-terra",
    review:process.env.OPENAI_REVIEW_MODEL?.trim()||"gpt-6.3-astra",
    drafting:process.env.OPENAI_DRAFTING_MODEL?.trim()||"gpt-6.3-astra"
  };
  return policy[task];
}

export type UsageRow={
  id:string;task:Task;requested:string;model:string|null;started:string;status:string;
  metrics:{input?:number;output?:number;cached?:number;written?:number;reasoning?:number;cost:number|null};
};

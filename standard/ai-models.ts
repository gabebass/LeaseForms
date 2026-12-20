export type Task="intake"|"extraction"|"review"|"drafting";

export function modelFor(task:Task):string|undefined {
  const settings={
    intake:process.env.OPENAI_INTERVIEW_MODEL,
    extraction:process.env.OPENAI_EXTRACTION_MODEL,
    review:process.env.OPENAI_REVIEW_MODEL,
    drafting:process.env.OPENAI_DRAFTING_MODEL
  };
  return settings[task]?.trim() || undefined;
}

export function intakeAvailability(){
  const key=!!process.env.OPENAI_API_KEY?.trim();
  return {interview:key&&!!modelFor("intake"),extraction:key&&!!modelFor("extraction")};
}

export type IntakeAvailability=ReturnType<typeof intakeAvailability>;

export type UsageRow={
  id:string;task:Task;requested:string;model:string|null;started:string;status:string;
  metrics:{input?:number;output?:number;cached?:number;written?:number;reasoning?:number;cost:number|null};
};

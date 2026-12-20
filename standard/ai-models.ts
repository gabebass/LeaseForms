export type Task="intake"|"extraction"|"review"|"drafting";

export type IntakeAvailability={interview:boolean;extraction:boolean};

export type UsageRow={
  id:string;task:Task;requested:string;model:string|null;started:string;status:string;
  metrics:{input?:number;output?:number;cached?:number;written?:number;reasoning?:number;cost:number|null};
};

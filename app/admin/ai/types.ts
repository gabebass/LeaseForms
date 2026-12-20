export type Model={model:string;rates:number[];active:boolean;follow:boolean;verified:string|null;warning:string|null;pending:number[]|null};
export type AIState={
  default_hourly:number;admin_hourly:number;revision:number;checked:string|null;problem:string|null;key?:string;
  cache:{day:string;task:string;model:string;calls:string;measured:string;hits:string;priced:string;
    input:string|null;reads:string|null;writes:string|null;discount:string|null;premium:string|null}[];
  models:Model[];tasks:{task:string;model:string|null}[];
  history:{id:number;model:string;rates:number[];effective:string;source:string}[];
  log:{at:string;operation:string;details:Record<string,string>}[];
  plans:{id:number;hourly:number|null;name:string;channel:string;monthly:string;per_lease:string;per_call:string;per_token:string}[];
  customers:{id:string;label:string}[];
  terms:{customer:string;plan:number;channel:string;starts:string;ends:string|null}[];
  statements:{month:string;plan:number|null;name:string|null;customer:string;channel:string;leases:string;calls:string;tokens:string;cost:string;missing:string;charge:string|null}[];
};
export type AICommand={action:"ai";op:string;revision?:number;values?:Record<string,string>};

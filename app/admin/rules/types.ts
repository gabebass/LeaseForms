export type Value = string | number | boolean | null;
export type Conditions = Record<string, Value | Value[]>;
export type Definition = {
  when: Conditions;
  require: Conditions | null;
  severity: "review" | "block";
  message: string;
};
export type Version = {
  id:string; assemblyRoot:string; number:number; baseId:string|null;
  publishedRevision:string; definition:Definition; sha256:string; evidence:string; approver:string|null;
};
export type RuleRegistry = {
  versions:Version[];
  drafts:{root:string;revision:string;definition:Definition;savedAt:string}[];
  fields:Record<string,Value[]|"count"|"pool"|"version">;
};
export type RuleCommand = {action:"rules";op:"list"} | {
  action:"rules";op:"save"|"discard"|"approve";baseId:string;baseHash:string;
  revision:string|null;definition:Definition;
};

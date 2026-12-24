import type {Screening} from "@/standard/shared-systems";
export type ApplicabilityRule={id:string;scope:Scope;definition:Screening;evidence:string;publishedRevision:string};
export type Value = string | number | boolean | null;
export type Conditions = Record<string, Value | Value[]>;
export type Definition = {
  when: Conditions;
  require: Conditions | null;
  severity: "review" | "block";
  message: string;
};
export type Scope={family:string;topic:string;name?:string};
export type Field=Value[]|"count"|"pool"|"version"|"date"|"text";
type Bindings=Record<string,{revision:number;spec:Field}>;
export type Version = {
  scope:Scope;bindings?:Bindings;
  id:string; assemblyRoot:string; number:number; baseId:string|null;
  publishedRevision:string; definition:Definition; sha256:string; evidence:string; approver:string|null;
};
export type RuleRegistry = {
  applicability?:ApplicabilityRule[];
  versions:Version[];
  drafts:{root:string;revision:string;definition:Definition;savedAt:string;scope?:Scope;bindings?:Bindings}[];
  fields:Record<string,Field>; families:string[]; topicsByFamily?:Record<string,string[]>; subjects?:Record<string,Scope>;familyAliases?:Record<string,string>;elements:Bindings;
};
export type RuleCommand = {action:"rules";op:"list"} | {
  action:"rules";op:"save"|"discard"|"approve";baseId:string;baseHash:string;library?:boolean;root?:string;scope?:Scope;
  revision:string|null;definition:Definition;
};

export type Review={progress:string[];decision:string;evidence:string};
export type DecisionEntry={title:string;outcome:string;detail:string;reason:string;source:string;date:string;
  topics:string[];libraries:string[];items:string[];implementation:string};
export type Decision=DecisionEntry&{id:string;supersedes:string|null;recorded:string;origin:string};
export type DevelopmentCommand={action:"development";op:"record";entry:DecisionEntry;supersedes:string|null}|{action:"development";op:"list"}|
  ({action:"development";op:"save";topic:string;revision:number}&Review);
type Item={name:string;href?:string};
export type Topic=Review&{id:string;name:string;records:Item[][];related:Item[];revision:number;updated?:string};
export type SyncReport={
  commit:string|null;revision:string|null;checked:string;schema:string|null;verified:boolean;
  releases:{file:string;title:string;sql:boolean;decision:string;evidence:string;applied?:string;status:string;
    versions:{id:string;status:string}[]}[];
};
export type Dashboard={sync?:SyncReport;decisions:Decision[];families:{name:string;id:string;topics:Topic[]}[];stages:string[];gaps:string[]};

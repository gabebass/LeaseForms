export const answerSources: {manual:string; calculated:string; profile:string; ai:string};
type Source = Exclude<keyof typeof answerSources,"manual">;
export type Field = {answerSource?:Source; inclusion?:"always"|"never"; id:string; type:string; options:string[]};
export type Group = {id:string; label:string; parent:string|null; fields:string[]; repeatable:boolean;
  repeat:string|null; condition:string|null; expected:string|boolean|null};
export type Model = {fields:Field[]; groups:Group[]};
export type FieldLibrary = {
  layout:string; fingerprint:string; published:Model;
  versions:(Field & {revision:number; uses:string[]; label:string; help:string})[];
  draft:{model:Model; token:string; saved:string; base:string}|null;
  history:{layout:string; published:string; sources:Record<string,Source>; inclusion:Record<string,"always"|"never">}[];
};
export const types: Record<string,string>;
export function tree(groups:Group[],parent?:string|null):Group[];
export function libraryError(model:Model,original:Model):string;

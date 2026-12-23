export const answerSources: {manual:string; calculated:string; profile:string; ai:string};
type Source = Exclude<keyof typeof answerSources,"manual">;
export const elementKinds: {fact:string; dealTerm:string; derived:string};
export type ElementKind = keyof typeof elementKinds;
export type Field = {elementKind?:ElementKind; answerSource?:Source; inclusion?:"always"|"never"; id:string; type:string; options:string[]};
export type Group = {id:string; label:string; parent:string|null; fields:string[]; repeatable:boolean;
  repeat:string|null; condition:string|null; expected:string|boolean|null};
export type Model = {fields:Field[]; groups:Group[]};
export type FieldLibrary = {
  layout:string; fingerprint:string; published:Model;
  versions:(Field & {revision:number; uses:string[]; subjects?:{family:string;topic:string;topicId:string}[]; label:string; help:string})[];
  draft:{model:Model; token:string; saved:string; base:string}|null;
  history:{layout:string; published:string; kinds:Record<string,ElementKind>|null; sources:Record<string,Source>; inclusion:Record<string,"always"|"never">}[];
};
export const types: Record<string,string>;
export function tree(groups:Group[],parent?:string|null):Group[];
export function libraryError(model:Model,original:Model):string;

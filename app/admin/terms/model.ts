export type TermDraft={id:string;name:string;revision:number;text:string;topics:string[];saved:string};
export type TermCommand={action:"terms";op:"list"}|
  {action:"terms";op:"create";name:string;topic:string;text:string}|
  ({action:"terms";op:"save"}&Pick<TermDraft,"id"|"revision"|"text">);

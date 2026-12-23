export type Review={progress:string[];decision:string;evidence:string};
export type DevelopmentCommand={action:"development";op:"list"}|
  ({action:"development";op:"save";topic:string;revision:number}&Review);
type Item={name:string;href?:string};
export type Topic=Review&{id:string;name:string;records:Item[][];related:Item[];revision:number;updated?:string};
export type Dashboard={families:{name:string;id:string;topics:Topic[]}[];stages:string[];gaps:string[]};

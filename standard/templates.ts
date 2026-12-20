export type Template={
  code:string; revision:number; name:string; description:string;
  status:"available"|"planned"|"hidden";
};
export type Version=Template & {workflow:"commercial-lease"|null;position:number;changed:string};
export type TemplateCommand={action:"templates"}&({op:"list"}|{op:"save";template:Omit<Version,"changed">});

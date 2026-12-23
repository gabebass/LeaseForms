export type Template={
  code:string; revision:number; name:string; description:string;
  status:"available"|"planned"|"hidden";
};
export type Version=Template & {families?:{id:string;name:string;topics:{id:string;name:string}[]}[];workflow:"commercial-lease"|null;position:number;changed:string};
export type TemplateCommand={action:"templates"}&({op:"list"}|{op:"save";template:Omit<Version,"changed">});

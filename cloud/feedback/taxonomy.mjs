import {readFileSync} from "node:fs";

const read = name => JSON.parse(readFileSync(new URL(name,import.meta.url),"utf8"));
export const taxonomy = read("./taxonomy.json");
const legacy = read("./clause-ids.json");
export const families = taxonomy.map(f=>f.name).sort();
export const familyAliases = Object.fromEntries(taxonomy.flatMap(f=>f.aliases.map(a=>[a,f.name])));
export const topicsByFamily = Object.fromEntries(taxonomy.map(f=>[f.name,f.topics.map(t=>t.name)]));

const primary=new Map(), related=new Map();
for(const family of taxonomy){
  for(const topic of family.topics){
    const ref={familyId:family.id,family:family.name,topicId:family.id+"."+topic.id,topic:topic.name};
    for(const key of topic.clauses){
      if(primary.has(key))throw Error("Duplicate primary topic for "+key);
      primary.set(key,ref);
    }
    for(const key of topic.related??[])related.set(key,[...(related.get(key)??[]),ref]);
  }
}

for(const key of related.keys()){
  if(!primary.has(key))throw Error("Unknown related clause "+key);
}

export function classification(id){
  const stem=id.split("@")[0];
  const key=(legacy[stem]??stem).replace(/^leaseforms[.]/,"");
  const main=primary.get(key);
  if(!main)return undefined;
  const links=related.get(key)??[];
  return {...main,topics:[main.topic,...links.filter(t=>t.familyId===main.familyId).map(t=>t.topic)],
    relatedTopics:links};
}

export function elementTopics(uses){
  const topics=new Map();
  for(const id of uses){
    const item=classification(id);
    if(!item)continue;
    for(const {familyId,family,topicId,topic} of [item,...item.relatedTopics])
      topics.set(topicId,{familyId,family,topicId,topic});
  }
  return [...topics.values()];
}

// Reference coverage only. A template does not require every associated provision.
export function templateFamilies(code){
  const codes={lease:["*"], amendment:["general"], assignment:["transfers"], snda:["financing"]};
  const ids=Object.hasOwn(codes,code)?codes[code]:[];
  return taxonomy.filter(f=>ids.includes("*")||ids.includes(f.id.slice(11)))
    .map(({id,name,topics})=>({id,name,topics:topics.map(t=>({id:id+"."+t.id,name:t.name}))}));
}

// Execution split across two families. Keep ambiguous legacy topics visible for review.
export function ruleSubject({family,topic}){
  if(family==="Execution and Authority"||family==="Execution"){
    const parties=["Signatures","Landlord Signatures","Tenant Signatures"].includes(topic);
    return {family:parties?"Parties and Agreement":"General Provisions",topic};
  }
  return {family:familyAliases[family]??family,topic};
}

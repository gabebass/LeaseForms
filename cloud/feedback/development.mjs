import {synchronization} from "./synchronization.mjs";
import {listDecisions,recordDecision} from "./decisions.mjs";
import {taxonomy,elementTopics,templateFamilies,ruleSubject} from "./taxonomy.mjs";
import {clauseResponse} from "./clauses.mjs";
import {ruleAdmin} from "./rules.mjs";

const subjects = new Set(taxonomy.flatMap(f=>f.topics.map(t=>f.id+"."+t.id)));
const stages=["Not reviewed","Inventoried","Proposed","Owner review","Approved","Validated","Complete","Not applicable"];
const fail=status=>({status,data:{error:status}});

// Only invoked after the clause owner and editor grant have been verified.
export async function definedTerms(db,body,owner){
  if(body.op==="create"){
    const {name,text,topic}=body;
    if(typeof name!=="string"||name.length>100||!subjects.has(topic)||
      typeof text!=="string"||!text.trim()||text.length>4000||text.includes("\0"))return fail(422);
    const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    if(!slug||name.includes("\0"))return fail(422);
    const inserted=await db.query(`INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics,editor)
      VALUES($1,1,$2,$3,ARRAY[$4::text],$5) ON CONFLICT DO NOTHING RETURNING term_id`,
      ["leaseforms.term."+slug,name.trim(),text.trim(),topic,owner]);
    if(!inserted.rows.length)return fail(409);
  }else if(body.op==="save"){
    const {id,revision,text}=body;
    if(typeof id!=="string"||!Number.isSafeInteger(revision)||revision<1||
      typeof text!=="string"||!text.trim()||text.length>4000||text.includes("\0"))return fail(422);
    const saved=await db.query(`INSERT INTO standard_term_drafts(term_id,revision,name,wording,topics,editor)
      SELECT term_id,revision+1,name,$3,topics,$4 FROM standard_term_drafts
      WHERE term_id=$1 AND revision=$2 ON CONFLICT DO NOTHING RETURNING revision`,
      [id,revision,text.trim(),owner]);
    if(!saved.rows.length)return fail(409);
  }else if(body.op!=="list")return fail(400);
  const {rows}=await db.query(`SELECT term_id AS id,name,revision,wording AS text,topics,saved_at AS saved
    FROM standard_term_drafts ORDER BY name,revision DESC`);
  return {status:200,data:rows};
}

// The caller verifies the owner session and opens the transaction.
export async function development(db,body,owner){
  if(body.op==="record"){
    const status=await recordDecision(db,body.entry,body.supersedes,owner);
    if(status!==200)return fail(status);
  }else if(body.op==="save"){
    const {topic,revision,progress,evidence,decision}=body;
    if(!subjects.has(topic)||!Number.isSafeInteger(revision)||revision<0||
      !Array.isArray(progress)||progress.length!==5||progress.some(s=>!stages.includes(s))||
      typeof evidence!=="string"||evidence.length>3000||typeof decision!=="string"||decision.length>1000||
      (progress.some(s=>stages.indexOf(s)>=5)&&!evidence.trim())||
      (decision.trim()&&progress.every(s=>stages.indexOf(s)>=6)))return fail(422);
    const args=[topic,JSON.stringify(progress),evidence.trim(),decision.trim(),owner];
    const result=revision===0?await db.query(`INSERT INTO standard_topic_progress
      (topic,stages,evidence,decision,editor,revision) VALUES($1,$2,$3,$4,$5,1)
      ON CONFLICT DO NOTHING RETURNING topic`,args):
      await db.query(`UPDATE standard_topic_progress SET stages=$2,evidence=$3,decision=$4,
        editor=$5,revision=revision+1,updated_at=clock_timestamp()
        WHERE topic=$1 AND revision=$6 RETURNING topic`,[...args,revision]);
    if(!result.rows.length)return fail(409);
  }else if(body.op!=="list")return fail(400);

  const {rows}=await db.query("SELECT topic,revision,stages AS progress,evidence,decision,updated_at AS updated FROM standard_topic_progress");
  const saved=new Map(rows.map(r=>[r.topic,r]));
  const topics=new Map();
  const families=taxonomy.map(f=>({id:f.id,name:f.name,topics:f.topics.map(t=>{
    const id=f.id+"."+t.id;
    const item={id,name:t.name,records:[[],[],[],[],[]],related:[],revision:0,
      progress:Array(5).fill(stages[0]),evidence:"",decision:"",...saved.get(id)};
    // Preserve the original four positions for saved and migrated reviews.
    if(item.progress.length===4)item.progress.push(stages[0]);
    topics.set(id,item);
    return item;
  })}));
  const gaps=[];
  const terms=await db.query(`SELECT DISTINCT ON (term_id) term_id,name,topics
    FROM standard_term_drafts ORDER BY term_id,revision DESC`);
  for(const term of terms.rows)for(const id of term.topics){
    const topic=topics.get(id);
    if(topic)topic.records[4].push({name:term.name+" · Draft",href:"/admin/terms#"+term.term_id});
    else gaps.push("Defined term · "+term.name);
  }
  for(const group of await clauseResponse(db,"/catalog")){
    const t=topics.get(group.topicId);
    const entry={name:group.title,href:"/admin?clause="+encodeURIComponent(group.slug)};
    if(t)t.records[0].push(entry);
    else gaps.push("Clause · "+group.title);
    for(const link of group.relatedTopics??[])topics.get(link.topicId)?.related.push(entry);
  }
  const fields=await db.query(`SELECT g.field_id, array_remove(array_agg(c.version_id),NULL) AS uses
    FROM standard_grouped_fields g LEFT JOIN standard_clause_fields c
    ON (g.field_id,g.field_revision)=(c.field_id,c.field_revision)
    WHERE g.layout_id=coalesce((SELECT layout_id FROM standard_library_publications ORDER BY sequence_number DESC LIMIT 1),'lease@1')
    AND g.field_id IS NOT NULL GROUP BY g.field_id ORDER BY g.field_id`);
  for(const field of fields.rows){
    const links=elementTopics(field.uses);
    if(!links.length)gaps.push("Element · "+field.field_id);
    for(const link of links)topics.get(link.topicId).records[1].push({name:field.field_id});
  }
  const registry=(await ruleAdmin(db,{op:"list"},owner)).data;
  const currentRules=new Map(registry.versions.map(r=>[r.assemblyRoot,r]));
  for(const rule of [...currentRules.values(),...registry.applicability]){
    const {family,topic,name}=rule.scope;
    const f=families.find(f=>f.name===ruleSubject({family,topic}).family);
    const t=f?.topics.find(t=>t.name===topic);
    if(t)t.records[2].push({name:name??rule.id});
    else gaps.push("Rule · "+rule.id);
  }
  for(const row of (await db.query("SELECT code,name,status FROM document_templates WHERE status <> 'hidden' ORDER BY name")).rows){
    const refs=templateFamilies(row.code);
    if(!refs.length)gaps.push("Template · "+row.name);
    for(const f of refs)for(const t of f.topics)topics.get(t.id).records[3].push({name:row.name+" · "+row.status});
  }
  return {status:200,data:{families,stages,gaps,decisions:await listDecisions(db),sync:await synchronization(db)}};
}

import {directory} from "./profiles.mjs";
import { finishAI } from "./usage.mjs";
import { documentPart } from "./documents.mjs";
import { randomUUID } from "node:crypto";
import { interviewSnapshot } from "./interview.mjs";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const failure = status => ({status,data:{error:"Lease request unavailable"}});

// Resolve the same policy for reads and atomic reservations. Keep counters across plan changes.
const policy=`policy AS (
  SELECT date_trunc('hour',now(),'UTC') AS bucket,
    CASE WHEN EXISTS(SELECT 1 FROM standard_clause_owner WHERE 'account:'||account_id::text=$1)
      THEN admin_hourly ELSE COALESCE((
        SELECT p.hourly FROM commercial_terms t JOIN commercial_plans p ON p.id=t.plan AND p.channel=t.channel
        WHERE t.customer=$1 AND t.channel='web' AND starts<=now() AND (ends IS NULL OR ends>now())
        ORDER BY starts DESC,t.id DESC LIMIT 1),default_hourly) END AS cap
  FROM ai_settings
)`;

// Only the IAM-authenticated web service supplies the verified session subject.
export async function leases(db, request, snapshot = interviewSnapshot) {
  const {owner,operation,id,title,revision,answers} = request ?? {};
  if (typeof owner !== "string" || !/^(account:|google:)[a-zA-Z0-9_-]{1,128}$/.test(owner))
    return failure(403);
  if(["profiles","profile","saveProfile","removeProfile"].includes(operation))return directory(db,request);
  if(operation==="quota"){
    const {rows}=await db.query(`WITH ${policy}
      SELECT cap, GREATEST(0,cap-CASE WHEN ai_hour=bucket THEN ai_calls ELSE 0 END) AS remaining,
        bucket+interval '1 hour' AS "resetAt"
      FROM policy LEFT JOIN (SELECT ai_hour,ai_calls FROM lease_interviews WHERE owner_id=$1 ORDER BY ai_created,id LIMIT 1) c ON true`,[owner]);
    return {status:200,data:rows[0]};
  }
  if(operation==="availability"){
    const {rows}=await db.query("SELECT task FROM ai_tasks JOIN ai_models USING(model) WHERE active");
    return {status:200,data:{interview:rows.some(r=>r.task==="intake"),extraction:rows.some(r=>r.task==="extraction")}};
  }
  if (operation === "list") {
    const {rows} = await db.query(
      `SELECT l.id,l.title,l.updated_at AS updated,t.name AS "templateName"
       FROM lease_interviews l JOIN document_template_versions t
       ON (t.code,t.revision)=(l.template_code,l.template_revision)
       WHERE l.owner_id=$1 ORDER BY l.updated_at DESC,l.id`,
      [owner]);
    return {status:200,data:rows};
  }
  if (operation === "create") {
    if (typeof title !== "string" || !title.trim() || title.length>120) return failure(400);
    // Older clients have no selection and can only request the original lease workflow.
    const legacy=request.template===undefined&&request.templateRevision===undefined;
    const code=legacy?"lease":request.template;
    const version=legacy?null:request.templateRevision;
    if(typeof code!=="string"||!/^[a-z][a-z0-9-]{0,63}$/.test(code)||
      (!legacy&&(!Number.isInteger(version)||version<1||version>2147483647)))return failure(400);
    const published = await snapshot(db);
    // Recheck eligibility in the insert so stale forms cannot open hidden or replaced templates.
    const {rows} = await db.query(
      `INSERT INTO lease_interviews(id,owner_id,title,revision,snapshot,template_code,template_revision)
       SELECT $1,$2,$3,$4,$5,code,revision FROM document_templates
       WHERE code=$6 AND ($7::int IS NULL OR revision=$7) AND status='available'
         AND workflow='commercial-lease' RETURNING id`,
      [randomUUID(),owner,title.trim(),randomUUID(),JSON.stringify(published),code,version]);
    return rows.length?{status:201,data:rows[0]}:failure(409);
  }
  if (typeof id !== "string" || !uuid.test(id)) return failure(400);
  if (operation==="upload"||operation==="download")return documentPart(db,request);
  if (operation==="finishAI")return finishAI(db,request);
  if (operation === "reserveAI") {
    const {task}=request;
    const {rows:[price]}=await db.query(`SELECT p.id,p.model FROM ai_tasks t JOIN ai_models m USING(model)
      JOIN ai_prices p USING(model) WHERE t.task=$1 AND m.active ORDER BY effective DESC LIMIT 1`,[task??null]);
    if(task!==undefined&&!price)return failure(422);
    const model=price?.model;
    if(request.model!==undefined&&request.model!==model)return failure(409);
    const call=randomUUID();
    if(typeof revision!=="string" || !uuid.test(revision)) return failure(400);
    // Serialize reservations on one stable row per account across its leases.
    const result=await db.query(`WITH ${policy}, reserved AS (UPDATE lease_interviews SET
      ai_calls=CASE WHEN ai_hour=bucket THEN ai_calls+1 ELSE 1 END,
      ai_hour=bucket FROM policy
      WHERE id=(SELECT id FROM lease_interviews WHERE owner_id=$1 ORDER BY ai_created,id LIMIT 1)
        AND EXISTS (SELECT 1 FROM lease_interviews WHERE owner_id=$1 AND id=$2 AND revision=$3)
        AND cap>0 AND (ai_hour IS DISTINCT FROM bucket OR ai_calls<cap)
      RETURNING ai_calls), logged AS (
        INSERT INTO lease_ai_usage(call_id,lease_id,task,requested,price_id)
        SELECT $4,$2,$5,$6,$7 FROM reserved WHERE $5::text IS NOT NULL
      ) SELECT EXISTS(SELECT 1 FROM reserved) AS ok, EXISTS(SELECT 1 FROM lease_interviews WHERE owner_id=$1 AND id=$2 AND revision=$3) AS current_draft`,[owner,id,revision,call,task??null,model??null,price?.id??null]);
    return result.rows[0].ok ? {status:200,data:{ok:true,call,model}} : failure(result.rows[0].current_draft?429:409);
  }
  if (operation === "open") {
    const {rows} = await db.query(
      `SELECT title,revision,snapshot,answers,intake,
         COALESCE((SELECT json_agg(json_build_object('id',call_id,'started',started_at,'task',task,'requested',requested,
           'model',model,'status',status,'metrics',metrics) ORDER BY started_at DESC)
           FROM lease_ai_usage WHERE lease_id=$2),'[]') AS usage,
         COALESCE((SELECT json_agg(json_build_object('id',d.id,'name',d.name,'size',d.size,'sha256',d.sha256,'saved',d.created_at)
           ORDER BY d.created_at DESC) FROM lease_documents d WHERE d.lease_id=$2 AND generation IS NOT NULL),'[]') AS originals
       FROM lease_interviews WHERE owner_id=$1 AND id=$2`,[owner,id]);
    return rows.length ? {status:200,data:rows[0]} : failure(404);
  }
  if (operation !== "save" || typeof revision !== "string" || !uuid.test(revision) ||
      !answers || typeof answers !== "object" || Array.isArray(answers)) return failure(400);
  // Only server-side intake operations may supply the evidence ledger.
  // A structured form save preserves it and shares the same revision guard.
  const ledger = request.intake;
  if (ledger !== undefined && (!ledger || !Array.isArray(ledger.turns) ||
      !Array.isArray(ledger.events) || !ledger.decisions || typeof ledger.decisions !== "object" ||
      Array.isArray(ledger.decisions))) return failure(400);
  const {rows} = await db.query(
    `UPDATE lease_interviews SET answers=$4,revision=$5,updated_at=now(),intake=COALESCE($6::jsonb,intake)
      WHERE owner_id=$1 AND id=$2 AND revision=$3 RETURNING revision`,
    [owner,id,revision,JSON.stringify(answers),randomUUID(),ledger===undefined?null:JSON.stringify(ledger)]);
  return rows.length ? {status:200,data:rows[0]} : failure(409);
}

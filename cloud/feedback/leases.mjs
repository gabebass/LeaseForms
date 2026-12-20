import { documentPart } from "./documents.mjs";
import { randomUUID } from "node:crypto";
import { interviewSnapshot } from "./interview.mjs";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const failure = status => ({status,data:{error:"Lease request unavailable"}});

// Only the IAM-authenticated web service supplies the verified session subject.
export async function leases(db, request, snapshot = interviewSnapshot) {
  const {owner,operation,id,title,revision,answers} = request ?? {};
  if (typeof owner !== "string" || !/^(account:|google:)[a-zA-Z0-9_-]{1,128}$/.test(owner))
    return failure(403);
  if (operation === "list") {
    const {rows} = await db.query(
      "SELECT id,title,updated_at AS updated FROM lease_interviews WHERE owner_id=$1 ORDER BY updated_at DESC,id",
      [owner]);
    return {status:200,data:rows};
  }
  if (operation === "create") {
    if (typeof title !== "string" || !title.trim() || title.length>120) return failure(400);
    const published = await snapshot(db);
    const {rows} = await db.query(
      "INSERT INTO lease_interviews(id,owner_id,title,revision,snapshot) VALUES($1,$2,$3,$4,$5) RETURNING id",
      [randomUUID(),owner,title.trim(),randomUUID(),JSON.stringify(published)]);
    return {status:201,data:rows[0]};
  }
  if (typeof id !== "string" || !uuid.test(id)) return failure(400);
  if (operation==="upload"||operation==="download")return documentPart(db,request);
  if (operation === "reserveAI") {
    if(typeof revision!=="string" || !uuid.test(revision)) return failure(400);
    // Serialize reservations on one stable row per account across its leases.
    const result=await db.query(`UPDATE lease_interviews SET
      ai_calls=CASE WHEN ai_hour=date_trunc('hour',now()) THEN ai_calls+1 ELSE 1 END,
      ai_hour=date_trunc('hour',now())
      WHERE id=(SELECT id FROM lease_interviews WHERE owner_id=$1 ORDER BY ai_created,id LIMIT 1)
        AND EXISTS (SELECT 1 FROM lease_interviews WHERE owner_id=$1 AND id=$2 AND revision=$3)
        AND (ai_hour IS DISTINCT FROM date_trunc('hour',now()) OR ai_calls<30)
      RETURNING ai_calls`,[owner,id,revision]);
    return result.rows.length ? {status:200,data:{ok:true}} : failure(429);
  }
  if (operation === "open") {
    const {rows} = await db.query(
      `SELECT title,revision,snapshot,answers,intake,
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

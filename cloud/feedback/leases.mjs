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
  if (operation === "open") {
    const {rows} = await db.query(
      "SELECT title,revision,snapshot,answers FROM lease_interviews WHERE owner_id=$1 AND id=$2",[owner,id]);
    return rows.length ? {status:200,data:rows[0]} : failure(404);
  }
  if (operation !== "save" || typeof revision !== "string" || !uuid.test(revision) ||
      !answers || typeof answers !== "object" || Array.isArray(answers)) return failure(400);
  const {rows} = await db.query(
    "UPDATE lease_interviews SET answers=$4,revision=$5,updated_at=now() WHERE owner_id=$1 AND id=$2 AND revision=$3 RETURNING revision",
    [owner,id,revision,JSON.stringify(answers),randomUUID()]);
  return rows.length ? {status:200,data:rows[0]} : failure(409);
}

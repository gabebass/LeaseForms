// The web service derives owner from the signed-in session. A profile and its
// property playbooks are edited as one unit under an optimistic revision guard.
import {randomUUID} from "node:crypto";

export async function directory(db,{operation,owner,id,revision,profile}){
  const invalid={status:400,data:{error:"Invalid profile"}};
  const stale={status:409,data:{error:"Profile unavailable or changed"}};
  const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  if(operation==="profiles"){
    const {rows}=await db.query(`SELECT id, revision, profile FROM party_profiles
      WHERE owner_id=$1 ORDER BY lower(profile->>'name'),id`,[owner]);
    return {status:200,data:rows};
  }
  if(typeof id!=="string"||!uuid.test(id))return invalid;
  if(operation==="profile"){
    const {rows}=await db.query("SELECT id,revision,profile FROM party_profiles WHERE owner_id=$1 AND id=$2",[owner,id]);
    return rows.length?{status:200,data:rows[0]}:stale;
  }
  if(revision!==null&&(typeof revision!=="string"||!uuid.test(revision)))return invalid;
  if(operation==="removeProfile"){
    const r=await db.query("DELETE FROM party_profiles WHERE owner_id=$1 AND id=$2 AND revision=$3",[owner,id,revision]);
    return r.rowCount?{status:200,data:{ok:true}}:stale;
  }
  if(!profile||!["Lessor","Lessee"].includes(profile.role)||typeof profile.name!=="string"||
    !profile.name.trim()||!Array.isArray(profile.books)||!Array.isArray(profile.signers)||
    Buffer.byteLength(JSON.stringify(profile))>100000)return invalid;
  const args=[owner,id,randomUUID(),JSON.stringify(profile)];
  const r=revision===null?
    await db.query("INSERT INTO party_profiles(owner_id,id,revision,profile) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id,revision,profile",args):
    await db.query("UPDATE party_profiles SET revision=$3,profile=$4,updated_at=now() WHERE owner_id=$1 AND id=$2 AND revision=$5 RETURNING id,revision,profile",[...args,revision]);
  return r.rows.length?{status:200,data:r.rows[0]}:stale;
}

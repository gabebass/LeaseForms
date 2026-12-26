// Input is sensitive. Return only stable identifiers and the verified digest.
import {readFileSync} from "node:fs";
import {isDeepStrictEqual} from "node:util";
import {digest} from "../../../../cloud/feedback/clauses.mjs";
import {history} from "../../../../cloud/feedback/decisions.mjs";
import {manifest} from "../../../../cloud/feedback/synchronization.mjs";
import {validatePlan} from "../../../../cloud/feedback/deploy-library.mjs";

function requireCheck(ok, message) {
  if (!ok) throw Error(message);
}
function verify(report) {
  const [decision,id,approved,...extra]=process.argv.slice(2);
  requireCheck(!extra.length && decision && id && /^[a-f0-9]{64}$/.test(approved||""),
    "Expected decision ID, version ID and the independently approved SHA-256");
  validatePlan();
  const release=manifest.find(r=>r.decision===decision && Object.hasOwn(r.versions,id));
  requireCheck(release && release.versions[id]===approved,"Approved digest or manifest entry differs");
  const register=report?.decisionRegister;
  requireCheck(report?.source==="--sql" && register?.source==="SQL" && report.missing?.length===0,
    "Complete live SQL review required");
  const current=register.current.filter(d=>d.id===decision);
  requireCheck(current.length===1 && !register.repositoryOnly.includes(decision) && current[0].recorded,
    "Missing or superseded live decision");
  const {origin,recorded,...entry}=current[0];
  const local=history.find(d=>d.id===decision);
  requireCheck(isDeepStrictEqual(entry,{supersedes:null,...local}),"Live approval record differs");
  const matches=report.matches.filter(r=>r.kind==="wording" && r.id===id);
  requireCheck(matches.length===1,"Expected one exact SQL version");
  const row=matches[0];
  requireCheck(row.reviewer==="owner" && row.evidence===release.evidence,"Approval evidence differs");
  requireCheck(row.text_sha256===approved && digest(row.wording)===approved,"SQL wording or stored hash differs");
  return {verified:true,decision,id,sha256:approved};
}
let report;
try {
  report=JSON.parse(readFileSync(0,"utf8"));
} catch {
  console.error("No valid review JSON received");
  process.exitCode=1;
}
if(report!==undefined){
  try { console.log(JSON.stringify(verify(report))); }
  catch(error){ console.error("Verification failed.",error.message); process.exitCode=1; }
}

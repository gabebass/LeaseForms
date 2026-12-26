import type {SyncReport} from "./model";

export default function Synchronization({report}:{report?:SyncReport}){
  if(!report)return <section className="production-sync"><h2>Production Synchronization</h2>Verification unavailable on this backend.</section>;
  const sql=report.releases.filter(r=>r.sql);
  const versions=sql.flatMap(r=>r.versions);
  const companions=report.releases.filter(r=>!r.sql).flatMap(r=>r.versions);
  const verified=(rows:{status:string}[])=>rows.filter(r=>r.status==="Verified").length;
  const sorted=[...report.releases].sort((a,b)=>Number(a.status==="Verified")-Number(b.status==="Verified"));
  const site=process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA;
  const differs=site&&report.commit&&site!==report.commit;
  return <section className="production-sync" aria-labelledby="sync-heading">
    <h2 id="sync-heading">Production Synchronization</h2>
    <p>{report.verified?<strong>SQL verified</strong>:<mark>Review required</mark>} · {verified(sql)}/{sql.length} release files · {verified(versions)}/{versions.length} clause versions · {verified(companions)}/{companions.length} companion revisions</p>
    <small>Checked {new Date(report.checked).toISOString().replace("T"," ").slice(0,19)} UTC · Schema {report.schema?"recorded":"untracked"}</small>
    <small>Website {site?.slice(0,8)||"unknown"} · Backend {report.commit?.slice(0,8)||"unknown"} · {report.revision||"Local or untagged service"}</small>
    {differs&&<p><mark>Website and backend commits differ</mark></p>}
    <p>Checks cover approved releases in the backend manifest. SQL publication does not confirm document assembly or topic completion.</p>
    <details><summary>Release details · {sorted.length-verified(sorted)} need review</summary>
      {sorted.map(r=><details key={r.file}>
        <summary>{r.status==="Verified"?<strong>Verified</strong>:<mark>{r.status}</mark>} · {r.title} ({r.versions.length})</summary>
        <small>{r.file} · {r.decision} · {r.evidence}</small>
        {r.applied&&<small>Recorded {new Date(r.applied).toISOString()}</small>}
        {r.versions.map(v=><code key={v.id}>{v.status} · {v.id}</code>)}
      </details>)}
    </details>
  </section>;
}

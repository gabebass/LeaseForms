import { useState, useEffect } from "react";
import { editClause, type SharedQuestion } from "../actions";

export function SharedEditor({ row, onDirty, onBusy, updated }: {
  row: SharedQuestion; onDirty:(value:boolean)=>void; onBusy:(value:boolean)=>void;
  updated:(rows:SharedQuestion[], published:boolean)=>Promise<void>;
}) {
  const start = row;
  const selected = row.id + "@" + row.fieldRevision;
  const [label, setLabel] = useState((start.draft ?? start.history[0]).label);
  const [help, setHelp] = useState((start.draft ?? start.history[0]).help);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const { draft, history: [published], uses } = row;
  const saved = draft ?? published;
  const dirty = label !== saved.label || help !== saved.help;
  const changed = label !== published.label || help !== published.help;
  const affected = uses.filter(use => !use.override).length;
  useEffect(() => { onDirty(dirty); }, [onDirty,dirty]);

  async function submit(action: "saveQuestion" | "approveQuestion" | "discardQuestion") {
    if (busy || (action === "approveQuestion" && (!draft || dirty || !review))) return;
    if (action === "discardQuestion" && !confirm("Discard this private question draft and unsaved edits?")) return;
    onBusy(true); setBusy(true); setError(""); setNotice("");
    try {
      const result = await editClause({action, id:row.id, fieldRevision:row.fieldRevision, revision:published.revision,
        token:draft?.token ?? null, label, help, uses});
      if ("error" in result) { setError(result.error); return; }
      if (!("library" in result.data)) throw Error();
      const next = result.data.library.find(q => q.id === row.id && q.fieldRevision === row.fieldRevision)!;
      const value = next.draft ?? next.history[0];
      await updated(result.data.library, action === "approveQuestion"); setLabel(value.label); setHelp(value.help); setReview(false);
      setNotice(action === "saveQuestion" ? "Private draft saved." : action === "discardQuestion" ?
        "Draft discarded." : "Published shared question v" + next.history[0].revision + ".");
    } catch { setError("Could not confirm the result. Reload before retrying."); }
    finally { setBusy(false); onBusy(false); }
  }

  return <>
        <div className="reader-tools"><span>Shared question v{published.revision}</span>
          <span>{dirty ? "Unsaved changes" : draft ? "Private draft" : "Published"}</span></div>
        <div className="paper editor-paper">
          <div className="scope-note">
            <strong>{affected} clause {affected === 1 ? "version inherits" : "versions inherit"} this question</strong>
            <p>Approval updates the question and guidance wherever inherited. Each clause keeps its visibility rules and any local override.</p>
            <details key={selected} open={review}><summary>Where used · {uses.length - affected} overrides</summary>
              {uses.map(u=><p key={u.id}>{u.id} · {u.override ? "Local override" : "Shared"}</p>)}
            </details>
          </div>
          {review ? <div className="question-review"><section>
            <h3>Review shared changes</h3>
            <div><strong>Question text</strong><del>{published.label}</del><ins>{label}</ins></div>
            <div><strong>Guidance</strong><del>{published.help || "None"}</del><ins>{help || "None"}</ins></div>
          </section></div> : <fieldset className="question-form" disabled={busy} onChange={()=>{setError("");setNotice("");}}>
            <label>Question text<input maxLength={160} value={label} onChange={e=>setLabel(e.target.value)}/></label>
            <label>Guidance (optional)<input maxLength={320} value={help} onChange={e=>setHelp(e.target.value)}/></label>
            {row.options.length > 0 && <details key={selected}><summary>Answer choices ({row.options.length})</summary>{row.options.join(" · ")}</details>}
          </fieldset>}
          {error && <p role="alert">{error}</p>}<div role="status">{busy ? "Saving…" : notice}</div>
          <div className="editor-actions">
            {review ? <>
              <button className="outline" disabled={busy} onClick={()=>setReview(false)}>Back to editing</button>
              <button className="primary" disabled={busy} onClick={()=>submit("approveQuestion")}>Approve and publish shared question</button>
            </> : <>
              {draft && <button className="discard" disabled={busy} onClick={()=>submit("discardQuestion")}>Discard draft</button>}
              <button className={draft ? "outline" : "primary"} disabled={busy || !dirty || !changed || !label.trim()} onClick={()=>submit("saveQuestion")}>Save draft</button>
              {draft && <button className="primary" disabled={busy || dirty} onClick={()=>{setReview(true);setNotice("");}}>Review changes</button>}
            </>}
          </div>
        </div>
  </>;
}

"use client";

import { useState, useEffect } from "react";
import { editClause, type SharedQuestion } from "../actions";

const key = (row: SharedQuestion) => row.id + "@" + row.fieldRevision;
const date = (value: string) => new Date(value).toISOString().slice(0,10);

export default function Library({ initial, field, rev }: {
  initial: SharedQuestion[]; field?: string; rev?: string;
}) {
  const start = initial.find(row => row.id === field && (!rev || row.fieldRevision === Number(rev))) ??
    initial.find(row => row.draft) ?? initial[0];
  const [rows, setRows] = useState(initial);
  const [selected, setSelected] = useState(key(start));
  const [query, search] = useState("");
  const [onlyDrafts, filter] = useState(false);
  const [label, setLabel] = useState((start.draft ?? start.history[0]).label);
  const [help, setHelp] = useState((start.draft ?? start.history[0]).help);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const row = rows.find(q => key(q) === selected)!;
  const { draft, history: [published], uses } = row;
  const saved = draft ?? published;
  const dirty = label !== saved.label || help !== saved.help;
  const changed = label !== published.label || help !== published.help;
  const affected = uses.filter(use => !use.override).length;
  const filtered = rows.filter(q => (!onlyDrafts || q.draft) &&
    [q.id, q.history[0].label, q.draft?.label, ...q.uses.map(u => u.id)].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  function choose(next: SharedQuestion) {
    if (busy || (dirty && !confirm("Leave this question and lose unsaved edits?"))) return;
    const value = next.draft ?? next.history[0];
    setSelected(key(next)); setLabel(value.label); setHelp(value.help);
    setNotice(""); setError(""); setReview(false);
    history.replaceState(null, "", "/admin/questions?" + new URLSearchParams({field:next.id,rev:String(next.fieldRevision)}));
  }

  async function submit(action: "saveQuestion" | "approveQuestion" | "discardQuestion") {
    if (busy || (action === "approveQuestion" && (!draft || dirty || !review))) return;
    if (action === "discardQuestion" && !confirm("Discard this private question draft and unsaved edits?")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await editClause({action, id:row.id, fieldRevision:row.fieldRevision, revision:published.revision,
        token:draft?.token ?? null, label, help, uses});
      if ("error" in result) { setError(result.error); return; }
      if (!("library" in result.data)) throw Error();
      const next = result.data.library.find(q => key(q) === selected)!;
      const value = next.draft ?? next.history[0];
      setRows(result.data.library); setLabel(value.label); setHelp(value.help); setReview(false);
      setNotice(action === "saveQuestion" ? "Private draft saved." : action === "discardQuestion" ?
        "Draft discarded." : "Published shared question v" + next.history[0].revision + ".");
    } catch { setError("Could not confirm the result. Reload before retrying."); }
    finally { setBusy(false); }
  }

  return <>
    <header className="topbar"><div className="topbar-inner">
      <a className="brand" href="/"><span className="brand-icon">L</span><strong>LeaseForms</strong></a>
      <a className="outline" href="/admin">Manage clauses</a>
    </div></header>
    <main className="shell admin-shell">
      <aside>
        <h1>Shared questions</h1>
        <a className="inline library-link" href={"/admin/fields?field="+encodeURIComponent(row.id)}>Fields and groups</a>
        <input type="search" aria-label="Find a question" placeholder="Search questions or clause IDs" value={query} onChange={e=>search(e.target.value)} />
        <div className="editor-filters">
          <button aria-pressed={!onlyDrafts} onClick={()=>filter(false)}>All {rows.length}</button>
          <button aria-pressed={onlyDrafts} onClick={()=>filter(true)}>Drafts {rows.filter(q=>q.draft).length}</button>
        </div>
        <nav aria-label="Shared questions">{filtered.map(q=><button key={key(q)} disabled={busy}
          aria-current={key(q)===selected ? "page" : undefined} onClick={()=>choose(q)}>
          <small>Field v{q.fieldRevision} · {q.uses.length} uses</small>{q.id}{q.draft && <em>Draft</em>}
        </button>)}{!filtered.length && <p>No matching questions.</p>}</nav>
      </aside>
      <section className="editor-main">
        <div className="reader-tools"><span>Shared question v{published.revision}</span>
          <span>{dirty ? "Unsaved changes" : draft ? "Private draft" : "Published"}</span></div>
        <h2>{row.id}</h2>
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
        <details className="editor-history" key={selected}><summary>Question history ({row.history.length})</summary>
          {row.history.map(h=><p key={h.revision}><strong>v{h.revision} · {h.revision===1 ? "Initial field label" : "Owner approved"} · {date(h.publishedAt)}</strong>
            <br/>{h.label}<br/>{h.help || "No guidance"}</p>)}
        </details>
      </section>
    </main>
  </>;
}

"use client";
import Link from "next/link";

import { useEffect, useState } from "react";
import type { Variant } from "@/standard/catalog";
import Questions, { QuestionReview } from "./questions";
import { questionError } from "@/cloud/feedback/questions.mjs";
import Wording from "./wording";
import { readable } from "@/standard/presentation.mjs";
import { compare } from "@/standard/diff";
import { editClause, type Registry } from "./actions";

const date = (value: string) => new Date(value).toLocaleString("en-US", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Chicago",
}) + " CT";
const controls = (text: string) => JSON.stringify(text.match(/\u00ab[^\u00ab\u00bb]*\u00bb|[\u00ab\u00bb]/g) ?? []);
const tokens = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

export default function Editor({ groups, selected, initial, name, focus }: {
  focus?: { field: string; visibility: boolean; onDirty: (dirty:boolean)=>void; onBusy: (busy:boolean)=>void;
    onDrafts: (drafts:Registry["drafts"])=>void; published: (id:string)=>Promise<void> };
  groups: Variant[]; selected?: string; initial: Registry; name: string;
}) {
  const [drafts, setDrafts] = useState(initial.drafts);
  const [query, setQuery] = useState("");
  const [onlyDrafts, setOnlyDrafts] = useState(false);
  const draftFor = (group: Variant) => drafts.find(d => group.versions.some(v => v.id === d.baseId));
  const starting = groups.find(g => g.versions.some(v => v.id === selected));
  const start = (starting && draftFor(starting)) ?? (!starting ? drafts[0] : undefined);
  const [id, setId] = useState(start?.baseId ?? selected ?? groups[0].versions[0].id);
  const group = groups.find(g => g.versions.some(v => v.id === id))!;
  const base = group.versions.find(v => v.id === id)!;
  const draft = draftFor(group);
  const [text, setText] = useState(start?.text ?? base.text);
  const original = base.hotdocs?.visibility;
  const [rules, setRules] = useState(start?.questions ?? original);
  const [questionsOpen, setQuestionsOpen] = useState(false);
  const configurable = base.hotdocs && original && Object.keys(base.hotdocs.fields).length > 0;
  const problem = configurable && rules ? questionError(base.hotdocs!.fields, original!, rules) : "";
  const rulesChanged = JSON.stringify(rules) !== JSON.stringify(original);
  const [review, setReview] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = text !== (draft?.text ?? base.text) ||
    JSON.stringify(rules) !== JSON.stringify(draft?.questions ?? original);
  const report = focus?.onDirty;
  useEffect(() => { report?.(dirty); }, [report, dirty]);
  const fields = tokens(base.text);
  const validFields = controls(text) === controls(base.text) && fields.join("|") === tokens(text).join("|") && !/[{}]/.test(text.replace(/\{\w+\}/g,""));
  const changes = review ? compare(readable(base.text), readable(text)) : undefined;
  const filtered = groups.filter(g => (!onlyDrafts || draftFor(g)) &&
    [g.title, g.family, ...g.versions.map(v => v.id)].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  function choose(next: Variant, source = next.versions[0]) {
    if (busy || (dirty && !confirm("Leave this clause and lose your unsaved edits?"))) return;
    const saved = draftFor(next);
    setId(saved?.baseId ?? source.id);
    setText(saved?.text ?? source.text);
    setReview(false); setMessage(""); setError("");
    const version = next.versions.find(v => v.id === saved?.baseId) ?? source;
    setRules(saved?.questions ?? version.hotdocs?.visibility);
    setQuestionsOpen(false);
    history.replaceState(null, "", "/admin?" + new URLSearchParams({ clause: next.slug, v: version.number }));
  }

  async function submit(action: "save" | "approve" | "discard") {
    if (busy) return;
    if (action === "discard" && !confirm("Discard this saved draft and any unsaved edits? Approved wording will be preserved.")) return;
    if (action === "approve" && (!review || dirty || !draft)) return;
    focus?.onBusy(true); setBusy(true); setError(""); setMessage("");
    try {
      const result = await editClause({ action, baseId: base.id, text, original: base.text, questions: rulesChanged || draft?.questions ? rules : null, revision: draft?.revision ?? null });
      if ("error" in result) { setError(result.error); return; }
      const saved = result.data;
      if ("revision" in saved) {
        const next = [saved, ...drafts.filter(d => d.baseId !== base.id)];
        setDrafts(next); focus?.onDrafts(next);
        setMessage("Saved privately. Review the changes when ready.");
      } else if ("discarded" in saved) {
        const next = drafts.filter(d => d.baseId !== base.id);
        setDrafts(next); focus?.onDrafts(next); setText(base.text); setRules(original);
        setReview(false); setMessage("Draft discarded.");
      } else if ("id" in saved) {
        if (focus) { await focus.published(saved.id); return; }
        window.location.replace("/" + group.slug + "?v=" + encodeURIComponent(saved.id.split("@")[1]));
      }
    } catch { setError("Connection interrupted. Check the saved draft before trying again."); }
    finally { setBusy(false); focus?.onBusy(false); }
  }

  const content = (
        <div className="paper editor-paper">
          {!focus && <label className="base-choice">Based on
            <select value={base.id} disabled={busy || !!draft} onChange={e => choose(group, group.versions.find(v => v.id === e.target.value))}>
              {group.versions.map(v => <option key={v.id} value={v.id}>{v.number} · {v.status}</option>)}
            </select>
          </label>}
          <code>{base.id}</code>
          {draft && <p className="muted">Saved {date(draft.savedAt)}. This draft stays tied to the selected version.</p>}
          {!focus && !review && configurable && <div className="edit-tabs">
            <button aria-pressed={!questionsOpen} onClick={() => setQuestionsOpen(false)}>Wording</button>
            <button aria-pressed={questionsOpen} onClick={() => setQuestionsOpen(true)}>Questions ({Object.keys(base.hotdocs!.fields).length})</button>
          </div>}
          {changes ? <>
            <h3>Review changes</h3>
            {rulesChanged && original && rules && <QuestionReview shared={base.hotdocs?.shared} original={original} rules={rules} />}
            {text === base.text ? <p className="muted">Clause wording is unchanged.</p> : <div className="compare-grid">{[changes.previous, changes.current].map((parts,i) =>
              <div key={i}><h3>{i ? "Proposed wording" : "Original wording"}</h3>
              <p className="legal">{parts.map((piece,j) => !piece.changed ? <span key={j}>{piece.text}</span>
                : i ? <ins key={j}>{piece.text}</ins> : <del key={j}>{piece.text}</del>)}</p></div>)}</div>}
            <p className="approval-note">Approval publishes this wording and question configuration as a new public version. New leases use this revision for the matching clause. Existing drafts keep their wording unless the drafter accepts an update.</p>
          </> : (focus || questionsOpen) && configurable && rules ?
            <Questions focus={focus} key={base.id} base={base} text={text} rules={rules} disabled={busy} problem={problem || !validFields ? "Invalid" : ""}
              update={next => { setRules(next); setMessage(""); setError(""); }} /> : <>
            <label className="wording-label" htmlFor="wording">Clause wording</label>
            {!!fields.length && <p className="muted">Keep these merge fields unchanged {fields.join(", ")}</p>}
            <Wording original={base.text} text={text} disabled={busy}
              onChange={value => { setText(value); setMessage(""); setError(""); }} />
            {!validFields && <p role="alert">Restore the original fields before saving.</p>}
          </>}
          {problem && <p role="alert">{problem}</p>}
          <div role="status">{busy ? "Saving…" : message}</div>
          {error && <p role="alert">{error}</p>}
          <div className="editor-actions">
            {review ? <>
              <button className="outline" disabled={busy} onClick={() => setReview(false)}>Back to editing</button>
              <button className="primary" disabled={busy || dirty} onClick={() => submit("approve")}>{focus ? "Approve and publish clause" : "Approve and publish"}</button>
            </> : <>
              {draft && <button className="discard" disabled={busy} onClick={() => submit("discard")}>Discard draft</button>}
              <button className={draft && !dirty ? "outline" : "primary"} onClick={() => submit("save")}
                disabled={busy || !dirty || !validFields || !text.trim() || !!problem || (text === base.text && !rulesChanged)}>Save draft</button>
              {draft && <button className="primary" disabled={busy || dirty} onClick={() => { setReview(true); setMessage(""); }}>Review changes</button>}
            </>}
          </div>
        </div>
  );
  if (focus) return content;

  return <>
    <header className="topbar"><div className="topbar-inner">
      <a href="/" className="brand"><span className="brand-icon">L</span><strong>LeaseForms</strong></a>
      <div className="account">
        <Link className="outline" href="/admin/ai">AI Model Management</Link><span>{name}</span><a className="outline" href="/">Clause index</a></div>
    </div></header>
    <main className="shell admin-shell">
      <aside>
        <h1>Clause Library</h1>
        <a className="inline library-link" href="/admin/fields">Field Library</a>
        <input type="search" aria-label="Find a clause" placeholder="Find a clause" value={query} onChange={e => setQuery(e.target.value)} />
        <div className="editor-filters">
          <button aria-pressed={!onlyDrafts} onClick={() => setOnlyDrafts(false)}>All {groups.length}</button>
          <button aria-pressed={onlyDrafts} onClick={() => setOnlyDrafts(true)}>Drafts {drafts.length}</button>
        </div>
        <nav aria-label="Choose clause">{filtered.map(g => <button key={g.slug} disabled={busy}
          aria-current={g.slug === group.slug ? "page" : undefined} onClick={() => choose(g)}>
          <small>{g.family}</small>{g.title} {draftFor(g) && <em>Draft</em>}
        </button>)}{!filtered.length && <p className="muted">No matching clauses.</p>}</nav>
      </aside>
      <section className="editor-main">
        <div className="reader-tools"><span>{group.family}</span><span>{dirty ? "Unsaved changes" : draft ? "Private draft" : "New revision"}</span></div>
        <h2>{group.title}</h2>
        {content}
        <details className="editor-history"><summary>Publication history</summary>
          {group.versions.map(v => {
            const record = initial.history.find(h => h.id === v.id);
            return <p key={v.id}><a className="inline" href={"/" + group.slug + "?v=" + encodeURIComponent(v.number)}>{v.id}</a>
              <br/>{record ? "Approved " + date(record.approvedAt) + " from " + record.baseId : v.status}</p>;
          })}
        </details>
      </section>
    </main>
  </>;
}

"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { kindLabels, feedbackKinds, type Feedback, type FeedbackKind } from "@/standard/catalog";

export default function FeedbackBoard({ version, label, returnPath, viewer, available }: {
  version: string; label: string; returnPath: string; viewer?: { moderator: boolean }; available: boolean;
}) {
  const [posts, setPosts] = useState<Feedback[] | null>(null);
  const [kind, setKind] = useState<FeedbackKind>("comment");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    fetch("/api/feedback?version=" + encodeURIComponent(version), { signal: control.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const result = await response.json();
        setPosts(result.feedback);
      }).catch(() => { if (!control.signal.aborted) setLoadFailed(true); });
    return () => control.abort();
  }, [version]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version, kind, body }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setPosts((previous) => [result, ...(previous ?? [])]);
      setBody(""); setMessage("Submitted for editorial review.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Feedback could not be saved."); }
    finally { setBusy(false); }
  }

  async function moderate(id: string, status: "published" | "hidden") {
    setMessage(""); setBusy(true);
    try {
      const response = await fetch("/api/feedback", { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }) });
      if (!response.ok) throw new Error((await response.json()).error);
      setPosts((previous) => previous?.map((post) => post.id === id ? { ...post, status } : post) ?? []);
      setMessage(status === "published" ? "Feedback published." : "Feedback hidden.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Feedback could not be updated."); }
    finally { setBusy(false); }
  }

  return <section className="paper discussion" aria-labelledby="discussion-heading">
    <div className="discussion-top"><div><h2 id="discussion-heading">Discussion <span className="version-chip">{label}</span></h2>
      <p className="muted">Comments, questions, and revision requests for this version.</p></div></div>
    {available && viewer && <form className="feedback-form" onSubmit={submit}>
      <label htmlFor="feedback-kind">Feedback type</label>
      <select id="feedback-kind" value={kind} onChange={(event) => setKind(event.target.value as FeedbackKind)}>
        {feedbackKinds.map((item) => <option value={item} key={item}>{kindLabels[item]}</option>)}
      </select>
      <label htmlFor="feedback-body">Your {kindLabels[kind].toLowerCase()}</label>
      <textarea id="feedback-body" value={body} onChange={(event) => setBody(event.target.value)}
        required minLength={10} maxLength={2000} rows={4} placeholder="Keep feedback about the clause. Leave out private deal details." />
      <button className="primary" disabled={busy || body.trim().length < 10}>Submit feedback</button>
    </form>}
    {available && !viewer && <Link prefetch={false} className="primary discussion-signin" href={"/sign-in?next=" + encodeURIComponent(returnPath)}>Sign in to post</Link>}
    {!available && <p className="notice">Posting is awaiting setup. Browsing and version comparison are available.</p>}
    {message && <p className="notice" role="status">{message}</p>}
    {loadFailed ? <p className="muted">Discussion is temporarily unavailable.</p>
      : posts === null ? <p className="muted" role="status">Loading discussion…</p>
      : posts.length === 0 ? <p className="muted empty">No feedback on this version yet.</p>
      : <ul className="posts">{posts.map((post) => <li key={post.id}>
        <div className="post-meta"><strong>{post.author}</strong><span>{kindLabels[post.kind]}</span>
          {post.status !== "published" && <span>{post.status === "pending" ? "Awaiting moderation" : "Hidden"}</span>}
          <time dateTime={post.createdAt}>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(post.createdAt))}</time>
        </div>
        <p>{post.body}</p>
        {viewer?.moderator && <div className="button-row">
          {post.status !== "published" && <button className="outline small" disabled={busy} onClick={() => moderate(post.id, "published")}>Publish feedback</button>}
          {post.status !== "hidden" && <button className="outline small" disabled={busy} onClick={() => moderate(post.id, "hidden")}>Hide</button>}
        </div>}
      </li>)}</ul>}
  </section>;
}

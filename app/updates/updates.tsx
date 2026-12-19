"use client";

import { publicId, storageId } from "@/standard/identifiers";
import { useRef, useState } from "react";
import type { Variant } from "@/standard/catalog";
import { compare } from "@/standard/diff";

type Pin = { id: string; sha256: string };
type Offer = { title: string; root: string; from: string; to: string; sha256: string; diff: ReturnType<typeof compare> };
type Review = { transactionId: string; transactionRevisionId: string; offers: Offer[] };

async function sha(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

async function inspect(file: File, groups: Variant[]): Promise<Review> {
  if (file.size > 8_000_000) throw Error("Choose a manifest under 8 MB.");
  const data = JSON.parse(await file.text());
  const { transactionId, transactionRevisionId, leaseVersions, selectedRoots } = data;
  if (data.mode === "final" || leaseVersions?.final) throw Error("This lease is final. Its wording is preserved.");
  if (!transactionId || !transactionRevisionId || !Array.isArray(selectedRoots) || !leaseVersions?.pins ||
      transactionId !== leaseVersions.transactionId) throw Error("Choose a versioned draft manifest. For an older draft, first reassemble with --baseline and its original manifest.");
  const offers: Offer[] = [];
  for (const root of new Set<string>(selectedRoots)) {
    const pin: Pin = leaseVersions.pins[root];
    const group = groups.find(g => g.versions.some(v => v.id === publicId(root)));
    const eligible = group?.versions.filter(v => (v.assemblyRoot ?? v.id) === publicId(root) && v.status === "approved") ?? [];
    const current = eligible.find(v => pin && v.id === publicId(pin.id));
    if (!group || !current || (current.sourceHash ?? await sha(current.text)) !== pin.sha256)
      throw Error("A saved version could not be verified. Refresh the catalog and check the original manifest.");
    const next = eligible[0];
    if (next.id !== current.id) offers.push({ title: group.title, root, from: current.id, to: next.id,
      sha256: next.sourceHash ?? await sha(next.text), diff: compare(current.text, next.text) });
  }
  return { transactionId, transactionRevisionId, offers };
}

export default function Updates({ groups }: { groups: Variant[] }) {
  const [review, setReview] = useState<Review>();
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const sequence = useRef(0);
  async function load(file?: File) {
    const seq = ++sequence.current;
    setError(""); setReview(undefined); setChosen([]);
    if (!file) return;
    try {
      const result = await inspect(file, groups);
      if (seq === sequence.current) setReview(result);
    } catch (e) {
      if (seq === sequence.current) setError(e instanceof SyntaxError ? "This file is not a JSON manifest." : (e as Error).message);
    }
  }
  function download() {
    if (!review) return;
    const { transactionId, transactionRevisionId, offers } = review;
    const accept = Object.fromEntries(offers.filter(o => chosen.includes(o.root))
      .map(({ root, from, to, sha256 }) => [root, { from: storageId(from), to: storageId(to), sha256 }]));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ transactionId, transactionRevisionId, accept }, null, 2)], { type: "application/json" }));
    link.download = "lease-decisions.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <>
    <label className="paper manifest-picker">Draft manifest
      <input type="file" accept=".json,application/json" onChange={e => load(e.currentTarget.files?.[0])} />
    </label>
    {error && <p role="alert">{error}</p>}
    {review && <section aria-live="polite">
      <h2>{review.transactionRevisionId}</h2>
      {!review.offers.length ? <p>No newer approved wording is available for the selected clauses.</p> : <>
        <p>Unchecked clauses keep their existing wording. You can also leave this page to keep everything unchanged.</p>
        {review.offers.map(o => <article key={o.root} className="paper">
          <h3>{o.title}</h3>
          <div className="compare-grid">{[o.diff.previous, o.diff.current].map((pieces,i) =>
            <div key={i}><h4>{i ? "Latest approved" : "In this lease"}</h4><code>{i ? o.to : o.from}</code>
              <p className="legal">{pieces.map((p,j) => p.changed ?
                i ? <ins key={j}>{p.text}</ins> : <del key={j}>{p.text}</del> : <span key={j}>{p.text}</span>)}</p>
            </div>)}</div>
          <label><input type="checkbox" checked={chosen.includes(o.root)} onChange={e => setChosen(e.target.checked ?
            [...chosen, o.root] : chosen.filter(k => k !== o.root))} /> Use this update</label>
        </article>)}
        <button className="primary" disabled={!chosen.length} onClick={download}>Download decisions ({chosen.length})</button>
        <p>Use new output filenames and add <code>--decisions lease-decisions.json</code> to the assembly command.
          If you moved the draft, also supply <code>--baseline</code> with the prior manifest.</p>
      </>}
    </section>}
  </>;
}

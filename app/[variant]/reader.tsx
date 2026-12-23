"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Variant, Version } from "@/standard/catalog";
import { compare } from "@/standard/diff";
import FeedbackBoard from "./feedback";
import SourcePreview from "./source-preview";
import WorkedExample from "./worked-example";
import { BrowseLink, navigate } from "./navigation";

const label = ({ number, retired }: Version) => {
  if (retired) return "v" + number + " · Retired";
  if (number.startsWith("feature-")) return "Equipment · " + number.slice(8);
  if (number.startsWith("action-")) return "Duties · " + number.slice(7);
  return "v" + number;
};
function path(slug: string, version: Version, view?: string, from?: Version) {
  const query = new URLSearchParams({ v: version.number });
  if (view && view !== "wording") query.set("view", view);
  if (from) query.set("from", from.number);
  return "/" + slug + "?" + query.toString();
}

function compareVersions(previous: Version, version: Version) {
  const before = new Map(previous.alternatives.map(({ label, text }) => [label, text]));
  const after = new Map(version.alternatives.map(({ label, text }) => [label, text]));
  const labels = new Set([...before.keys(), ...after.keys()]);
  if (!previous.alternatives.length || !version.alternatives.length) return [{ title: "", ...compare(previous.text, version.text) }];
  return [...labels].map((title) => ({ title, ...compare(before.get(title) ?? "", after.get(title) ?? "") }));
}

export default function Reader({ collection, viewer, available }: {
  collection: Variant; viewer?: { moderator: boolean }; available: boolean;
}) {
  const query = useSearchParams();
  const variant = collection.slug;
  const version = collection.versions.find(v => v.number === query.get("v")) ?? collection.versions[0];
  const alternatives = collection.versions.filter(v => v.id !== version.id);
  const previous = alternatives.find(v => v.number === query.get("from")) ?? alternatives[0];
  const view = query.get("view") === "preview" ? "preview" : query.get("view") === "compare" && previous ? "compare" : "wording";
  const selectedPath = path(variant, version, view, view === "compare" ? previous : undefined);
  const comparisons = view === "compare" && previous ? compareVersions(previous, version) : [];
  const explanation = collection.explanation?.trim();
  return <div className="detail">
    <div className="reader-heading">
      <h1>{collection.title}</h1>
      {collection.topic&&<small>{collection.family} · {collection.topic}</small>}
      {collection.relatedTopics?.map(t=><div key={t.topicId}><small>Also in {t.family} · {t.topic}</small></div>)}
      {collection.description && <p>{collection.description}</p>}
    </div>
    <section className="paper clause" aria-label="Clause reader">
      <div className="edition">
        <span className={"draft " + (version.status === "approved" ? "approved" : "")}>{version.status}</span>
        {alternatives.length ? <label>Version <select value={version.number} onChange={e => {
          const next = collection.versions.find(v => v.number === e.target.value)!;
          navigate(path(variant, next, view, view === "compare" ? version : undefined));
        }}>{collection.versions.map(v => <option key={v.id} value={v.number}>{label(v)} · {v.status}</option>)}</select></label>
        : <span>{label(version)}</span>}
        {view === "compare" && previous && <label>Compare with <select value={previous.number}
          onChange={e => navigate(path(variant, version, view, alternatives.find(v => v.number === e.target.value)))}>
          {alternatives.map(v => <option key={v.id} value={v.number}>{label(v)}</option>)}
        </select></label>}
      </div>
            <nav className="tabs" aria-label="Clause views">
              <BrowseLink aria-current={view === "wording" ? "page" : undefined} href={path(variant, version)}>Wording</BrowseLink>
              <BrowseLink aria-current={view === "preview" ? "page" : undefined} href={path(variant, version, "preview")}>{version.variation && Object.keys(version.variation.fields).length ? "Variations" : "Lease preview"}</BrowseLink>
              {previous && <BrowseLink aria-current={view === "compare" ? "page" : undefined} href={path(variant, version, "compare", previous)}>Compare versions</BrowseLink>}
            </nav>
            <div className="clause-body">
              {version.status==="approved"&&<Link className="inline" prefetch={false} href={"/compare?version="+encodeURIComponent(version.id)}>Compare a draft clause →</Link>}
              {version.variation && view !== "compare" && <SourcePreview key={version.id} version={version} edit={view === "preview"} />}
              {!version.variation && view === "wording" && <><div className="view-label">Clause text <span>{label(version)}</span></div><p className="legal">{version.text}</p></>}
              {!version.variation && view === "preview" && <>
                <div className="view-label">Sample lease wording <span>{label(version)}</span></div>
                <p className="muted inset">{version.previewBasis === "template" ? "Fields in braces still need deal-specific values." : version.previewBasis === "historical-illustration" ? "Illustration using the historical version with fictional deal terms." : "Illustrative wording using fictional deal terms."}</p>
                {version.alternatives.length ? version.alternatives.map((item) =>
                  <div key={item.label} className="alternate"><h3>{item.label}</h3><p className="legal">{item.text}</p></div>)
                  : <p className="legal">{version.preview}</p>}
              </>}
              {view === "compare" && previous && <>
                <div className="view-label">Version comparison <span>{label(previous)} → {label(version)}</span></div>
                {comparisons.map((changes) => <div key={changes.title} className="alternate">
                  {changes.title && <h3>{changes.title}</h3>}
                  <div className="compare-grid">
                    <div><h3>From {label(previous)}</h3><p className="legal">
                      {changes.previous.map((part, index) => part.changed ? <del key={index}>{part.text}</del> : <span key={index}>{part.text}</span>)}
                    </p></div>
                    <div><h3>To {label(version)}</h3><p className="legal">
                      {changes.current.map((part, index) => part.changed ? <ins key={index}>{part.text}</ins> : <span key={index}>{part.text}</span>)}
                    </p></div>
                  </div>
                </div>)}
              </>}
            </div>
            <div className="clause-footer"><span>Clause version ID</span><code>{version.id}</code></div>
          </section>
          {explanation && <section id="explanation" className="paper discussion explanation" aria-labelledby="explanation-heading">
            <h2 id="explanation-heading">Explanation</h2>
            <p className="explanation-text">{explanation}</p>
            <WorkedExample versions={view === "compare" && previous ? [previous, version] : [version]} />
          </section>}
          <FeedbackBoard key={version.id} version={version.id} label={label(version)} returnPath={selectedPath}
            viewer={viewer && { moderator: viewer.moderator }} available={available} />
  </div>;
}

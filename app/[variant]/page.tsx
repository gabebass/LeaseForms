import Link from "next/link";
import { notFound } from "next/navigation";
import { auth, signInEnabled, signOut } from "@/auth";
import { loadCatalog } from "@/standard/library";
import type { Version } from "@/standard/catalog";
import { compare } from "@/standard/diff";
import { discussionReady } from "@/standard/discussion";
import CatalogNav from "./catalog-nav";
import FeedbackBoard from "./feedback";
import WorkedExample from "./worked-example";

type Query = { v?: string; view?: string; from?: string };
const label = ({ number }: Version) => {
  if (number.startsWith("source-")) return "R107 · " + number.slice(7);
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

export default async function ClausePage({ params, searchParams }: {
  params: Promise<{ variant: string }>, searchParams: Promise<Query>,
}) {
  const { variant } = await params;
  const query = await searchParams;
  const variants = await loadCatalog();
  const navigation = variants.map(({ slug, title, family, versions }) => ({
    slug, title, family, count: versions.length,
    search: [family, title, ...versions.flatMap(v => [v.id, v.text])].join(" ").toLowerCase(),
  }));
  const collection = variants.find((entry) => entry.slug === variant);
  if (!collection) notFound();
  const version = query.v === undefined ? collection.versions[0] : collection.versions.find((entry) => entry.number === query.v);
  if (!version) notFound();
  const alternatives = collection.versions.filter((entry) => entry.id !== version.id);
  const previous = alternatives.find((entry) => entry.number === query.from) ?? alternatives[0];
  const view = query.view === "preview" ? "preview" : query.view === "compare" && previous ? "compare" : "wording";
  const selectedPath = path(variant, version, view, view === "compare" ? previous : undefined);
  const viewer = signInEnabled ? (await auth())?.standardViewer : undefined;
  async function logout() { "use server"; await signOut({ redirectTo: selectedPath }); }
  const comparisons = view === "compare" && previous ? compareVersions(previous, version) : [];
  const explanation = collection.explanation?.trim();

  return <>
    <header className="topbar"><div className="topbar-inner">
      <Link href="/" className="brand"><span className="brand-icon" aria-hidden="true">L</span><strong>LeaseForms</strong><span className="top-divider" /> <span className="brand-section">Standard</span></Link>
      {viewer ? <form className="account" action={logout}><span>{viewer.name}</span><button className="outline small">Sign out</button></form>
      : <Link className="outline small" href={"/sign-in?next=" + encodeURIComponent(selectedPath)}>Sign in <span aria-hidden="true">↗</span></Link>}
    </div></header>
    <main className="shell">
      <div className="intro">
        <div className="crumb"><span>Clause library</span><span aria-hidden="true">/</span><span>{collection.family}</span></div>
        <h1>{collection.title}</h1>
        <p>{collection.description || "Read the clause, preview sample wording, and discuss this version."}</p>
      </div>
      <div className="workspace">
        <CatalogNav key={variant} selected={variant} items={navigation} />
        <div className="detail">
          <section className="paper clause" aria-labelledby="clause-heading">
            <div className="clause-header">
              <div className="clause-title"><h2 id="clause-heading">{collection.family}</h2><span className={"draft " + (version.status === "approved" ? "approved" : "")}>{version.status}</span></div>

            </div>
            <nav className="tabs" aria-label="Clause views">
              <Link aria-current={view === "wording" ? "page" : undefined} href={path(variant, version)}>Wording</Link>
              <Link aria-current={view === "preview" ? "page" : undefined} href={path(variant, version, "preview")}>Lease preview</Link>
              {previous && <Link aria-current={view === "compare" ? "page" : undefined} href={path(variant, version, "compare", previous)}>Compare versions</Link>}
            </nav>
            <div className="clause-body">
              {view === "wording" && <><div className="view-label">Clause text <span>{label(version)}</span></div><p className="legal">{version.text}</p></>}
              {view === "preview" && <>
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
            viewer={viewer && { moderator: viewer.moderator }} available={discussionReady() && signInEnabled} />
        </div>
        <aside className="history">
          <h2>Version history</h2>
          <nav aria-label="Version history">{collection.versions.map((entry) =>
            <Link key={entry.id} href={path(variant, entry, view)} className={"history-row " + (entry.id === version.id ? "current" : "")}
              aria-current={entry.id === version.id ? "page" : undefined}>
              <span className="version-chip">{label(entry)}</span><span><strong>{entry.number.startsWith("feature-") ? "Equipment option" : entry.number.startsWith("source-") ? "Original wording" : entry.current ? "Current version" : "Earlier version"}</strong>
                <small>{entry.status}</small></span>
            </Link>
          )}</nav>
          {previous && <Link className="compare-link" href={path(variant, version, "compare", previous)}>Compare {label(previous)} and {label(version)} <span aria-hidden="true">→</span></Link>}
        </aside>
      </div>
    </main>
    <footer className="footer">LeaseForms Standard <span>Public prototype</span></footer>
  </>;
}

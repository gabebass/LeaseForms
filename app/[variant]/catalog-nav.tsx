"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Variant } from "@/standard/catalog";
import { BrowseLink } from "./navigation";
import Reader from "./reader";

type Props = {
  variants: Variant[]; viewer?: { name: string; moderator: boolean; editor?: boolean };
  available: boolean;
};

export default function Catalog({ variants, viewer, available }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = variants.find(v => "/" + v.slug === pathname);
  const [query, setQuery] = useState(params.get("q")??"");
  const [family, setFamily] = useState("");
  const [expanded, setExpanded] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const families = [...new Set(variants.map(v => v.family))];
  const indexed = useMemo(() => variants.map(v => ({
    item: v, search: [v.title, v.family, ...(v.topics??[]), ...(v.relatedTopics??[]).flatMap(t=>[t.family,t.topic]), v.description, ...v.versions.flatMap(x => [x.id, x.text])].join(" ").toLowerCase(),
  })), [variants]);
  const words = query.toLowerCase().trim().split(/\s+/);
  const results = indexed.filter(x => words.every(word => x.search.includes(word))).map(x => x.item);
  const matchesFamily=(v:Variant,name:string)=>v.family===name||v.relatedTopics?.some(t=>t.family===name);
  const visible = results.filter(v => !family || matchesFamily(v,family));
  const versionCount = visible.reduce((n,v) => n + v.versions.length, 0);
  const position = visible.findIndex(v => v.slug === current?.slug);
  const incoming=params.get("q")??"";
  useEffect(()=>{
    if(pathname==="/clauses")setQuery(incoming);
  },[incoming,pathname]);
  useEffect(() => {
    setExpanded(false);
    document.title = (current?.title ?? "Clause library") + " | LeaseForms";
    const active = document.querySelector<HTMLElement>(".library-list [aria-current=page]");
    if (active) active.scrollIntoView({ block: "nearest" });
  }, [current]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey ||
          (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]"))) return;
      e.preventDefault();
      setExpanded(true);
      requestAnimationFrame(() => search.current?.focus());
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  function reset() { setQuery(""); setFamily(""); }
  const noResults = <div className="empty-state"><strong>No clauses found</strong>
    <button type="button" onClick={reset}>Clear filters</button></div>;
  return <>
    <main className={"shell library " + (current ? "reading" : "browsing")}>
      <aside className="library-rail">
        {current && <div className="rail-tools">
          <BrowseLink href={query?"/clauses?q="+encodeURIComponent(query):"/clauses"} className="back-link">← Clause library</BrowseLink>
          <button className="outline small mobile-browse" aria-expanded={expanded} aria-controls="filters"
            onClick={() => setExpanded(!expanded)}>{expanded ? "Close" : "Browse clauses"}</button>
        </div>}
        <div id="filters" className={expanded ? "expanded" : ""}>
          <label className="search-box">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
            <input type="search" ref={search} aria-label="Search clauses" placeholder="Search clauses" value={query}
              onChange={e => setQuery(e.target.value)} /><kbd>/</kbd>
          </label>
          <select className="family-select" aria-label="Clause family" value={family} onChange={e => setFamily(e.target.value)}>
            {["", ...families].map(f => <option key={f} value={f}>
              {f || "All clauses"} ({f ? results.filter(v => matchesFamily(v,f)).length : results.length})
            </option>)}
          </select>
          <nav aria-label="Filter by family" className="family-filters">
            {["", ...families].map(f => <button type="button" key={f} aria-pressed={family === f} onClick={() => setFamily(f)}>
              {f || "All clauses"}<span>{f ? results.filter(v => matchesFamily(v,f)).length : results.length}</span>
            </button>)}
          </nav>
          {current && <nav className="library-list" aria-label="Clauses">
            {visible.map(v => <BrowseLink key={v.slug} href={"/" + v.slug}
              aria-current={current.slug === v.slug ? "page" : undefined}>{v.title}</BrowseLink>)}
            {!visible.length && noResults}
          </nav>}
        </div>
      </aside>
      <div className="library-content">
        {current ? <>
          <div className="reader-tools">
            <span>{current.family === current.title ? "Clause library" : current.family}</span>
            {viewer?.editor&&<Link className="inline" href={"/admin?clause="+encodeURIComponent(current.slug)+"&v="+encodeURIComponent(params.get("v")??current.versions[0].number)}>Manage clause</Link>}
            <nav aria-label="Adjacent clauses">
              {position > 0 && <BrowseLink href={"/" + visible[position - 1].slug}>← Previous</BrowseLink>}
              {position >= 0 && position < visible.length - 1 && <BrowseLink href={"/" + visible[position + 1].slug}>Next →</BrowseLink>}
            </nav>
          </div>
          <Reader collection={current} viewer={viewer} available={available} />
        </> : <>
          <div className="index-title"><h1>Clause library</h1>
            <Link className="outline" href="/updates">Review updates</Link>
            <p aria-live="polite">{visible.length} {visible.length === 1 ? "clause" : "clauses"} · {versionCount} {versionCount === 1 ? "version" : "versions"}</p>
          </div>
          {!visible.length && noResults}
          {families.map(f => {
            const items = visible.filter(v => v.family === f);
            if (!items.length) return null;
            return <section key={f} className="index-group">
              <h2>{f}<small>{items.length}</small></h2>
              <div className="index-rows">{items.map(v => <BrowseLink key={v.slug} href={"/" + v.slug}>
                <span>{v.title}</span>
                <small>{v.versions.length > 1 ? v.versions.length + " versions" : v.versions[0].status}</small>
                <span aria-hidden="true">→</span>
              </BrowseLink>)}</div>
            </section>;
          })}
        </>}
      </div>
    </main>
  </>;
}

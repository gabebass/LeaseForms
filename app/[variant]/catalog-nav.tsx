"use client";

import Link from "next/link";
import { useState } from "react";

type Item = { slug: string; family: string; title: string; count: number; search: string };

export default function CatalogNav({ items, selected }: { items: Item[]; selected: string }) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = items.filter(item => words.every(word => item.search.includes(word)));
  const families = [...new Set(matches.map(item => item.family))];
  return <aside className="rail">
    <h2>Clause library · {items.length}</h2>
    <input type="search" aria-label="Search clauses" placeholder="Search clauses" value={query}
      onChange={event => setQuery(event.target.value)} />
    <nav aria-label="Clause families">
      {!matches.length && <p role="status">No matching clauses.</p>}
      {families.map(family => {
        const group = matches.filter(item => item.family === family);
        return <details key={family} open={!!query || group.some(item => item.slug === selected)}>
          <summary>{family} <small>{group.length}</small></summary>
          <div className="family-list">{group.map(item =>
            <Link key={item.slug} className={"nav-card " + (item.slug === selected ? "chosen" : "")}
              href={"/" + item.slug} aria-current={item.slug === selected ? "page" : undefined}>
              {item.title}{item.count > 1 && <span>{item.count} versions</span>}
            </Link>)}</div>
        </details>;
      })}
    </nav>
  </aside>;
}

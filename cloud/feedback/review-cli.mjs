import { readFileSync } from "node:fs";
import { readLibrary, review } from "./library-review.mjs";
import { ruleHash } from "./rules.mjs";

async function sample() {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  try {
    const load = name => db.exec(readFileSync(new URL("./"+name+".sql",import.meta.url),"utf8"));
    for (const name of ["clauses","schema","fields"]) await load(name);
    for (const name of ["replacement","repair","maintenance","shared-building-systems",
      "shared-building-systems-maintenance","shared-building-systems-repair",
      "shared-building-systems-replacement","shared-building-systems-responsibility-boundary",
      "shared-building-systems-initial-payment","business-day","calendar-day",
      "references-to-days","computation-of-time"]) await load(name+"-release");
    return await readLibrary(db);
  } finally { await db.close(); }
}
async function live() {
  if (!process.env.LEASEFORMS_REVIEW_URL) throw Error("Missing read-only connection");
  const { Client } = (await import("pg")).default;
  const client = new Client({connectionString:process.env.LEASEFORMS_REVIEW_URL,connectionTimeoutMillis:8000});
  await client.connect();
  try { return await readLibrary(client,{allowPartial:true}); }
  finally { await client.end(); }
}
try {
  const [source,query,file,...extra] = process.argv.slice(2);
  if (!["--sample","--sql"].includes(source) || !query?.trim() || extra.length)
    throw Error("Expected --sample or --sql, query or *, optional scenario path");
  const scenario = file ? JSON.parse(readFileSync(file,"utf8")) : {};
  if (!scenario || Array.isArray(scenario) || typeof scenario !== "object" ||
      Object.keys(scenario).some(key=>!["proposals","selected","facts"].includes(key)) ||
      (scenario.facts && !scenario.selected)) throw Error("Invalid scenario");
  const {rows,counts,missing} = await (source === "--sample" ? sample() : live());
  const {links,findings} = review(rows,scenario);
  const records = rows.concat(scenario.proposals ?? []);
  const keys = query.toLowerCase().split("|").map(k=>k.trim()).filter(Boolean);
  const matches = records.filter(r=>query === "*" || keys.some(k=>JSON.stringify(r).toLowerCase().includes(k)));
  const ids = new Set(matches.map(r=>r.id));
  // Keep upstream and downstream traversals separate so common terms do not flood the result.
  function trace(reverse) {
    const seen = new Set(ids);
    for (const id of seen)
      for (const link of links) {
        if (reverse && link.to.includes(id)) seen.add(link.from);
        if (!reverse && link.from === id) for (const target of link.to) seen.add(target);
      }
    return [...seen].filter(id=>!ids.has(id));
  }
  console.log(JSON.stringify({source,counts,missing,snapshot:ruleHash([...rows].sort((a,b)=>a.id.localeCompare(b.id))),
    coverage:"Partial. Search filters records only. Findings cover the inventory or explicit selection. Semantic review required.",
    scenario:scenario.selected ?? null, matches,dependents:trace(true),dependencies:trace(false),
    links:links.filter(l=>ids.has(l.from)||l.to.some(x=>ids.has(x))),findings},null,2));
  if (missing.length) process.exitCode = 2;
} catch (error) {
  console.error("Review incomplete. Check arguments, input, database permissions, schema and dependencies.",error.code ?? "");
  if (process.argv[2] === "--sample") console.error(error.message);
  process.exitCode = 2;
}

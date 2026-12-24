import { createHash } from "node:crypto";
import {classification} from "./taxonomy.mjs";

// Retain historical recovery formulas and their descendants for existing leases.
const retiredRoots = new Set([
  "leaseforms.maintenance.expense-pool-capital-recovery@1",
  "leaseforms.maintenance.direct-capital-recovery@1",
  "leaseforms.maintenance.direct-capital-recovery@2",
]);

const names = {
  "feature-priority": "Equipment priority", "feature-maintenance-and-repair": "Equipment maintenance and repair",
  "systems-tenant-multi": "Tenant systems · multi-tenant", "systems-tenant-single": "Tenant systems · single-tenant",
  "building-proportionate-share": "Building expense share", "heading": "Section heading",
  "all-tenant-no-landlord-items": "No landlord maintenance duties",
};
const sample = {
  coveredExpenses:"Real Estate Taxes and Property Insurance", expenseStop:"$40,000 for the Leased Premises", camBaseYear:"2026",
  amount: "Ten Thousand ($10,000) Dollars", share: "20", shared_items: "shared parking areas and private roads",
  items: "property insurance and utilities serving the building outside the common areas",
  numerator: "2,500", denominator: "10,000", includedFeatures: " The interior allocation also includes loading docks.",
  features: "electrical systems and HVAC systems", feature: "HVAC systems",
  maintain: "Tenant", repair: "Tenant", replace: "Landlord",
};
function title(key) {
  return key.replaceAll("-", " ").replace(/^./, c => c.toUpperCase()).replace(/hvac/gi, "HVAC");
}
function example(record, note) {
  const saved = note?.samples?.[record.id];
  if (saved && saved.digest === createHash("sha256").update(record.text).digest("hex")) {
    const { preview, previewBasis, alternatives } = saved;
    return { preview, previewBasis, alternatives };
  }
  const preview = record.text.replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(sample, key) ? sample[key] : token);
  return { preview, previewBasis: preview.includes("{") ? "template" : "illustration", alternatives: [] };
}

export function buildCatalog(libraries, notes) {
  const groups = new Map(), ids = new Set(), routes = new Set();
  for (const [file, library] of Object.entries(libraries)) {
    const folder = file.split(/[\\/]/)[0];
    const fallback = library.familyTitle ?? title(folder);
    for (const record of library.versions ?? [library.version]) {
      if (!record?.id?.includes("@") || !record.text?.trim() || !record.status || ids.has(record.id))
        throw Error("Invalid or duplicate clause in " + file + ": " + record?.id);
      ids.add(record.id);
      const subject = classification(record.id);
      const [base, number] = record.id.split("@");
      const key = record.variantId ?? base;
      const note = notes[key];
      if (!groups.has(key)) {
        const short = key.split(".").at(-1);
        const slug = note?.slug ?? key.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        if (routes.has(slug)) throw Error("Duplicate catalog route " + slug);
        routes.add(slug);
        groups.set(key, {
          slug, ...(subject ?? {family:fallback,familyId:record.familyId}),
          title: note?.title ?? record.title ?? ((names[short] ?? title(short)) + (number.startsWith("action-") ? " · specific duties" : "")),
          description: note?.description ?? record.description ?? "",
          explanation: note?.explanation ?? record.explanation ?? "", versions: [],
        });
      }
      const group = groups.get(key);
      if (!number || group.versions.some(v => v.number === number)) throw Error("Ambiguous version " + record.id);
      group.versions.push({ id: record.id, number, status: record.status, current: false,
        ...(retiredRoots.has(record.assemblyRoot ?? record.id) ? { retired: true } : {}),
        ...(record.hotdocs ? { hotdocs: record.hotdocs } : {}),
        text: record.text, publishedAt: record.publishedRevision, assemblyRoot: record.assemblyRoot ?? record.id, ...example(record, note) });
    }
  }
  const normalized = value => value.normalize("NFKC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("en");
  const seen = new Set();
  for (const group of [...groups.values()].sort((a,b) => a.slug.localeCompare(b.slug))) {
    const original = group.title.trim();
    const candidates = [original, original + " · " + group.family, original + " · " + group.slug];
    group.title = candidates.find(value => value && !seen.has(normalized(value)));
    for (let n = 2; !group.title; n++) {
      const fallback = original + " · " + group.slug + " " + n;
      if (!seen.has(normalized(fallback))) group.title = fallback;
    }
    seen.add(normalized(group.title));
    group.versions.sort((a,b) => Number(!!a.retired) - Number(!!b.retired) || Number(b.status === "approved") - Number(a.status === "approved") || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") || Number(a.number.startsWith("feature-")) - Number(b.number.startsWith("feature-")) || b.number.localeCompare(a.number, "en", { numeric: true }));
    if (!group.versions[0].retired) group.versions[0].current = true;
  }
  return [...groups.values()].sort((a,b) => a.family.localeCompare(b.family) || a.title.localeCompare(b.title));
}

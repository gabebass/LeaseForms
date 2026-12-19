import names from "../cloud/feedback/clause-ids.json";
import type { Variant } from "./catalog";

// Storage keys stay private and immutable for approvals, feedback and pins.
// These names are assigned once, independent of future title or layout changes.
const publicNames = new Map<string, string>(Object.entries(names));
const storageNames = new Map([...publicNames].map(([key, name]) => [name, key]));
if (storageNames.size !== publicNames.size) throw Error("Duplicate public clause name");

export function publicId(key: string) {
  const [stem, revision] = key.split("@");
  const name = publicNames.get(stem);
  if (!name) {
    if (stem.startsWith("r107.")) throw Error("Missing public clause name");
    return key;
  }
  return name + "@" + revision.replace(/^source-/, "");
}

export function storageId(id: string) {
  const [name, revision] = id.split("@");
  const stem = storageNames.get(name);
  if (!stem) return id;
  return stem + "@" + (/^\d+$/.test(revision) ? "source-" : "") + revision;
}

export function namedCatalog(groups: Variant[]): Variant[] {
  const ids = new Set<string>(), routes = new Set<string>();
  return groups.map(group => {
    const versions = group.versions.map(v => {
      const id = publicId(v.id);
      if (ids.has(id) || (v.id !== id && storageId(id) !== v.id)) throw Error("Ambiguous public clause ID");
      ids.add(id);
      return { ...v, storageKey: v.id, id, number: id.split("@")[1], assemblyRoot: publicId(v.assemblyRoot ?? v.id) };
    });
    const slug = group.slug.startsWith("r107-")
      ? versions[0].id.split("@")[0].replaceAll(".", "-") : group.slug;
    if (routes.has(slug)) throw Error("Ambiguous public clause route");
    routes.add(slug);
    return { ...group, slug, familyId: group.familyId.replace(/^r107\./, "leaseforms."), versions };
  });
}

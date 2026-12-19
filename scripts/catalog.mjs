// Import-time utilities only. Neither runtime reads the seed files.
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildCatalog } from "../cloud/feedback/catalog.mjs";

export const root = resolve(import.meta.dirname, "..");
export const read = path => JSON.parse(readFileSync(path, "utf8"));
export const notes = read(join(root, "standard/catalog-notes.json"));
export function seeds(dir = join(root, "leaseforms/clauses")) {
  return Object.fromEntries(readdirSync(dir, { recursive: true }).filter(f => f.endsWith(".json")).sort()
    .map(file => [file.replaceAll("\\", "/"), read(join(dir, file))]));
}
export function catalog(dir) {
  return buildCatalog(seeds(dir), notes);
}

import { namedCatalog } from "./identifiers";
import { cache } from "react";
import { backend, backendReady } from "./backend";
import type { Variant } from "./catalog";

export const loadCatalog = cache(async function loadCatalog(): Promise<Variant[]> {
  if (backendReady()) return namedCatalog(await backend<Variant[]>("/catalog", "GET"));
  if (process.env.NODE_ENV !== "development" && process.env.LEASEFORMS_LOCAL_SQL !== "1")
    throw new Error("Configure the SQL clause service before serving the catalog");
  const response = await fetch("http://127.0.0.1:8791/catalog", {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("SQL clause catalog unavailable");
  return namedCatalog(await response.json());
});

export async function databaseKey(id: string) {
  for (const group of await loadCatalog()) {
    const found = group.versions.find(v => v.id === id);
    if (found) return found.storageKey ?? id;
  }
  throw Error("Unknown version");
}

export async function hasVersion(id: string) {
  return (await loadCatalog()).some(group => group.versions.some(v => v.id === id));
}

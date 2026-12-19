import { createHash } from "node:crypto";
import type { Variant } from "./catalog";
import { compileSource, sampleDefaults } from "./hotdocs.mjs";
import { readable } from "./presentation.mjs";
import { loadCatalog } from "./library";

export async function publicCatalog(): Promise<Variant[]> {
  const groups = await loadCatalog();
  return groups.map(group => ({ ...group, versions: group.versions.map(version => {
    const { hotdocs, ...record } = version;
    if (!hotdocs) return record;
    const { fields } = hotdocs;
    const text = readable(record.text);
    return {
      ...record, text, preview: "",
      sourceHash: createHash("sha256").update(record.text).digest("hex"),
      variation: { fields, visibility: { ...hotdocs.visibility,
          prompts: { ...hotdocs.shared, ...hotdocs.visibility.prompts } }, program: compileSource(record.text),
        defaults: sampleDefaults(record.text, fields) },
    };
  }) }));
}

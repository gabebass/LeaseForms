import { createHash } from "node:crypto";
import type { Variant } from "./catalog";
import { compileSource } from "./hotdocs.mjs";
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
      variation: { fields, visibility: hotdocs.visibility, program: compileSource(record.text),
        defaults: Object.fromEntries(Object.entries(fields).map(([name, f]) => [name,
          f.type === "dialog" ? "1" : f.type === "trueFalse" ? "Yes" :
            f.options.find(opt => record.text.includes(name + ' = "' + opt + '"')) ?? f.options[0] ?? ""])) },
    };
  }) }));
}

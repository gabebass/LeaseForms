import names from "../cloud/feedback/clause-ids.json";
// Only for reading historical lease manifests. New pins already use database IDs.
const publicNames = new Map<string, string>(Object.entries(names));
export function publicId(key: string) {
  const [stem, revision] = key.split("@");
  const name = publicNames.get(stem);
  if (!name) {
    if (stem.startsWith("r107.")) throw Error("Missing public clause name");
    return key;
  }
  return name + "@" + revision.replace(/^source-/, "");
}

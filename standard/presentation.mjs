import { fieldId } from "./hotdocs.mjs";

// Keep every alternative visible during editorial review, even when the
// example answers omit that alternative in the reader.
export function wordingParts(text) {
  return text.split(/(«[^»]*»)/u);
}

export function labelFor(part) {
  const token = part.slice(1, -1).trim();
  if (token === ".a" || token === ".ae") return "";
  if (token.startsWith("END IF")) return "End of variation";
  if (token === "END REPEAT") return "End of group";
  if (token === "ELSE") return "Otherwise";
  if (token.startsWith("REPEAT ")) return "For each " + fieldId(token.slice(7).split(":")[0]);
  if (/^(ELSE )?IF /.test(token)) return token
    .replace(/^ELSE IF /, "Alternatively, when ").replace(/^IF /, "When ")
    .replace(/ANSWERED\(\s*(.*?)\s*\)/g, "$1 is provided")
    .replace(/COUNT\(\s*(.*?)\s*\) > 1/g, (_, name) => "multiple entries for " + fieldId(name))
    .replaceAll(" != TRUE", " is off").replaceAll(" != ", " is not ")
    .replace(/\s+= /g, " is ")
    .replaceAll(" AND ", " and ").replaceAll(" OR ", " or ");
  return token.split(":")[0];
}

export function readable(text) {
  return wordingParts(text).map((part, index) => {
    if (!(index % 2)) return part;
    const label = labelFor(part);
    return label ? "[" + label + "]" : "";
  }).join("");
}

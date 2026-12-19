import { readFileSync } from "node:fs";
import { renderSource } from "../standard/hotdocs.mjs";

const { answers, templates } = JSON.parse(readFileSync(0, "utf8"));
const results = templates.map(({ text, fields }) => renderSource(text, answers, fields));
process.stdout.write(JSON.stringify(results));

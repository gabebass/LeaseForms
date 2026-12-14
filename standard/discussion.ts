import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { demoEnabled } from "@/auth";
import { backend, backendReady } from "./backend";
import type { Feedback, FeedbackKind } from "./catalog";

type Stored = Feedback & { authorId: string };
type Viewer = { id: string; name: string; moderator: boolean };
type Change = { id: string; status: "published" | "hidden" };
const folder = join(process.cwd(), ".standard-local");
const log = join(folder, "feedback.ndjson");
export const discussionReady = () => demoEnabled || backendReady();

function localRows() {
  const rows = new Map<string, Stored>();
  if (!existsSync(log)) return rows;
  for (const line of readFileSync(log, "utf8").split("\n").filter(Boolean)) {
    const event = JSON.parse(line) as Stored | Change;
    if ("version" in event) rows.set(event.id, event);
    else Object.assign(rows.get(event.id) ?? {}, { status: event.status });
  }
  return rows;
}

function append(event: Stored | Change) {
  mkdirSync(folder, { recursive: true });
  appendFileSync(log, JSON.stringify(event) + "\n");
}

function publicRow({ authorId: _authorId, ...feedback }: Stored): Feedback { return feedback; }

export async function listFeedback(version: string, viewer?: Viewer): Promise<Feedback[]> {
  if (!discussionReady()) return [];
  if (!demoEnabled) return backend<Feedback[]>("/feedback", "GET", new URLSearchParams({
    version, viewer: viewer?.id ?? "", moderator: viewer?.moderator ? "true" : "false",
  }));
  return [...localRows().values()].filter((entry) => entry.version === version && (
    entry.status === "published" || viewer?.moderator || (entry.status === "pending" && viewer?.id === entry.authorId)
  )).reverse().slice(0, 100).map(publicRow);
}

export async function postFeedback(version: string, kind: FeedbackKind, body: string, viewer: Viewer): Promise<Feedback> {
  if (!demoEnabled) return backend<Feedback>("/feedback", "POST", new URLSearchParams(), { version, kind, body, author: viewer.name, authorId: viewer.id });
  const entry: Stored = { id: randomUUID(), version, kind, body, author: viewer.name, authorId: viewer.id,
    status: "pending", createdAt: new Date().toISOString() };
  append(entry);
  return publicRow(entry);
}

export async function moderateFeedback(id: string, status: Change["status"], viewer: Viewer) {
  if (!viewer.moderator) throw new Error("Editorial permission required");
  if (!demoEnabled) return backend("/feedback", "PATCH", new URLSearchParams(), { id, status, moderatorId: viewer.id });
  if (!localRows().has(id)) throw new Error("Unknown feedback item");
  append({ id, status });
}

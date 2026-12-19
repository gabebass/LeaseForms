import { databaseKey } from "@/standard/library";
import { auth, signInEnabled } from "@/auth";
import { hasVersion } from "@/standard/library";
import { feedbackKinds, type FeedbackKind } from "@/standard/catalog";
import { discussionReady, listFeedback, moderateFeedback, postFeedback } from "@/standard/discussion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const error = (message: string, status: number) => Response.json({ error: message }, { status });
function sameOrigin(request: Request) {
  try {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    const host = request.headers.get("host") ?? url.host;
    const protocol = request.headers.get("x-forwarded-proto") === "https" ? "https:" : url.protocol;
    return origin === new URL(protocol + "//" + host).origin;
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const version = new URL(request.url).searchParams.get("version");
  if (!version) return error("Clause version not found.", 404);
  const viewer = signInEnabled ? (await auth())?.standardViewer : undefined;
  try {
    if (!await hasVersion(version)) return error("Clause version not found.", 404);
    const posts = await listFeedback(await databaseKey(version), viewer);
    return Response.json({ feedback: posts.map(post => ({ ...post, version })) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return error("Discussion is temporarily unavailable.", 503);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Invalid request origin.", 403);
  if (!discussionReady() || !signInEnabled) return error("Posting is unavailable.", 503);
  const viewer = (await auth())?.standardViewer;
  if (!viewer) return error("Sign in to post feedback.", 401);
  const data = await request.json().catch(() => null);
  const body = typeof data?.body === "string" ? data.body.trim() : "";
  if (!data || typeof data.version !== "string"
      || !feedbackKinds.includes(data.kind) || body.length < 10 || body.length > 2000) {
    return error("Select a feedback type and enter between 10 and 2,000 characters.", 400);
  }
  try {
    if (!await hasVersion(data.version)) return error("Clause version not found.", 404);
    const post = await postFeedback(await databaseKey(data.version), data.kind as FeedbackKind, body, viewer);
    return Response.json({ ...post, version: data.version }, { status: 201 });
  } catch {
    return error("Feedback could not be saved right now.", 503);
  }
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return error("Invalid request origin.", 403);
  const viewer = signInEnabled ? (await auth())?.standardViewer : undefined;
  if (!viewer?.moderator) return error("Editorial permission required.", 403);
  const data = await request.json().catch(() => null);
  if (!data || typeof data.id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.id) ||
      !["published", "hidden"].includes(data.status)) return error("Invalid moderation action.", 400);
  try {
    await moderateFeedback(data.id, data.status, viewer);
    return Response.json({ ok: true });
  } catch {
    return error("Feedback could not be updated right now.", 503);
  }
}

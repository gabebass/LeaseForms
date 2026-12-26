import { getVercelOidcToken } from "@vercel/oidc";

export const backendReady = () => Boolean(
  process.env.FEEDBACK_API_URL && process.env.GCP_WORKLOAD_PROVIDER && process.env.GCP_INVOKER_ACCOUNT,
);

export class BackendError extends Error {
  readonly status: number;
  constructor(status: number) {
    super("Standard service returned " + status);
    this.status = status;
  }
}

let cachedIdentity: { token: string; refreshAt: number } | undefined;

async function postJson<T>(url: string, body: object, token?: string): Promise<T> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (token) headers.authorization = "Bearer " + token;
  const response = await fetch(url, {
    method: "POST", headers, body: JSON.stringify(body), cache: "no-store",
    redirect: "error", signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("Cloud identity service returned " + response.status);
  return response.json() as Promise<T>;
}

async function identityToken(audience: string) {
  if (cachedIdentity && Date.now() < cachedIdentity.refreshAt) return cachedIdentity.token;
  const { access_token } = await postJson<{ access_token: string }>("https://sts.googleapis.com/v1/token", {
    audience: process.env.GCP_WORKLOAD_PROVIDER,
    grantType: "urn:ietf:params:oauth:grant-type:token-exchange",
    subjectToken: await getVercelOidcToken(),
    subjectTokenType: "urn:ietf:params:oauth:token-type:jwt",
    requestedTokenType: "urn:ietf:params:oauth:token-type:access_token",
    scope: "https://www.googleapis.com/auth/cloud-platform",
  });
  const account = encodeURIComponent(process.env.GCP_INVOKER_ACCOUNT!);
  const { token } = await postJson<{ token: string }>(
    "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/" + account + ":generateIdToken",
    { audience, includeEmail: true }, access_token,
  );
  cachedIdentity = { token, refreshAt: Date.now() + 45 * 60 * 1000 };
  return token;
}

export async function backend<T>(path: string, method: string, query = new URLSearchParams(), body?: unknown): Promise<T> {
  if (!backendReady()) throw new Error("Standard service is unavailable");
  const url = new URL(path, process.env.FEEDBACK_API_URL);
  if (url.protocol !== "https:") throw new Error("The hosted discussion endpoint must use HTTPS");
  url.search = query.toString();
  const response = await fetch(url, {
    method, headers: { authorization: "Bearer " + await identityToken(url.origin), "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store", redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new BackendError(response.status);
  return response.json() as Promise<T>;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { accountEnabled, demoEnabled, googleEnabled, signIn, signInEnabled } from "@/auth";
import { backend, BackendError } from "@/standard/backend";

const errors: Record<string, string> = {
  credentials: "Check your username and password, then try again.",
  details: "Use a display name of 2–60 characters, a username of 3–24 letters, numbers or underscores, and a password of 12–128 characters.",
  username: "That username is already in use.",
  unavailable: "Sign-in is temporarily unavailable. Please try again.",
  limit: "Too many attempts. Please try again later.",
};

function loginPath(destination: string, register = false, error?: string) {
  const params = new URLSearchParams({ next: destination });
  if (register) params.set("mode", "register");
  if (error) params.set("error", error);
  return "/sign-in?" + params.toString();
}

export default async function SignIn({ searchParams }: {
  searchParams: Promise<{ next?: string; mode?: string; error?: string }>,
}) {
  const { next, mode, error } = await searchParams;
  const destination = typeof next === "string" &&
    (next === "/admin/development" || next === "/admin/decisions" || next === "/admin/rules" || next === "/admin/templates" || next === "/admin/ai" || next === "/admin/fields" || next.startsWith("/admin/fields?") || next === "/admin/questions" || /^\/(?:[a-z\d-]+(?:\?.*)?)?$/i.test(next)) ? next : "/";
  const register = mode === "register";
  async function google() {
    "use server";
    await signIn("google", { redirectTo: destination });
  }
  async function demo(data: FormData) {
    "use server";
    await signIn("credentials", { role: data.get("role"), redirectTo: destination });
  }
  async function account(data: FormData) {
    "use server";
    if (!accountEnabled) redirect(loginPath(destination, register, "unavailable"));
    const username = String(data.get("username") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    if (register) {
      try {
        await backend("/accounts", "POST", undefined, { username, password, displayName: String(data.get("displayName") ?? "").trim() });
      } catch (error) {
        const status = error instanceof BackendError ? error.status : 0;
        const reason = status === 400 ? "details" : status === 409 ? "username" : status === 429 ? "limit" : "unavailable";
        redirect(loginPath(destination, true, reason));
      }
    }
    try {
      await signIn("standard-account", { username, password, redirectTo: destination });
    } catch (error) {
      if (!(error instanceof AuthError)) throw error;
      redirect(loginPath(destination, false, error.type === "CredentialsSignin" ? "credentials" : "unavailable"));
    }
  }
  return <main className="sign-in">
    <Link className="back-link" href={destination.startsWith("/interview")?"/":destination}>← Back</Link>
    <div className="paper login-card">
      <h1>{register ? "Create an account" : "Sign in to LeaseForms"}</h1>
      <p className="muted">Save private lease interviews, resume them on another device, and discuss clause wording.</p>
      {error && Object.hasOwn(errors, error) && <p className="notice" role="alert">{errors[error]}</p>}
      {accountEnabled && <>
        <form className="login-form" action={account}>
          {register && <label>Display name<input name="displayName" autoComplete="nickname" minLength={2} maxLength={60} required /></label>}
          <label>Username<input name="username" autoComplete="username" minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" required /></label>
          <label>Password<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} minLength={12} maxLength={128} required /></label>
          <button className="primary">{register ? "Create account" : "Sign in"}</button>
        </form>
        <p className="login-switch"><Link className="inline" href={loginPath(destination, !register)}>{register ? "Already have an account? Sign in" : "Create an account"}</Link></p>
      </>}
      {googleEnabled && <form action={google}><button className="primary">Continue with Google</button></form>}
      {signInEnabled && demoEnabled && <form className="button-row" action={demo}>
        <button className="primary" name="role" value="visitor">Try as a reader</button>
        <button className="outline" name="role" value="reviewer">Try as an editor</button>
      </form>}
      {!signInEnabled && <p className="notice">Sign-in is awaiting configuration. You can still read and compare the clauses.</p>}
    </div>
  </main>;
}

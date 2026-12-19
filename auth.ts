import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { backend, backendReady, BackendError } from "@/standard/backend";

export const demoEnabled = process.env.NODE_ENV === "development" && process.env.LEASEFORMS_DEMO === "1";
export const googleEnabled = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && process.env.AUTH_SECRET);
export const accountEnabled = backendReady() && !!process.env.AUTH_SECRET;
export const signInEnabled = googleEnabled || accountEnabled || (demoEnabled && !!process.env.AUTH_SECRET);

type Viewer = { id: string; name: string; moderator: boolean; editor?: boolean };

declare module "next-auth" {
  interface Session { standardViewer?: Viewer }
  interface User { moderator?: boolean; editorGrant?: string }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    ...(googleEnabled ? [Google] : []),
    ...(accountEnabled ? [Credentials({
      id: "standard-account", name: "LeaseForms account", credentials: { username: {}, password: {} },
      async authorize({ username, password }) {
        if (typeof username !== "string" || typeof password !== "string") return null;
        try {
          return await backend<Viewer>("/sessions", "POST", undefined, { username: username.trim().toLowerCase(), password });
        } catch (error) {
          if (error instanceof BackendError && [400, 401, 429].includes(error.status)) return null;
          throw error;
        }
      },
    })] : []),
    ...(demoEnabled ? [Credentials({
      name: "Local demo", credentials: { role: {} },
      authorize(credentials) {
        if (credentials.role === "reviewer") return { id: "local-reviewer", name: "Demo reviewer" };
        if (credentials.role === "visitor") return { id: "local-visitor", name: "Demo visitor" };
        return null;
      },
    })] : []),
  ],
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/sign-in" },
  callbacks: {
    signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true;
      if (account?.provider === "standard-account") return accountEnabled;
      return demoEnabled && account?.provider === "credentials";
    },
    jwt({ token, account, user }) {
      if (account?.provider === "google") token.standardId = "google:" + account.providerAccountId;
      if (account?.provider === "standard-account") {
        token.standardId = user.id;
        token.standardModerator = user.moderator === true;
        token.editorGrant = user.editorGrant;
      }
      if (demoEnabled && account?.provider === "credentials") token.standardId = user.id;
      return token;
    },
    session({ session, token }) {
      const id = token.standardId;
      if (typeof id !== "string") return session;
      const email = session.user?.email?.toLowerCase();
      const editors = (process.env.STANDARD_MODERATORS ?? "").toLowerCase().split(",").map((value) => value.trim()).filter(Boolean);
      const moderator = id.startsWith("google:") ? !!email && editors.includes(email)
        : id.startsWith("account:") ? token.standardModerator === true : demoEnabled && id === "local-reviewer";
      session.standardViewer = { id, name: session.user?.name?.trim().slice(0, 80) || "LeaseForms reader", moderator,
        editor: id.startsWith("account:") && typeof token.editorGrant === "string" };
      return session;
    },
  },
});

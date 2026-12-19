import { notFound } from "next/navigation";
import { auth, signInEnabled, signOut } from "@/auth";
import { publicCatalog } from "@/standard/public-catalog";
import { discussionReady } from "@/standard/discussion";
import Catalog from "./[variant]/catalog-nav";

export default async function Library({ slug, version }: { slug?: string; version?: string }) {
  const variants = await publicCatalog();
  if (slug) {
    const group = variants.find(v => v.slug === slug);
    if (!group || (version !== undefined && !group.versions.some(v => v.number === version))) notFound();
  }
  const viewer = signInEnabled ? (await auth())?.standardViewer : undefined;
  async function logout() { "use server"; await signOut({ redirectTo: "/" }); }
  return <Catalog variants={variants} logout={logout} available={discussionReady() && signInEnabled}
    viewer={viewer && { name: viewer.name, moderator: viewer.moderator, editor: viewer.editor }} />;
}

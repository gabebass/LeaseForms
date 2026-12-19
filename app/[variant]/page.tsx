import Library from "../library";

import { loadCatalog } from "@/standard/library";

export async function generateMetadata({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  const group = (await loadCatalog()).find(g => g.slug === variant);
  return { title: (group?.title ?? "Clause") + " | LeaseForms Standard" };
}

export default async function ClausePage({ params, searchParams }: {
  params: Promise<{ variant: string }>; searchParams: Promise<{ v?: string }>;
}) {
  return <Library slug={(await params).variant} version={(await searchParams).v} />;
}

import Library from "../library";

export default async function ClausePage({ params, searchParams }: {
  params: Promise<{ variant: string }>; searchParams: Promise<{ v?: string }>;
}) {
  return <Library slug={(await params).variant} version={(await searchParams).v} />;
}

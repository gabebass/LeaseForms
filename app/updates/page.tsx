import Link from "next/link";
import { publicCatalog } from "@/standard/public-catalog";
import Updates from "./updates";

export const metadata = { title: "Review lease updates | LeaseForms Standard" };

export default async function UpdatesPage() {
  return <main className="shell update-page">
    <Link className="back-link" href="/clauses">← Clause library</Link>
    <h1>Review lease updates</h1>
    <p>Open the JSON manifest saved with your draft. Your lease stays on this device.
      Compare approved wording with the templates used in your draft, then choose which changes to adopt.</p>
    <Updates groups={await publicCatalog()} />
  </main>;
}
export const dynamic = "force-dynamic";

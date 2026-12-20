import Link from "next/link";

export const metadata={title:"New document | LeaseForms"};
const planned=[
  ["Lease amendment","Change specific terms of an existing lease."],
  ["Assignment and assumption","Transfer a tenant’s lease interest and obligations."],
  ["Subordination, nondisturbance and attornment agreement","Address the relationship between tenant, landlord and lender."]
];
export default function NewDocument(){
  return <main className="shell lf-inner">
    <p className="lf-kicker">Templates</p><h1>New document</h1>
    <p>Choose the document you’re preparing.</p>
    <Link className="lf-template" href="/interview?new=lease" prefetch={false}><div><h2>Commercial lease</h2>
      <p>Start with a conversation, upload a letter of intent or use the guided form.</p></div><span>Choose template →</span></Link>
    <h2>Planned templates</h2>
    {planned.map(([title,copy])=><div className="lf-planned" key={title}><h3>{title}</h3><p>{copy}</p></div>)}
  </main>;
}

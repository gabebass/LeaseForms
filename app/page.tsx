import Link from "next/link";
import Form from "next/form";
import Streetscape from "./streetscape";

const topics=[
  ["Rent","M3 5h26v18H3zM6 9h2M24 19h2M16 9a5 5 0 1 0 .01 10A5 5 0 1 0 16 9M8 27h18"],
  ["Maintenance","M5 28l12-12a8 8 0 0 1 9-12l-5 5 3 3 5-5a8 8 0 0 1-9 12L9 30zM5 4l8 8M20 23l6 6 3-3-6-6M4 3l4 1-3 3z"],
  ["Insurance","M16 2Q10 7 4 7v8q1 9 12 15 11-6 12-15V7Q22 7 16 2ZM10 15l4 4 8-9"],
  ["Security deposit","M6 14h20v15H6zM10 14V9a6 6 0 0 1 12 0v5M16 20v4M14 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0"],
];
export default function Home(){
  return <main>
    <section className="lf-hero"><div className="shell">
      <div className="lf-copy">
        <p className="lf-kicker">Commercial leasing</p>
        <h1>A shared standard.<br/><em>A clearer review.</em></h1>
        <p className="lf-lead">Start with standard clauses, add your deal terms and compare draft wording. Everyone can see what changed and where to focus the negotiation.</p>
        <div className="lf-buttons"><Link className="primary" href="/new"><span aria-hidden="true">＋</span> New document</Link>
          <Link className="outline" href="/compare" prefetch={false}>Compare a clause <span aria-hidden="true">→</span></Link></div>
      </div>
      <Streetscape/>
    </div></section>
    <section className="lf-benefits"><div className="shell">
      <div><p className="lf-kicker">Review by exception</p>
        <h2>Know where the draft departs from the standard.</h2>
        <p>Landlords and tenants can see what they’re agreeing to. Brokers can check the deal terms, and lawyers can focus on changes to the agreed wording.</p>
        <Link href="/compare">Compare a draft clause →</Link>
      </div>
      <div className="lf-example">
        <h3>How to read a draft</h3>
        <p>Illustrative example</p>
        <dl>
          <dt>Deal term</dt><dd>The monthly rent is $5,000.</dd>
          <dt>Standard option</dt><dd>The parties choose the standard option for tenant maintenance.</dd>
          <dt>Exception</dt><dd>The draft adds a negotiated cap on repair costs. Review that change together.</dd>
        </dl>
      </div>
    </div></section>
    <section className="shell lf-explore">
      <div className="lf-heading"><h2>Explore the clause library</h2>
        <Link href="/clauses">View all clauses →</Link></div>
      <Form action="/clauses" className="lf-search">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
        <input type="search" name="q" aria-label="Search clauses" placeholder="Search clauses"/>
        <button className="primary">Search</button>
      </Form>
      <div className="lf-topics">{topics.map(([topic,path])=><Link key={topic} href={"/clauses?q="+encodeURIComponent(topic)}>
        <svg viewBox="0 0 32 32" width="31" height="31" stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={path}/></svg>
        {topic}<span aria-hidden="true">↗</span>
      </Link>)}</div>
    </section>
    <footer className="shell lf-foot"><span>LeaseForms</span><Link href="/updates">Review clause updates</Link><Link href="/integrations">Integrations</Link></footer>
  </main>;
}

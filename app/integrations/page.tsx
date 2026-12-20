import Link from "next/link";

export const metadata={title:"Integrations | LeaseForms"};
export default function Integrations(){
  return <main className="shell lf-inner">
    <p className="lf-kicker">Integrations</p><h1>LeaseForms in your AI tools</h1>
    <p>The LeaseForms Model Context Protocol (MCP) integration gives compatible AI clients read-only access to the standard clause library.</p>
    <div className="lf-planned"><h2>What you can do</h2>
      <p>Search approved wording, retrieve a specific version, explore variations, compare clauses and find related provisions.</p>
      <p>Try asking “Find the HVAC maintenance clause and show me which options change who pays for repairs.”</p></div>
    <div className="lf-planned"><h2>Local pilot</h2>
      <p>The adapter runs locally over standard input and output. It requires the LeaseForms repository and authorized access to the clause service. It does not open your private documents.</p>
      <p>Once configured, run <code>python -m leaseforms.mcp_server</code> from the repository using the MCP environment. Installation steps are in <code>docs/mcp.md</code>.</p></div>
    <Link className="primary" href="/clauses">Browse the clause library →</Link>
  </main>;
}

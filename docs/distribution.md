# LeaseForms distribution roadmap

LeaseForms Standard is a shared commercial leasing engine. A single provision can be used independently of a lease transaction or website account workflow. Attorneys, brokers, landlords and tenants can access the capabilities in their preferred workspace. Each channel should share content identifiers, approval rules and version semantics.

## Delivery sequence

1. Core services. Keep the SQL library authoritative. Separate operations from transport, UI and the choice of LLM.
2. Clause library interface. Provide search, exact retrieval, variations, comparison and related provisions through a versioned contract.
3. MCP. Validate the read-only [local v1 adapter](mcp.md) with an MCP client.
4. Hosted integrations. Add a versioned HTTP API and remote MCP transport with individual authentication, scoped entitlements, metering, extraction limits and audit records. Pilot a provider integration before wider distribution. Evaluate ChatGPT, Claude, Word, embedded components and developer SDKs according to demand.
5. Transaction engine. Track facts, sources, conflicts and permissions. Generate role-specific questions from unresolved decisions. Keep proposed changes separate from accepted terms.
6. Document assembly. Generate Word documents using the R107 formatting master, deterministic calculations and approved selections. Preserve lease-specific pins and explicit update choices.
7. Workspace. Provide the optional full website experience with document intake, editable terms, questions, review and exports.
8. Enterprise distribution. Isolate private libraries and support organization licensing, embedded use and OEM agreements.

Each channel can use its host's LLM. Keep calculations and authoritative wording in the engine. Retain owner approval for new or substantively modified standard wording. Transaction edits cannot publish into the standard library.

## Release boundaries

The initial adapter is local and read-only. The Python service interface can be called directly. No public endpoint, provider listing, subscription plan or private customer library is enabled. Before external distribution, validate provider requirements, content licensing, account isolation, revocation and usage controls. Evaluate individual subscriptions, per-document pricing and enterprise licensing separately.

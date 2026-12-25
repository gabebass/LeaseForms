<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## LeaseForms planning sources of truth

At the start of every LeaseForms thread, read [the project handoff](PROJECT_STATUS.md), then the two planning documents below. Check the branch, working tree and latest commits before editing. Respect uncommitted work and reconcile newer evidence with the handoff.

Update PROJECT_STATUS.md in the same change when priorities, decisions, verification results, deployments or next steps change. Keep it concise, distinguish local from deployed work and link to the detailed records. Never include credentials or private transaction data.

- [Product requirements and architecture](docs/architecture.md) governs approved requirements, design principles and architectural decisions.
- [Development roadmap](docs/distribution.md) governs priorities, implementation status and milestone acceptance criteria.

Use these documents over older plans and chat summaries. When the owner changes direction, follow the latest instruction and update the relevant document in the same change. Keep proposals distinct from approved decisions. When work changes milestone status, update the roadmap with implementation evidence, verification results and remaining gaps.

When adding a PostgreSQL role or schema, changing the table creator, or moving application tables, follow the [table privilege checklist](docs/leaseforms-standard.md#postgresql-table-privileges). Configure and verify full table privileges for `postgres` for each application table creator and schema pair.

Planning decisions do not authorize changes to approved legal wording. Follow the [clause approval policy](docs/crelease/approval-policy.md) and preserve SQL as the authoritative clause library.

For LeaseForms library drafting, additions, review, revision, retirement, replacement or audit, use the [LeaseForms Library Drafting and Review skill](.agents/skills/leaseforms-library-review/SKILL.md). Document cross-library effects and limits before approval. Apply the [drafting standards](docs/crelease/drafting-standards.md). Continue with explicitly partial local evidence if authoritative access is unavailable.

# LeaseForms

## Project Overview

LeaseForms is a published commercial leasing standard, supported by software that enables people, AI agents and other software platforms to create, negotiate, verify and manage commercial leasing agreements.

We want to become the legal infrastructure that property management platforms can plug into, while maintaining our own direct customer experience.

**Mission.** Help landlords, tenants, brokers and lawyers understand what they are agreeing to, see what changed during negotiations and track their obligations after signing.

**Product ecosystem.** The LeaseForms Standard anchors the product plan. Lease Builder supports drafting, and Lease Checker helps reviewers identify potential conflicts and departures from the Standard. CLM Light brings together Lease Vault and Lease Assistant to track signed agreements, amendments and deadlines. LeaseForms Pro extends these workflows across a portfolio. See the [development roadmap](docs/distribution.md) for delivery status.

**Distribution.** The website serves customers directly. LeaseForms MCP connects AI assistants to the Standard, and the LeaseForms API lets partners embed leasing capabilities in their software. We plan to offer MCP and the API independently, each available without a paid website subscription. All three channels share the same approved provisions and rules.

**Scope.** LeaseForms connects contractual terms to their source provisions. For example, a property manager could use LeaseForms to identify who must maintain an HVAC unit and which amendment changed that duty. The property management platform would schedule the work and handle accounting, collections and day-to-day operations.

## Python tests

From the repository root, install the test dependencies once.

```sh
npm ci --prefix cloud/feedback
python -m venv .standard-local/test-venv
.standard-local/test-venv/Scripts/python.exe -m pip install -r requirements-test.txt
```

On macOS or Linux use `.standard-local/test-venv/bin/python` for the pip command. Stop any local clause server on port 8791 before running `npm run test:python`. The command starts a disposable in-memory SQL service, loads the approved expense and CAM release, runs the Python suite and closes the service. Persistent SQL remains unchanged.

## Project documentation

- [Product requirements and architecture](docs/architecture.md) covers design principles, approved requirements and technical decisions.
- [Development roadmap](docs/distribution.md) tracks priorities, implementation status and milestone acceptance criteria.

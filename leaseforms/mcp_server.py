"""LeaseForms Standard v1 local MCP adapter."""
from typing import Any
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

from .standard import Standard

server = FastMCP('LeaseForms Standard', instructions=(
    'Search first. Use exact version IDs to reproduce results. Approved templates can contain '
    'conditional instructions and merge fields. Do not present templates as completed leases.'))
read = ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False)


@server.tool(annotations=read)
def search_clauses(query: str, limit: int = 5, offset: int = 0) -> dict[str, Any]:
    """Rank approved clauses by keywords. Returns slugs and version IDs. Limit 1–10."""
    return Standard.load().search(query, limit, offset)


@server.tool(annotations=read)
def get_clause(ref: str) -> dict[str, Any]:
    """Read exact approved wording by version ID or the catalog default for a slug."""
    return Standard.load().get(ref)


@server.tool(annotations=read)
def list_variations(ref: str) -> dict[str, Any]:
    """List alternative roots, approved versions, template inputs and conditions by slug or version ID."""
    return Standard.load().variations(ref)


@server.tool(annotations=read)
def compare_clauses(left: str, right: str) -> dict[str, Any]:
    """Compare approved templates by slug or version ID. Returns a line diff from left to right."""
    return Standard.load().compare(left, right)


@server.tool(annotations=read)
def get_related_clauses(ref: str, limit: int = 5) -> dict[str, Any]:
    """Suggest clauses sharing fields or family by slug or version ID. Limit 1–10. Links are heuristic."""
    return Standard.load().related(ref, limit)


if __name__ == '__main__':
    server.run(transport='stdio')

"""LeaseForms Standard v1 local MCP adapter."""
import os
from typing import Any
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

from .standard import Standard

server = FastMCP('LeaseForms Standard', instructions=(
    'Search first. Use exact version IDs. Confirm illustrative defaults and fill missing details '
    'before relying on any wording. An omitted clause has no text.'))
read = ToolAnnotations(readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False)


@server.tool(annotations=read)
def search_clauses(query: str, limit: int = 5, offset: int = 0) -> dict[str, Any]:
    """Rank approved clauses by keywords. Returns slugs and version IDs. Limit 1–10."""
    return Standard.load(meter=os.environ.get("LEASEFORMS_MCP_METER")).search(query, limit, offset)


@server.tool(annotations=read)
def get_clause(ref: str, selections: dict[str, bool | str] | None = None) -> dict[str, Any]:
    """Read clean wording by slug or version ID. Optional selections use choices from list_variations."""
    return Standard.load(meter=os.environ.get("LEASEFORMS_MCP_METER")).get(ref, selections)


@server.tool(annotations=read)
def list_variations(ref: str, selections: dict[str, bool | str] | None = None) -> dict[str, Any]:
    """List approved versions, active elections and open questions. Repeat with accumulated selections after each choice."""
    return Standard.load(meter=os.environ.get("LEASEFORMS_MCP_METER")).variations(ref, selections)


@server.tool(annotations=read)
def compare_clauses(left: str, right: str, left_selections: dict[str, bool | str] | None = None,
                    right_selections: dict[str, bool | str] | None = None) -> dict[str, Any]:
    """Compare selected wording only. Other variations may differ even when the displayed text matches."""
    return Standard.load(meter=os.environ.get("LEASEFORMS_MCP_METER")).compare(left, right, left_selections, right_selections)


@server.tool(annotations=read)
def get_related_clauses(ref: str, limit: int = 5) -> dict[str, Any]:
    """Suggest clauses sharing fields or family by slug or version ID. Limit 1–10. Links are heuristic."""
    return Standard.load(meter=os.environ.get("LEASEFORMS_MCP_METER")).related(ref, limit)


if __name__ == '__main__':
    server.run(transport='stdio')

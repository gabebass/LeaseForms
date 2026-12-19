"""Exercise the local MCP server over stdio using the selected SQL service."""
import asyncio
import os
import re
from pathlib import Path
import sys

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def main():
    env = {k: v for k, v in os.environ.items() if k.startswith('LEASEFORMS_') or k in (
        'FEEDBACK_API_URL', 'APPDATA', 'LOCALAPPDATA', 'CLOUDSDK_CONFIG', 'SYSTEMROOT')}
    params = StdioServerParameters(command=sys.executable, args=['-m', 'leaseforms.mcp_server'],
                                   cwd=Path(__file__).resolve().parents[1], env=env)
    async with stdio_client(params) as streams, ClientSession(*streams) as client:
        await client.initialize()
        tools = (await client.list_tools()).tools
        assert len(tools) == 5 and all(t.annotations.readOnlyHint for t in tools)

        async def call(name, **args):
            response = await client.call_tool(name, args)
            assert not response.isError, response.content
            for part in response.content:
                assert not re.search(r'HotDocs|[\xab\xbb]|\{\w+\}|END IF|END REPEAT', part.text, re.I)
            return response.structuredContent

        results = await call('search_clauses', query='security deposit')
        ref = results['results'][0]['version_id']
        item = await call('get_clause', ref=ref)
        assert item['version_id'] == ref and item['text'] and item['status'] == 'approved'
        variants = await call('list_variations', ref='leaseforms-rent-fixed-monthly')
        assert 'Annual' in variants['inputs']['Rent Type']['options']
        assert 'conditions' not in variants
        party = await call('list_variations', ref='leaseforms.preamble@1', selections={'Lessor Type': 'Entity'})
        assert 'Lessor Marital Status' not in party['inputs']
        assert 'Lessor Entity Description' in {q['id'] for q in party['questions']}
        married = await call('list_variations', ref='leaseforms.preamble@1',
                             selections={'Lessor Type': 'Individual', 'Lessor Marital Status': 'Married'})
        assert 'Include Spouse on Lease' in married['inputs']
        rent = await call('get_clause', ref='leaseforms-rent-fixed-monthly')
        assert '_____' in rent['text'] and 'Base Rent Amount' in rent['missing_details']
        omitted = await call('get_clause', ref='leaseforms-rent-fixed-monthly', selections={'Rent Type': 'Annual'})
        assert not omitted['included'] and omitted['review_notes']
        assert (await call('compare_clauses', left=ref, right='leaseforms-rent-fixed-monthly'))['diff']
        assert (await call('get_related_clauses', ref='leaseforms-rent-fixed-monthly'))['results']
        assert (await client.call_tool('get_clause', {'ref': 'unknown'})).isError
        print('All five read-only tools passed over stdio.')


if __name__ == '__main__':
    asyncio.run(main())

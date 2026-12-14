"""Inventory the uploaded R107 sources. Usage: python extract_r107.py DOCX COMPONENTS."""

import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict, deque
from html import unescape
from pathlib import Path
from zipfile import ZipFile


OUTPUT = Path(__file__).resolve().parent
HD = '{http://www.hotdocs.com/schemas/component_library/2009}'
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
TOKEN = re.compile(r'«([^»]*)»')
QUOTED = re.compile(r'"(?:[^"\n]|"")*"')

# Source anchors for this exact DOCX revision. IDs are persistent design assignments.
SECTIONS = {
    1: 'preamble', 10: 'premises', 17: 'term', 26: 'expense-share', 31: 'rent',
    69: 'dishonored-checks', 77: 'real-estate-taxes', 79: 'property-insurance',
    82: 'common-areas', 102: 'security-deposit', 107: 'use', 109: 'animals',
    111: 'maintenance', 170: 'services', 180: 'janitorial-pest', 182: 'transfers',
    189: 'parking', 191: 'rules-compliance', 193: 'signage', 195: 'improvements',
    233: 'landlord-liability', 235: 'hazardous-substances', 249: 'indemnity-insurance',
    261: 'casualty', 267: 'condemnation', 269: 'liens', 274: 'extension',
    318: 'purchase-option', 324: 'first-refusal', 329: 'estoppel-subordination',
    359: 'notices', 415: 'default-remedies', 461: 'surrender-holdover',
    469: 'quiet-enjoyment', 471: 'miscellaneous', 551: 'execution',
    614: 'exhibit-legal-description', 625: 'exhibit-project', 636: 'exhibit-parking',
    648: 'exhibit-rules', 693: 'exhibit-signage', 710: 'exhibit-landlord-work',
    725: 'exhibit-tenant-work', 736: 'guaranty',
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def tag(node):
    return node.tag.rsplit('}', 1)[-1]


def write(name, payload):
    (OUTPUT / name).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main(doc_path, cmp_path):
    component_bytes = cmp_path.read_bytes()
    source = component_bytes.decode('utf-8-sig')
    start = source.index('<hd:components>')
    end = source.index('</hd:components>') + len('</hd:components>')
    fragment = source[start:end].replace('<hd:components>', f'<hd:components xmlns:hd="{HD[1:-1]}">', 1)
    root = ET.fromstring(fragment)
    nodes = {node.get('name'): node for node in root}
    assert len(nodes) == len(root)
    aliases = defaultdict(list)
    for name in nodes:
        aliases[name.casefold()].append(name)

    def resolve(name):
        if name in nodes:
            return name
        equivalents = aliases.get(name.casefold(), [])
        return equivalents[0] if len(equivalents) == 1 else None

    source_lines = {unescape(m[1]): source.count('\n', 0, m.start()) + 1
                    for m in re.finditer(r'^[ \t]*<hd:\w+ name="([^"]+)"', source, re.M)
                    if unescape(m[1]) in nodes}
    # Longest names win. Mask literals so option labels cannot produce spurious edges.
    matcher = re.compile(r'(?<![\w\'])(' + '|'.join(map(re.escape, sorted(nodes, key=len, reverse=True)))
                         + r')(?![\w\'])', re.I)

    def matches(expression):
        return list(dict.fromkeys(name for m in matcher.finditer(
            QUOTED.sub(lambda m: ' ' * len(m[0]), expression)) if (name := resolve(m[0]))))

    def comparisons(expression):
        result = []
        for m in re.finditer(r'(?:!=|>=|<=|=|>|<)\s*"([^"\n]*)"', expression):
            prefix = expression[:m.start()].rstrip()
            hit = [x for x in matcher.finditer(QUOTED.sub(lambda q: ' ' * len(q[0]), prefix)) if x.end() == len(prefix)]
            if hit:
                name = resolve(hit[-1][0])
                if name and tag(nodes[name]) == 'multipleChoice':
                    values = [o.get('name') for o in nodes[name].findall(f'{HD}options/{HD}option')]
                    result.append({'component': name, 'literal': m[1], 'inExportedOptions': m[1] in values})
        return result

    direct = defaultdict(list)
    unresolved = []
    tokens = []
    groups = []
    stack = []
    records = []
    tables = []
    part_info = []
    with ZipFile(doc_path) as archive:
        for part in archive.namelist():
            if not re.fullmatch(r'word/(document|header\d+|footer\d+|footnotes|endnotes)\.xml', part):
                continue
            xml = archive.read(part)
            story = ET.fromstring(xml)
            paras = list(story.iter(W + 'p'))
            paragraph_ids = {p: f'{part}#P{i:04d}' for i, p in enumerate(paras, 1)}
            for number, table in enumerate(story.iter(W + 'tbl'), 1):
                tables.append({'id': f'{part}#table-{number}',
                               'rows': [[
                                   [paragraph_ids[p] for p in cell.iter(W + 'p')]
                                   for cell in row.findall(W + 'tc')
                               ] for row in table.findall(W + 'tr')]})
            part_info.append({'part': part, 'sha256': digest(xml), 'paragraphCount': len(paras)})
            assert not stack
            for number, paragraph in enumerate(paras, 1):
                locator = f'{part}#P{number:04d}'
                text = ''.join(n.text or '' for n in paragraph.iter() if n.tag in (W + 't', W + 'instrText'))
                assert text.count('«') == text.count('»') == len(TOKEN.findall(text)), locator
                if part == 'word/document.xml' and number in SECTIONS:
                    family = SECTIONS[number]
                elif part != 'word/document.xml':
                    family = None
                numbering = paragraph.find(f'{W}pPr/{W}numPr')
                records.append({'locator': locator, 'family': family, 'text': text,
                                'numbering': {tag(n): n.get(W + 'val') for n in numbering} if numbering is not None else None})
                for slot, m in enumerate(TOKEN.finditer(text), 1):
                    loc = f'{locator}:T{slot}'
                    raw = m[1]
                    value = raw.rstrip('|').strip()
                    context = [g['arms'][-1]['at'] for g in stack]
                    token = {'at': loc, 'span': list(m.span()), 'family': family, 'raw': raw, 'ancestors': context}
                    if value.startswith(('IF ', 'REPEAT ')):
                        kind, operand = value.split(None, 1)
                        group = {'id': loc, 'kind': kind, 'ancestors': context, 'arms': [{'at': loc, 'kind': kind, 'operand': operand}]}
                        groups.append(group)
                        stack.append(group)
                    elif value.startswith('ELSE'):
                        kind, operand = ('ELSE IF', value[8:]) if value.startswith('ELSE IF ') else ('ELSE', '')
                        assert stack[-1]['kind'] == 'IF' and stack[-1]['arms'][-1]['kind'] != 'ELSE', loc
                        stack[-1]['arms'].append({'at': loc, 'kind': kind, 'operand': operand})
                    elif value in ('END IF', 'END REPEAT'):
                        kind, operand = value, ''
                        assert stack[-1]['kind'] == value[4:], loc
                        group = stack.pop()
                        group['end'] = loc
                        group['implicitOmission'] = group['kind'] == 'IF' and group['arms'][-1]['kind'] != 'ELSE'
                    elif value.startswith('.'):
                        kind, operand = 'annotation', ''
                    else:
                        kind, operand = 'merge', value
                    expression, _, fmt = operand.partition(':') if kind in ('merge', 'REPEAT') else (operand, '', '')
                    expression = expression.strip()
                    references = matches(expression) if kind in ('IF', 'ELSE IF') else []
                    if kind in ('merge', 'REPEAT'):
                        if resolved := resolve(expression):
                            references.append(resolved)
                        else:
                            unresolved.append({'at': loc, 'expression': expression, 'kind': kind})
                    if resolved := resolve(fmt.strip()):
                        references.append(resolved)
                    for name in dict.fromkeys(references):
                        direct[name].append(loc)
                    token.update(kind=kind, operand=operand, componentRefs=references,
                                 formatLiteral=fmt or None, comparisons=comparisons(expression))
                    tokens.append(token)
            assert not stack, part

    entry = 'R107 Commercial Lease Interview'
    queue = deque(dict.fromkeys([*direct, entry]))
    included = {}
    while queue:
        name = queue.popleft()
        if name in included:
            continue
        node = nodes[name]
        edges = []
        scripts = []
        for child in node.iter():
            typed_ref = child.get('name') if tag(child) == 'item' else child.get('pattern')
            if typed_ref:
                edges.append({'to': typed_ref, 'kind': tag(child), 'exists': typed_ref in nodes})
            if tag(child) == 'script':
                script = child.text or ''
                scripts.append(script)
                for line_number, line in enumerate(script.splitlines(), 1):
                    for ref in matches(line):
                        edges.append({'to': ref, 'kind': 'script', 'script': len(scripts), 'line': line_number, 'exists': True})
                    for comp in comparisons(line):
                        if not comp['inExportedOptions']:
                            unresolved.append({'at': name, 'script': len(scripts), 'line': line_number, **comp})
                    command = re.match(r'\s*(ASK|SHOW|HIDE|REQUIRE|OPTIONAL|DEFAULT|SET)\s+(.+)', line)
                    if command:
                        target = re.split(r'\s+TO\s+', command[2], maxsplit=1)[0].strip()
                        if not resolve(target):
                            unresolved.append({'at': name, 'script': len(scripts), 'line': line_number,
                                               'expression': target, 'kind': command[1]})
        queue.extend(e['to'] for e in edges if e['exists'] and e['to'] not in included)
        included[name] = {
            'type': tag(node), 'line': source_lines.get(name), 'attributes': node.attrib,
            'options': [dict(choice.attrib) | ({'text': choice.text} if choice.text else {})
                        for choice in node.findall(f'{HD}options/{HD}option')],
            'directAt': direct[name], 'entryPoint': name == entry, 'dependencies': edges,
            'scripts': scripts, 'elementXml': ET.tostring(node, encoding='unicode').strip(),
        }

    def closure(seeds):
        pending = list(seeds)
        reached = set()
        while pending:
            name = pending.pop()
            if name not in reached:
                reached.add(name)
                pending.extend(e['to'] for e in included[name]['dependencies'] if e['exists'])
        return reached

    render = closure([n for n, item in included.items() if item['directAt']])
    interview = closure([entry])
    for name, item in included.items():
        item['paths'] = [path for path, reachable in [('assembly', render), ('interview', interview)] if name in reachable]
    starts = list(SECTIONS)
    body = [r for r in records if r['family'] is not None]
    doc_hash = digest(doc_path.read_bytes())
    assert doc_hash == 'a488149d2c782a4cded2fae49abbc99ec9155b4b36a83b0c82834a77707fab3e', (
        'R107 revision has changed. Re-establish section anchors before regenerating.')
    assert len(body) == 759
    assert all(row['family'] is None or row['family'] in SECTIONS.values() for row in records)
    for token in tokens:
        unresolved.extend({'at': token['at'], **c} for c in token['comparisons'] if not c['inExportedOptions'])
    families = []
    token_by_locator = {t['at']: t for t in tokens}
    for group in groups:
        destinations = [*(a['at'] for a in group['arms'][1:]), group['end']]
        for arm, destination in zip(group['arms'], destinations):
            arm['untilExclusive'] = destination
            arm['componentRefs'] = token_by_locator[arm['at']]['componentRefs']
        group['family'] = token_by_locator[group['id']]['family']
    for start, stop in zip(starts, starts[1:] + [len(body) + 1]):
        family = SECTIONS[start]
        refs = {n for t in tokens if t['family'] == family for n in t['componentRefs']}
        heading = next((r['text'] for r in body[start - 1:stop - 1] if TOKEN.sub('', r['text']).strip()), '')
        families.append({'id': 'r107.' + family, 'versionCandidateId': 'r107.' + family + '@source-1',
                         'sourceRevisionSha256': doc_hash, 'approvalStatus': 'source-captured',
                         'headingExcerpt': heading.split('. ', 1)[0][:130],
                         'from': body[start - 1]['locator'], 'through': body[stop - 2]['locator'],
                         'paragraphTextSha256': digest('\n'.join(r['text'] for r in body[start - 1:stop - 1]).encode('utf-8')),
                         'componentRefs': sorted(refs), 'branchIds': [g['id'] for g in groups
                             if g['family'] == family]})
    write('source-inventory.json', {
        'sources': [{'file': doc_path.name, 'sha256': doc_hash, 'parts': part_info},
                    {'file': cmp_path.name, 'sha256': digest(component_bytes), 'xmlMode': 'isolated components fragment'}],
        'counts': {'library': len(nodes), 'scoped': len(included), 'direct': sum(bool(c['directAt']) for c in included.values()),
                   'assemblyClosure': len(render), 'interviewClosure': len(interview), 'shared': len(render & interview),
                   'scopedTypes': dict(Counter(c['type'] for c in included.values())),
                   'tokens': len(tokens), 'conditions': sum(g['kind'] == 'IF' for g in groups),
                   'repeats': sum(g['kind'] == 'REPEAT' for g in groups), 'families': len(families),
                   'tables': len(tables)},
        'components': dict(sorted(included.items())), 'unresolved': unresolved,
        'clauses': families, 'branches': groups, 'tokens': tokens, 'paragraphs': records, 'tables': tables,
    })


if __name__ == '__main__':
    main(*(Path(arg) for arg in sys.argv[1:]))

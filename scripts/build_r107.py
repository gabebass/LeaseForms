"""Compile only the fingerprinted owner-approved R107 source, never a replacement DOCX."""
from hashlib import sha256
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from docs.crelease import extract_r107

TITLES = """Agreement and parties|Leased premises|Lease term|Proportionate share of expenses|Rent|Dishonored checks|Real estate taxes|Property insurance|Common areas|Security deposit|Permitted use|Animals|Maintenance & repairs|Building services|Janitorial services and pest control|Assignment and subletting|Parking|Laws and property rules|Signage|Condition and improvements|Landlord liability|Hazardous substances|Indemnity and insurance|Damage and destruction|Eminent domain|Liens and encumbrances|Option to extend|Option to purchase|Right of first refusal|Estoppel and subordination|Notices|Default and remedies|Surrender and holdover|Quiet enjoyment|Miscellaneous|Execution|Exhibit A · Legal description|Exhibit · Project|Exhibit · Exclusive parking|Exhibit · Rules and regulations|Exhibit · Approved signage|Exhibit · Landlord work|Exhibit · Tenant work|Guaranty agreement""".split('|')
PARTS = {
    17:'Possession date', 21:'Failure to deliver possession', 23:'Commencement date and term', 25:'Commencement date agreement',
    31:'Rent payment method', 33:'Fixed monthly base rent', 35:'Scheduled base rent',
    52:'Additional rent · Real estate taxes', 56:'Additional rent · Property insurance',
    60:'Additional rent · Common area maintenance', 65:'Late fee', 67:'Partial months',
    170:'Building service responsibilities', 174:'Telecommunications', 176:'Service interruptions', 178:'Sewerage',
    182:'Tenant assignment and subletting', 187:'Landlord transfer and assignment',
    195:'Condition of leased premises', 199:'Landlord improvement obligations',
    201:'Tenant alterations', 203:'Approval of tenant alterations', 204:'Landlord work',
    208:'Tenant work', 212:'Tenant improvement allowance', 231:'Landlord right to make changes',
    235:'Definition of hazardous substances', 239:'Use of hazardous substances', 241:'Landlord environmental representation',
    243:'Hazardous substance indemnification', 249:'Mutual indemnity', 253:'Tenant liability insurance',
    255:'Tenant fire and casualty insurance', 257:'Form of insurance', 259:'Mutual waiver of subrogation',
    269:'Encumbering title', 273:'Liens and right to contest', 329:'Estoppel certificates', 353:'Attornment',
    355:'Subordination of lease', 357:'Further instruments', 359:'Notice delivery', 361:'Notice to landlord',
    387:'Notice to tenant and address changes', 415:'Tenant default', 429:'Landlord default', 433:'Default remedies',
    461:'Surrender of premises', 465:'Tenant property left behind', 467:'Holding over',
    471:'Memorandum of lease', 475:'Interest', 476:'Property owners association and covenants',
    481:'Enforcement expenses', 483:'Inspection and showing', 485:'Non-waiver', 487:'Air quality',
    489:'Mold and mildew', 491:'Security cameras', 493:'Captions, gender and number', 495:'Applicable law',
    497:'Severability', 499:'Deadlines', 501:'Successors', 503:'Force majeure', 505:'Brokers',
    507:'Acceptance of rent', 509:'Premises security', 511:'Complete agreement', 513:'Rent tax', 515:'Survival',
    517:'Jury trial waiver', 519:'Limitation of warranties', 521:'Property name and address',
    523:'Taxes on tenant property', 525:'Prohibited persons', 527:'Healthcare tenant compliance',
    537:'Amendments', 538:'Representation and conflict waiver', 549:'Counterparts',
    551:'Execution and landlord signatures', 577:'Tenant signatures', 596:'Preparer identification',
}


def write(path, value):
    (ROOT / path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf8', newline='\n')


def main():
    with TemporaryDirectory() as temp:
        extract_r107.OUTPUT = Path(temp)
        files = ROOT / 'HotDocs'
        extract_r107.main(files / 'R107 - Commercial Lease Agreement.docx',
                          files / 'OK Real Estate Components - R108 additions (working copy).cmp')
        data = json.loads((Path(temp) / 'source-inventory.json').read_text(encoding='utf8'))
    baseline = json.loads((ROOT / 'leaseforms/r107-baseline.json').read_text(encoding='utf8'))
    if [s['sha256'] for s in data['sources']] != [baseline['sourceSha256'],
            '1f7b6f0e05b4e6b6cc04fb74b164e30fc15d5dd572d00e2f2dc37784d2b6caaa']:
        raise ValueError('Changed HotDocs source requires review')
    rows, plan, hashes = [], [], {}
    paragraphs = [''] + [p['text'] for p in data['paragraphs']]
    for clause, family in zip(data['clauses'], TITLES, strict=True):
        key = clause['id']
        first, last = (int(clause[x][-4:]) for x in ('from', 'through'))
        if first in (102, 111):
            for i in range(first, last + 1):
                roots = [k for k, v in baseline['versions'].items() if v['paragraph'] == i]
                if roots:
                    plan.append({'roots': roots})
                elif paragraphs[i]:
                    if not paragraphs[i].startswith('«'):
                        raise ValueError(i)
                    plan.append({'control': paragraphs[i]})
            continue
        boundaries = [first, *sorted(i for i in PARTS if first < i <= last), last + 1]
        for pos, (start, end) in enumerate(zip(boundaries, boundaries[1:])):
            text = '\n'.join(paragraphs[start:end]).strip('\n')
            tokens = [t for t in data['tokens'] if start <= int(t['at'].split('#P')[1][:4]) < end]
            fields = {}
            for t in tokens:
                for name in t['componentRefs']:
                    c = data['components'][name]
                    if c['type'] not in ('listFormat', 'textFormat'):
                        fields[name] = dict(type=c['type'], options=[o['name'] for o in c.get('options', [])])
            version = f'{key}.p{start:04}@source-1'
            plan.append({'roots': [version]})
            hashes[version] = sha256(text.encode()).hexdigest()
            if not text or len(text) > 12000 or text.count('«') != len(tokens):
                raise ValueError(start)
            rows.append(dict(id=version, familyId=key, familyTitle=family, position=pos,
                             title=PARTS.get(start, family), text=text,
                             hotdocs=dict(start=start, end=end-1, fields=fields,
                                          conditions=sum(t['kind'] == 'IF' for t in tokens))))
    write('cloud/feedback/r107-seed.json', rows)
    write('cloud/feedback/r107-hashes.json', hashes)
    write('leaseforms/r107-plan.json', plan)
    print(len(rows), 'clauses in', len(set(r['familyId'] for r in rows)), 'additional families')


if __name__ == '__main__':
    main()

"""Read-only LeaseForms Standard v1 operations. One SQL snapshot per invocation."""
from difflib import unified_diff
import re
from urllib.parse import quote

from .assembly.library import fetch_snapshot


def words(text):
    return set(re.findall(r'\w+', text.casefold()))


def summary(group, version):
    slug = group['slug']
    return dict(slug=slug, title=group['title'], family=group['family'], version_id=version['id'],
                assembly_root=version['assemblyRoot'], status='approved',
                url=f"https://leaseforms.vercel.app/{quote(slug)}?v={quote(version['number'])}")


def fields(version):
    return version.get('hotdocs', {}).get('fields', {})


class Standard:
    def __init__(self, catalog):
        self.entries = {}
        self.groups = []
        for item in catalog:
            approved = [v for v in item['versions'] if v['status'] == 'approved']
            if not approved:
                continue
            group = {**item, 'versions': approved}
            self.groups.append(group)
            self.entries[group['slug']] = group, approved[0]
            for version in approved:
                self.entries[version['id']] = group, version

    @classmethod
    def load(cls):
        try:
            return cls(fetch_snapshot('/catalog'))
        except Exception:
            raise RuntimeError('Clause service unavailable. Check the connection and sign-in.') from None

    def resolve(self, ref):
        if ref not in self.entries:
            raise ValueError('No approved clause found for that slug or version ID.')
        return self.entries[ref]

    def search(self, query, limit=5, offset=0):
        terms = words(query)
        if not terms or len(query) > 200 or not 1 <= limit <= 10 or not 0 <= offset <= 10000:
            raise ValueError('Supply keywords, a limit of 1–10 and a nonnegative offset up to 10000.')
        results = []
        for g in self.groups:
            heading = words(g['title'])
            family = words(g['family'])
            def score(v):
                matches = terms & words(v['text']) | (terms & (heading | family))
                return (len(matches), len(terms & heading), len(terms & family))
            # Search the latest approved publication of each assembly alternative.
            alternatives = {}
            for v in g['versions']:
                alternatives.setdefault(v['assemblyRoot'], v)
            best = max(alternatives.values(), key=score)
            rank = score(best)
            if rank[0]:
                results.append((rank, summary(g, best)))
        results.sort(key=lambda pair: pair[0], reverse=True)
        return dict(total=len(results), results=[r for _, r in results[offset:offset+limit]])

    def get(self, ref):
        g, v = self.resolve(ref)
        return dict(**summary(g, v), text=v['text'], fields=fields(v),
                    merge_fields=sorted(set(re.findall(r'\{(\w+)\}', v['text']))))

    def variations(self, ref):
        g, v = self.resolve(ref)
        roots = {}
        for entry in g['versions']:
            root = entry['assemblyRoot']
            option = roots.setdefault(root, dict(latest=summary(g, entry), approved_ids=[]))
            option['approved_ids'].append(entry['id'])
        return dict(selected=summary(g, v), alternatives=list(roots.values()),
                    inputs=fields(v), merge_fields=self.get(ref)['merge_fields'],
                    conditions=list(dict.fromkeys(re.findall(r'«(?:ELSE )?IF ([^»]+)»', v['text']))),
                    example_labels=[a['label'] for a in v['alternatives']])

    def compare(self, left, right):
        a, b = self.get(left), self.get(right)
        return dict(left=summary(*self.resolve(left)), right=summary(*self.resolve(right)),
                    identical=a['text'] == b['text'],
                    diff='\n'.join(unified_diff(a['text'].split('\n'), b['text'].split('\n'),
                                                a['version_id'], b['version_id'], lineterm='')))

    def related(self, ref, limit=5):
        if not 1 <= limit <= 10:
            raise ValueError('Choose a limit of 1–10.')
        g, v = self.resolve(ref)
        results = []
        for other in self.groups:
            if g is other:
                continue
            candidate = other['versions'][0]
            shared = sorted(fields(v).keys() & fields(candidate).keys())
            family = g['familyId'] == other['familyId']
            if family or shared:
                rank = (len(shared), family, len(words(g['title']) & words(other['title'])))
                results.append((rank, dict(**summary(other, candidate), shared_fields=shared, same_family=family)))
        results.sort(key=lambda pair: pair[0], reverse=True)
        return dict(results=[r for _, r in results[:limit]])

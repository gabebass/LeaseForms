"""Read-only LeaseForms Standard v1 operations. One SQL snapshot per invocation."""
from difflib import unified_diff
import re
import json
from pathlib import Path
from urllib.parse import quote

from .assembly.library import fetch_snapshot
from .assembly.r107 import render


def words(text):
    return set(re.findall(r'\w+', text.casefold()))


def summary(group, version):
    slug = group['slug']
    return dict(slug=slug, title=group['title'], family=group['family'], version_id=version['id'],
                assembly_root=version['assemblyRoot'], status='approved', retired=version.get('retired', False),
                url=f"https://leaseforms.vercel.app/{quote(slug)}?v={quote(version['number'])}")


REPEAT_IDS = json.loads((Path(__file__).resolve().parents[1] / "standard/repeat-ids.json").read_text(encoding="utf8"))


def canonical_fields(mapping):
    return {REPEAT_IDS.get(key, key): value for key, value in mapping.items()}


def fields(version):
    return canonical_fields(version.get('hotdocs', {}).get('fields', {}))


def visibility(version):
    rules = version.get('hotdocs', {}).get('visibility')
    if fields(version) and (not rules or rules.get('version') != 1):
        raise ValueError('SQL question visibility migration required.')
    if not rules:
        return rules
    return {**rules, 'when': canonical_fields(rules['when']), 'prompts': canonical_fields(rules.get('prompts', {}))}


def choices(version):
    rules = visibility(version)
    return {key: [True, False] if fields(version)[key]['type'] == 'trueFalse' else fields(version)[key]['options']
            for key in rules['elections']} if rules else {}


def validate_selections(options, selections):
    if not isinstance(selections, dict) or any(
            key not in options or type(value) is not type(options[key][0]) or value not in options[key]
            for key, value in selections.items()):
        raise ValueError('Choose a listed option from list_variations.')


def clause_questions(version, answers):
    """Resolve the next questions using supplied answers only, without preview defaults."""
    if not fields(version):
        return []
    try:
        active, = render(answers, [dict(fields=fields(version), visibility=visibility(version), questionsOnly=True)])
    except Exception:
        raise ValueError('Could not evaluate SQL question visibility.') from None
    shared = canonical_fields(version['hotdocs'].get('shared', {}))
    prompts = {key: dict(label=item['label'], help=item['help'], question_revision=item['revision'])
               for key, item in shared.items()}
    prompts.update(visibility(version).get('prompts', {}))
    return [dict(id=name, type=field['type'], **prompts.get(name, {}),
                 options=[True, False] if field['type'] == 'trueFalse' else field['options'])
            for name, field in fields(version).items() if name in active]


def preview(version, selections):
    text = version['text']
    options = choices(version)
    validate_selections(options, selections)
    defaults = {name: next((opt for opt in values if f'{name} = "{opt}"' in text), values[0])
                for name, values in options.items() if name not in selections}
    issues = []
    missing = []
    if '\xab' in text:
        answers = {name: [{}] for name, field in fields(version).items() if field['type'] == 'dialog'}
        try:
            result, = render({**answers, **defaults, **selections}, [dict(text=text, fields=fields(version), visibility=visibility(version))])
        except Exception:
            raise ValueError('Could not prepare clean clause wording. Check the local rendering service.') from None
        if 'visible' in result:
            defaults = {k: v for k, v in defaults.items() if k in result['visible']}
            selections = {k: v for k, v in selections.items() if k in result['visible']}
        text = result['text']
        issues = [i for i in result['issues'] if not i.startswith('Check ')]
        missing = [i.removeprefix('Check ') for i in result['issues'] if i.startswith('Check ')]
        for key in missing:
            text = text.replace('[' + key + ']', '_____')

    def blank(match):
        key = match[1].replace('_', ' ')
        missing.append(re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', key).capitalize())
        return '_____'

    text = re.sub(r'\{(\w+)\}', blank, text)
    if re.search(r'[\xab\xbb{}]|hotdocs', text, re.I):
        raise ValueError('Clean wording is unavailable for this version.')
    return dict(text=text, included=bool(text.strip()), selections=selections, illustrative_defaults=defaults,
                missing_details=list(dict.fromkeys(missing)), review_notes=issues)


class Standard:
    def __init__(self, catalog):
        self.entries = {}
        self.groups = []
        for item in catalog:
            approved = [v for v in item['versions'] if v['status'] == 'approved']
            if not approved:
                continue
            group = {**item, 'versions': approved}
            active = [v for v in approved if not v.get('retired')]
            if active:
                self.groups.append(group)
                self.entries[group['slug']] = group, active[0]
            for version in approved:
                self.entries[version['id']] = group, version

    @classmethod
    def load(cls, *, meter=None):
        try:
            return cls(fetch_snapshot('/catalog', meter=meter) if meter else fetch_snapshot('/catalog'))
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
                matches = terms & words(re.sub(r'\xab[^\xbb]*\xbb|\{\w+\}', ' ', v['text'])) | (terms & (heading | family))
                return (len(matches), len(terms & heading), len(terms & family))
            # Search the latest approved publication of each assembly alternative.
            alternatives = {}
            for v in g['versions']:
                if not v.get('retired'):
                    alternatives.setdefault(v['assemblyRoot'], v)
            best = max(alternatives.values(), key=score)
            rank = score(best)
            if rank[0]:
                results.append((rank, summary(g, best)))
        results.sort(key=lambda pair: pair[0], reverse=True)
        return dict(total=len(results), results=[r for _, r in results[offset:offset+limit]])

    def get(self, ref, selections=None):
        g, v = self.resolve(ref)
        return dict(**summary(g, v), **preview(v, {} if selections is None else selections))

    def variations(self, ref, selections=None):
        g, v = self.resolve(ref)
        selections = {} if selections is None else selections
        options = choices(v)
        validate_selections(options, selections)
        questions = clause_questions(v, selections)
        visible = {q['id'] for q in questions}
        roots = {}
        for entry in g['versions']:
            if entry.get('retired'):
                continue
            root = entry['assemblyRoot']
            option = roots.setdefault(root, dict(latest=summary(g, entry), approved_ids=[]))
            option['approved_ids'].append(entry['id'])
        return dict(selected=summary(g, v), alternatives=list(roots.values()),
                    inputs={name: dict(options=values) for name, values in options.items() if name in visible},
                    questions=[q for q in questions if q["id"] not in selections],
                    example_labels=[a['label'] for a in v['alternatives']])

    def compare(self, left, right, left_selections=None, right_selections=None):
        a, b = self.get(left, left_selections), self.get(right, right_selections)
        def context(ref, result):
            return dict(**summary(*self.resolve(ref)), **{k: result[k] for k in
                        ('included', 'selections', 'illustrative_defaults', 'missing_details', 'review_notes')})
        return dict(left=context(left, a), right=context(right, b),
                    scope='Selected wording only',
                    same_source=self.resolve(left)[1]['text'] == self.resolve(right)[1]['text'],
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
            candidate = next(item for item in other['versions'] if not item.get('retired'))
            shared = sorted(fields(v).keys() & fields(candidate).keys())
            family = g['familyId'] == other['familyId']
            if family or shared:
                rank = (len(shared), family, len(words(g['title']) & words(other['title'])))
                results.append((rank, dict(**summary(other, candidate), shared_fields=shared, same_family=family)))
        results.sort(key=lambda pair: pair[0], reverse=True)
        return dict(results=[r for _, r in results[:limit]])

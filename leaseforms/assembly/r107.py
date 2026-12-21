"""Assemble an R107 review draft from approved SQL versions and HotDocs answers."""
import argparse
import json
from pathlib import Path
import subprocess

from .identifiers import canonical
from .library import fetch_libraries
from .versions import options, produce, read, select_version

ROOT = Path(__file__).resolve().parents[2]
PLAN = read(ROOT / 'leaseforms/r107-plan.json')


def render(answers, templates, expense=None):
    result = subprocess.run(['node', str(ROOT / 'scripts/render-r107.mjs')],
                            input=json.dumps(dict(answers=answers, templates=templates, expense=expense)),
                            encoding='utf8', capture_output=True, check=True)
    return json.loads(result.stdout)


def assemble(bundle):
    answers = bundle['answers']
    history = bundle.get('intake', {}).get('expenseHistory', [])
    last = history[-1] if history else {}
    expense = bundle.get('expensePlan') or last.get('plan')
    if expense and 'stop' not in [expense[k] for k in ('tax', 'insurance', 'cam')] and expense['cam'] != 'base':
        expense = None
    libraries = fetch_libraries()
    versions = []
    for library in libraries.values():
        versions.extend(library.get('versions') or [library['version'], *library.get('revisions', [])])
    index = {v['id']: v for v in versions}
    issues = set()
    parts = []
    conditions = []
    if last.get('manual') and not bundle.get('expensePlan'):
        issues.update('Drafting required: ' + term for term in last['manual'])
        expense = None
    # Resolve native conditional wrappers before pinning the applicable alternatives.
    for item in PLAN:
        if 'control' in item:
            if item['control'] == '«END IF»':
                conditions.pop()
            else:
                conditions.append(item['control'])
            continue
        roots = item['roots']
        root = roots[0]
        if len(roots) == 2:
            multi = answers.get('Is a Multi-Tenant Property')
            if multi is True:
                root = roots[1]
        parts.append((canonical(root), ''.join(conditions) + 'include' + '«END IF»' * len(conditions)))
    if expense:
        roots = []
        if any(expense[k] == 'stop' for k in ('tax', 'insurance', 'cam')):
            roots.append('fixed-stop')
        if expense['cam'] == 'base':
            roots.append('cam-base-year')
        roots.append('administration')
        pos = next(i for i, (key, _) in enumerate(parts) if key.startswith('leaseforms.rent.late-fee@'))
        parts[pos:pos] = [('leaseforms.expenses.' + key + '@1', 'include') for key in roots]
    flags = render(answers, [{'text': condition} for _, condition in parts])
    templates, selected = [], []
    for (root, _), flag in zip(parts, flags, strict=True):
        issues.update(flag['issues'])
        if not flag['text']:
            continue
        if '.systems-tenant-' in root and not isinstance(answers.get('Is a Multi-Tenant Property'), bool):
            issues.add('Check Is a Multi-Tenant Property')
        version = select_version(index[root], versions)
        selected.append(version)
        text = version['text']
        if root == 'leaseforms.security-deposit@1':
            text = text.replace('{amount}', '«Security Deposit Amount»')
        definition = version.get('hotdocs', {})
        template = dict(id=version["id"], text=text, fields=definition.get('fields', {}))
        if bundle.get('interview') and definition.get('visibility'):
            template['interviewRules'] = definition['visibility']
        templates.append(template)
    output, included = [], []
    for version, result in zip(selected, render(answers, templates, expense), strict=True):
        issues.update(result['issues'])
        text = result['text']
        if not text:
            continue
        if '.exhibit-' in version['id']:
            issues.add('Review and complete ' + version['title'])
        if 'Year\nPSF\nMonthly\nAnnually' in text:
            text = text.replace('Year\nPSF\nMonthly\nAnnually',
                                '| Year | PSF | Monthly | Annually |\n|---|---|---|---|\n| | | | |\n| | | | |')
        output.append(text)
        included.append(version['id'])
    return '\n\n'.join(output) + '\n', dict(mode='draft', included=included,
        transactionRevisionId=bundle['transaction']['revisionId'], releaseIssues=sorted(issues))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('input', 'document', 'manifest'):
        parser.add_argument(key, type=Path)
    options(parser)
    args = parser.parse_args()
    bundle = read(args.input)
    produce(args, bundle, args.document, args.manifest, lambda: assemble(bundle))
    print('Review draft only. See releaseIssues in the manifest.')


if __name__ == '__main__':
    main()

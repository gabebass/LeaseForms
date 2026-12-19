"""Preview and review the optional R107 security deposit section."""

import argparse
from pathlib import Path

from leaseforms.assembly.identifiers import canonical
from leaseforms.assembly.approval import approved_version
from leaseforms.assembly import versions as choices_api
from leaseforms.assembly.maintenance import (
    FORMAT, PROFILES, anchored_markdown, fingerprint, json_text,
    load_clause_records, read_json, review, write_text,
)


PROFILE = PROFILES / 'security-deposit/profile.json'


def resolve(terms):
    required = terms.get('required')
    evidence = terms.get('evidenceRef')
    amount = terms.get('amountText', '')
    if type(required) is not bool or not isinstance(evidence, str) or not evidence.strip():
        return 'unresolved', 'Confirm the deposit election and provide its source.'
    if not required:
        if amount != '':
            return 'unresolved', 'Resolve the amount recorded for a waived deposit.'
        return 'omitted', None
    if (not isinstance(amount, str) or not amount.strip() or not amount.isprintable()
            or any(char in amount for char in '<>{}\xab\xbb')):
        return 'unresolved', 'Provide the deposit amount as single-line plain text.'
    return 'selected', None


def assemble(bundle):
    transaction = bundle['transaction']
    terms = transaction.get('security', {}).get('deposit', {})
    profile = read_json(PROFILE)
    library = load_clause_records('security-deposit/library.json', profile)
    slot, = profile['slots']
    state, problem = resolve(terms)
    instances, issues = [], []
    outcome = {'slotId': slot['id'], 'state': state}
    if problem:
        issues.append({'code': 'deposit-unresolved', 'severity': 'block', 'message': problem})
    if state == 'selected':
        version, = [v for v in library['versions'] if v['id'] == canonical(slot['versionId'])]
        version = choices_api.select_version(version, library['versions'])
        approved = approved_version(version)
        text = version['text'].format(amount=terms['amountText'].strip())
        outcome['clauseVersionId'] = version['id']
        instances.append({
            'slotId': slot['id'], 'familyId': version['familyId'], 'clauseVersionId': version['id'],
            'renderedText': text, 'renderedSha256': fingerprint(text), 'status': version['status'],
            'decisionIds': [], 'classification': 'parameterized' if approved else 'unverified',
        })
        if not approved:
            issues.append({'code': 'deposit-approval-pending', 'severity': 'block',
                       'message': 'New or revised deposit wording requires owner approval.'})
    markdown = anchored_markdown(instances)
    return markdown, {
        'format': FORMAT, 'mode': 'preview', 'transactionId': transaction['id'],
        'transactionRevisionId': transaction['revisionId'], 'inputSha256': fingerprint(json_text(bundle)),
        'profileId': profile['id'], 'profileSha256': fingerprint(json_text(profile)),
        'libraryId': library['id'], 'documentSha256': fingerprint(markdown),
        'deposit': terms, 'decisions': [], 'instances': instances, 'outcomes': [outcome],
        'releaseIssues': issues,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['assemble', 'review'])
    parser.add_argument('input', type=Path)
    parser.add_argument('document', type=Path)
    parser.add_argument('output', type=Path)
    choices_api.options(parser)
    args = parser.parse_args()
    data = read_json(args.input)
    if args.command == 'assemble':
        try:
            choices_api.produce(args, data, args.document, args.output, lambda: assemble(data))
        except (ValueError, KeyError, OSError) as error:
            parser.exit(1, f'{error}\n')
        return
    else:
        result = review(data, args.document.read_text(encoding='utf-8'), read_json(PROFILE))
    write_text(args.output, json_text(result))


if __name__ == '__main__':
    main()

"""Generate two maintenance-only model bundles from the pinned R107 inventory."""

import hashlib
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent
INVENTORY = json.loads((ROOT / 'source-inventory.json').read_text(encoding='utf-8'))
BASELINE = json.loads((ROOT.parents[1] / 'leaseforms/r107-baseline.json').read_text(encoding='utf-8'))
DOC, COMPONENTS = INVENTORY['sources']
PREFIX = 'word/document.xml#'
FAMILY = 'r107.maintenance'
SITE = 'Is a Multi-Tenant Property'
SERVICE = 'Include Lessee HVAC Service Agreement'
CHOICES = {
    'interior': ('Party Responsible for Interior Repairs', 116, 139),
    'structure-roof-exterior': ('Party Responsible for Roof and Exterior Repairs', 120, 143),
    'building-systems': ('Party Responsible for Electric Plumbing and HVAC', 124, 147),
    'landscape': ('Party Responsible for Lawn Maintenance', 128, 151),
}
VARIANTS = {
    111: 'heading', 113: 'landlord-intro', 116: 'interior-landlord',
    120: 'structure-landlord', 124: 'systems-landlord', 128: 'landscape-landlord',
    133: 'all-tenant-no-landlord-items', 136: 'tenant-intro', 139: 'interior-tenant',
    143: 'structure-tenant', 147: 'systems-tenant', 151: 'landscape-tenant',
    154: 'tenant-residual', 156: 'smoke-detectors', 158: 'hvac-filters',
    160: 'bulbs', 163: 'hvac-service-agreement', 166: 'neglect-and-cost-recovery',
    168: 'work-notice-and-liability',
}
PARAGRAPHS = [p for p in INVENTORY['paragraphs'] if p['family'] == 'maintenance']
TOKENS = [t for t in INVENTORY['tokens'] if t['family'] == 'maintenance']
GROUPS = [g for g in INVENTORY['branches'] if g['family'] == 'maintenance']


def locator(n):
    return f'{PREFIX}P{n:04}'


def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def evaluate(expression, inputs):
    """Evaluate the simple predicate grammar found in this section."""
    for test in expression.split(' AND '):
        match = re.fullmatch(r'(.+?) = "(Landlord|Tenant)"', test)
        selected = inputs[match[1]] == match[2] if match else inputs[test] is True
        if match is None:
            assert type(inputs[test]) is bool
        if not selected:
            return False
    return True


def render(answers, decision_ids):
    by_paragraph = {}
    for token in TOKENS:
        by_paragraph.setdefault(token['at'].rsplit(':', 1)[0], []).append(token)
    visible = []
    open_conditions = []
    outcomes = []
    for p in PARAGRAPHS:
        text = p['text']
        cursor = 0
        slices = []
        selected_ids = set()
        for token in by_paragraph.get(p['locator'], []):
            start, stop = token['span']
            if all(active for _, active in open_conditions) and text[cursor:start].strip():
                slices.append(text[cursor:start])
                selected_ids.update(at for at, _ in open_conditions)
            if token['kind'] == 'IF':
                applies = all(active for _, active in open_conditions)
                active = applies and evaluate(token['operand'], answers)
                outcome = {'branchId': token['at'],
                           'state': 'selected' if active else 'omitted' if applies else 'inapplicable',
                           'decisionIds': [decision_ids[name] for name in token['componentRefs']]}
                if active:
                    outcome['selectedArmId'] = token['at']
                outcomes.append(outcome)
                open_conditions.append((token['at'], active))
            elif token['kind'] == 'END IF':
                open_conditions.pop()
            else:
                raise ValueError(f"Unexpected maintenance token {token['at']}")
            cursor = stop
        if all(active for _, active in open_conditions) and text[cursor:].strip():
            slices.append(text[cursor:])
            selected_ids.update(at for at, _ in open_conditions)
        if slices:
            visible.append((p, ''.join(slices), sorted(selected_ids)))
    assert not open_conditions and len(outcomes) == len(GROUPS)
    return visible, outcomes


def make_example(key, multi, allocation, service):
    scope = key + '-premises'
    transaction_id = key + '-lease'
    answers = {CHOICES[subject][0]: party for subject, party in allocation.items()}
    answers.update({SITE: multi, SERVICE: service})
    topics = {CHOICES[subject][0]: 'maintenance.' + subject for subject in CHOICES}
    topics.update({SITE: 'premises.multiTenant', SERVICE: 'maintenance.hvacServiceAgreement'})
    decision_ids = {name: f'{key}-d{i}' for i, name in enumerate(answers, 1)}
    sources = [
        {'id': 'r107-input', 'kind': 'template', 'version': 'uploaded-r107',
         'locator': f'{locator(111)}–P0168', 'artifactSha256': DOC['sha256']},
        {'id': 'worked-instructions', 'kind': 'instruction', 'version': 'fictional-1',
         'locator': f'worked examples/{key}/elections'},
    ]
    decisions, events, obligations = [], [], []
    for i, (name, answer) in enumerate(answers.items(), 1):
        source_id, event_id = f'{key}-component-{i}', f'{key}-accept-{i}'
        component = INVENTORY['components'][name]
        if isinstance(answer, str):
            assert answer in {o['name'] for o in component['options']}
        sources.append({'id': source_id, 'kind': 'component-export', 'version': 'uploaded-export',
                        'locator': f"line {component['line']} ({name})", 'artifactSha256': COMPONENTS['sha256']})
        value = answer.lower() if isinstance(answer, str) else answer
        decisions.append({'id': decision_ids[name], 'subjectPath': topics[name], 'scopeId': scope,
                          'status': 'confirmed', 'value': value, 'eventIds': [event_id],
                          **({'sourceOption': answer} if isinstance(answer, str) else {})})
        events.append({'id': event_id, 'kind': 'confirm', 'subjectId': decision_ids[name], 'actorId': 'fictional-reviewer',
                       'at': '2026-12-06T18:00:00Z', 'evidenceIds': ['worked-instructions', source_id], 'value': value})

    def obligation(subject, action, performer, payer, paragraphs, linked=(), **extra):
        obligations.append({'id': f'{key}-{subject}-{action}', 'subject': subject, 'action': action,
                            'performer': performer, 'costBearer': payer,
                            'sourceRefs': [locator(n) for n in paragraphs],
                            'decisionIds': [decision_ids[name] for name in linked], **extra})

    for subject, party in allocation.items():
        component, landlord_paragraph, tenant_paragraph = CHOICES[subject]
        paragraph = landlord_paragraph if party == 'Landlord' else tenant_paragraph
        linked = [component, SITE] if subject == 'building-systems' and party == 'Tenant' else [component]
        exclusions = (['shared-landlord-feeder-or-bus-pipes-and-lines']
                      if subject == 'building-systems' and (multi or party == 'Landlord') else [])
        for action in ('maintain',) if subject == 'landscape' else ('maintain', 'repair', 'replace'):
            obligation(subject, action, party.lower(), party.lower(),
                       [113 if party == 'Landlord' else 136, paragraph], linked, exceptions=exclusions)
    soil = allocation['landscape']
    obligation('landscape-watering', 'maintain', 'tenant', 'tenant' if soil == 'Tenant' else 'unresolved',
               [151 if soil == 'Tenant' else 128], [CHOICES['landscape'][0]])
    for action in ('maintain', 'repair', 'replace'):
        obligation('residual-items', action, 'tenant', 'tenant', [136, 154],
                   exceptions=['items-expressly-assigned-to-landlord'])
        obligation('tenant-neglect-or-omission', action, 'tenant', 'tenant', [166])
    obligation('smoke-detector-check', 'maintain', 'tenant', 'unresolved', [156],
               frequency={'quantity': 30, 'unit': 'calendar-day'})
    obligation('failed-smoke-detector', 'notify', 'tenant', 'unresolved', [156])
    obligation('smoke-detector-battery', 'replace', 'tenant', 'unresolved', [156])
    obligation('hvac-filter', 'replace', 'tenant', 'tenant', [136, 158],
               frequency={'quantity': 3, 'unit': 'month'})
    obligation('dirty-or-missing-hvac-filter-damage', 'pay', 'tenant', 'tenant', [158])
    obligation('light-bulbs', 'replace', 'tenant', 'tenant', [136, 160])
    obligation('landlord-assigned-work-notice', 'notify', 'tenant', 'unresolved', [168])
    obligation('landlord-repair-after-tenant-default', 'pay', 'tenant', 'tenant', [166])
    if service:
        obligation('hvac-preventive-contract', 'service', 'tenant', 'tenant', [163], [SERVICE],
                   frequency={'quantity': 6, 'unit': 'month'})
        obligation('hvac-preventive-contract-copy', 'provide', 'tenant', 'unresolved', [163], [SERVICE])
        obligation('landlord-procured-hvac-service', 'pay', 'tenant', 'tenant', [163], [SERVICE])

    visible, outcomes = render(answers, decision_ids)
    versions, instances = [], []
    manifest_decisions = {o['branchId']: o['decisionIds'] for o in outcomes}
    known_groups = {g['id']: g for g in GROUPS}
    for p, text, arm_ids in visible:
        number = int(p['locator'][-4:])
        variant = VARIANTS[number]
        if number == 147:
            variant += '-multi' if multi else '-single'
        version_id = f'{FAMILY}.{variant}@source-1'
        # Keep the negative inline election linked even when its parenthetical is absent.
        relevant = list(arm_ids)
        if number == 147:
            relevant.extend(g['id'] for g in GROUPS if g['id'].startswith(p['locator'] + ':'))
        refs = sorted({d for branch in relevant for d in manifest_decisions[branch]})
        if BASELINE['versions'][version_id]['sha256'] != digest(text):
            raise ValueError(f'R107 approval does not cover {version_id}')
        version = {'id': version_id, 'variantId': f'{FAMILY}.{variant}', 'status': 'approved',
                   'approvalEventIds': ['owner-r107-baseline'],
                   'sourceRefs': [p['locator']], 'branchIds': sorted(set(relevant) & known_groups.keys()),
                   'parameters': [], 'templateText': text, 'templateSha256': digest(text)}
        if number in (116, 120, 124, 128, 133):
            version['dependencyIds'] = [f'{FAMILY}.landlord-intro@source-1']
        elif number in (139, 143, 147, 151, 154):
            version['dependencyIds'] = [f'{FAMILY}.tenant-intro@source-1']
        elif number in (156, 158, 160):
            version['dependencyIds'] = [f'{FAMILY}.tenant-residual@source-1']
        versions.append(version)
        instances.append({'id': f'{key}-p{number:04}', 'anchor': {'part': 'word/document.xml', 'key': variant},
                          'familyId': FAMILY, 'clauseVersionId': version_id, 'classification': 'standard-election' if refs else 'standard',
                          'renderedText': text, 'renderedSha256': digest(text), 'expectedSha256': digest(text),
                          'selectedArmIds': arm_ids, 'decisionIds': refs, 'sourceIds': ['r107-input']})

    checks = [{'code': 'source-baseline-approved', 'status': 'pass', 'subjectId': FAMILY},
              {'code': 'selected-and-omitted-branches-accounted-for', 'status': 'pass', 'subjectId': FAMILY},
              {'code': 'residual-and-causation-overrides-review', 'status': 'warning', 'subjectId': f'{key}-p0154'}]
    if multi:
        checks.extend([
            {'code': 'shared-system-allocation-unresolved', 'status': 'warning', 'subjectId': f'{key}-p0147'},
            {'code': 'hvac-component-help-conflicts-with-clause-cadence', 'status': 'block', 'subjectId': f'{key}-p0163'},
            {'code': 'landscape-watering-cost-not-express', 'status': 'warning', 'subjectId': f'{key}-p0128'},
        ])
    else:
        checks.append({'code': 'all-tenant-allocation-confirmation', 'status': 'warning', 'subjectId': f'{key}-p0133'})
    return {
        'schemaVersion': '0.1.0',
        'transaction': {'id': transaction_id, 'revisionId': f'{transaction_id}@1', 'status': 'draft',
                        'parties': [{'id': f'{key}-landlord', 'role': 'landlord', 'kind': 'entity', 'name': 'Example Landlord LLC'},
                                    {'id': f'{key}-tenant', 'role': 'tenant', 'kind': 'entity', 'name': 'Example Tenant LLC'}],
                        'premises': {'id': scope, 'multiTenant': multi}, 'obligations': obligations,
                        'facts': [{'path': 'maintenance.hvacServiceAgreement', 'scopeId': scope, 'state': 'known',
                                   'value': service, 'decisionIds': [decision_ids[SERVICE]]}]},
        'clauseFamilies': [{'id': FAMILY, 'label': 'Maintenance and Repairs', 'versions': versions}],
        'provenance': {'sources': sources, 'decisions': decisions, 'events': events},
        'document': {'id': f'{key}-section', 'versionId': f'{key}-section@1',
                     'transactionRevisionId': f'{transaction_id}@1', 'mappingVersion': 'r107-import@0.1.0',
                     'templateRevisionSha256': DOC['sha256'], 'rendererVersion': 'maintenance-example@0.1.0',
                     'instances': instances, 'manifest': {
                         'profileId': 'exact-utf8-text@1', 'clauseVersionIds': [v['id'] for v in versions],
                         'decisionEventIds': [e['id'] for e in events], 'checks': checks, 'outcomes': outcomes,
                     }},
    }


def main():
    single = make_example('single', False, dict.fromkeys(CHOICES, 'Tenant'), False)
    multi = make_example('multi', True, {'interior': 'Tenant', 'structure-roof-exterior': 'Landlord',
                                        'building-systems': 'Tenant', 'landscape': 'Landlord'}, True)
    systems = next(i for i in multi['document']['instances'] if i['id'] == 'multi-p0147')
    original = systems['renderedText']
    removed = ', but does not include feeder or bus pipes or lines provided by Landlord to serve more than one tenant, whether along the periphery or contained within the Leased Premises'
    assert original.count(removed) == 1
    observed = original.replace(removed, '')
    example = {
        'description': 'Fictional maintenance section projections using R107 source text. No attached DOCX or approved clause baseline.',
        'singleTenant': single, 'multiTenant': multi,
        'comparisonProbe': {
            'documentVersionId': multi['document']['versionId'], 'instanceId': systems['id'],
            'expectedSha256': systems['expectedSha256'], 'observedSha256': digest(observed),
            'observedText': observed, 'removedText': removed,
            'check': {'code': 'shared-feed-exclusion-deleted', 'status': 'block', 'subjectId': systems['id']},
            'classification': 'modified-standard', 'departureFromSourceCandidate': True,
        },
    }
    (ROOT / 'maintenance-examples.json').write_text(json.dumps(example, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()

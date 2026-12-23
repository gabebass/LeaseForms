"""Link HVAC elections to rendered occurrences. Never infer real-world neglect."""
import json
from .library import rule_versions

from .maintenance_actions import action_paths
from .maintenance_features import draft_status
from .versions import digest, select_revision

PREFIX = 'leaseforms.maintenance.'


def released(row):
    if row['status'] != 'released':
        return False
    if digest(row['text']) != row['sha256']:
        raise ValueError('HVAC rule digest mismatch: ' + row['id'])
    return True


def selected_rules():
    # Keep cached SQL records immutable across assemblies.
    groups = {}
    for record in rule_versions():
        row = dict(record)
        family, revision = row['id'].rsplit('@', 1)
        root = row['assemblyRoot']
        if (not family.startswith('leaseforms.rule.hvac.') or root != family + '@1'
                or not revision.isdigit() or row['id'] in groups.setdefault(root, {})):
            raise ValueError('Invalid HVAC rule lineage: ' + row['id'])
        row['familyId'] = family
        row['text'] = json.dumps(row['definition'], sort_keys=True, separators=(',', ':'))
        groups[root][row['id']] = row
    if not groups:
        raise ValueError('Missing HVAC rule catalog')
    for root, records in groups.items():
        if root not in records or not released(records[root]):
            raise ValueError('Missing released HVAC rule root: ' + root)
        yield select_revision(records[root], list(records.values()), released)


def matches(conditions, inputs):
    for key, expected in conditions.items():
        values = expected if isinstance(expected, list) else [expected]
        if not any(type(inputs[key]) is type(v) and inputs[key] == v for v in values):
            return False
    return True


def link_hvac(fact, decisions, instances, pools, transaction, issues):
    paths = action_paths('hvac')
    paths['service'] = 'maintenance.hvacServiceAgreement'
    selected = {key: decisions[path] for key, path in paths.items() if path in decisions}
    values = {key: item['value'] for key, item in selected.items()}
    present = draft_status(fact) == 'present'
    replacement = values.get('replace')
    allocation = replacement if isinstance(replacement, dict) else {}
    recovery = allocation.get('recovery', {})
    custom = present and 'replace' not in values
    pool = pools.get(recovery.get('poolId'), {})
    slots = ('feature-hvac', 'feature-priority', 'hvac-filters', 'hvac-service-agreement',
             'capital-recovery-hvac', 'neglect-and-cost-recovery')
    relevant = [i for i in instances if i['slotId'] in slots or (
        'hvac' in i.get('featureIds', []) and ('actionAllocations' in i or 'recovery' in i))]
    occurrences = {i['slotId']: i for i in relevant}
    charge = occurrences.get('capital-recovery-hvac', {})
    version = charge.get('clauseVersionId', '').removeprefix(PREFIX)
    rendered = charge.get('renderedText', '')
    trigger = ('within thirty (30) days after receiving a copy of the replacement invoice, '
               'evidence of Landlord’s payment, and Landlord’s itemized statement')
    inputs = dict(
        present=present, maintain=values.get('maintain'), service=values['service'],
        allocationCount=sum(i['slotId'] == 'feature-hvac' or 'actionAllocations' in i for i in relevant),
        priority='feature-priority' in occurrences, filters='hvac-filters' in occurrences,
        serviceClause='hvac-service-agreement' in occurrences,
        neglect='neglect-and-cost-recovery' in occurrences,
        payer=allocation.get('invoicePayer'), method='bespoke' if custom else recovery.get('method', 'none'),
        recoveryCount=sum(i['slotId'] == 'capital-recovery-hvac' or 'recovery' in i for i in relevant),
        recoveryId=version, recoveryFamily=version.partition('@')[0],
        pool=charge.get('expensePool', {}).get('id'), poolKind=pool.get('kind'),
        poolMatches=bool(pool) and charge.get('expensePool') == pool,
        restricted=pool.get('capitalPolicy') in ('unconfirmed', 'excluded')
                   or pool.get('incorporatesCamCapitalExclusion', False),
        exception=any(e['featureId'] == 'hvac' for e in pool.get('capitalExceptions', [])),
        operatingTerms=bool(transaction.get('operatingExpenseRecovery')),
        receiptTrigger=trigger in rendered)
    results = []
    for row in selected_rules():
        rule = row['definition']
        if rule['severity'] not in ('block', 'review'):
            raise ValueError('Invalid HVAC rule severity')
        applicable = matches(rule['when'], inputs)
        outcome = 'skipped'
        if applicable:
            passed = rule['require'] is not None and matches(rule['require'], inputs)
            outcome = 'pass' if passed else rule['severity']
        result = dict(ruleVersionId=row['id'], sha256=row['sha256'], outcome=outcome,
                      inputKeys=sorted(rule['when'].keys() | (rule['require'] or {}).keys()))
        if outcome in ('block', 'review'):
            code = 'hvac-link-' + row['familyId'].split('.')[-1]
            result.update(code=code, message=rule['message'])
            issues.append(dict(code=code, message=rule['message'], severity=outcome,
                               ruleVersionId=row['id'], featureIds=['hvac'],
                               decisionIds=[d['id'] for d in selected.values()]))
        results.append(result)
    return dict(scopeId=transaction['premises']['id'], feature=fact, inputs=inputs,
                decisionIds={k: d['id'] for k, d in selected.items()},
                occurrences=[{k: i.get(k) for k in ('slotId', 'clauseVersionId', 'renderedSha256')}
                             for i in relevant], results=results)

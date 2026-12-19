"""Operating-expense elections that can coexist with separate CAM."""

from hashlib import sha256

from leaseforms.assembly.approval import approved_version
from leaseforms.assembly import versions as choices_api
from leaseforms.assembly.cam import confirmed_value, join_labels, render_cam


BUILDING_EXPENSES = {
    'utilities': 'utilities serving the building outside the common areas',
    'property-insurance': 'building property insurance',
    'real-estate-taxes': 'real estate taxes attributable to the building and its parcel',
}


def resolve_operating_expenses(transaction):
    terms = transaction.get('operatingExpenseRecovery') or {}
    billing = confirmed_value(terms.get('billing', {}), ('separate-recovery', 'no-separate-recovery'))
    if billing is None:
        return ('unresolved', 'operating-expense-billing-unconfirmed', 'Confirm whether the lease separately recovers operating expenses.')
    if billing == 'no-separate-recovery':
        if any(terms.get(key) for key in ('poolId', 'costItems', 'allocation')):
            return ('unresolved', 'operating-expense-inactive-terms', 'Resolve the separate recovery terms recorded for an inactive pool.')
        return ('no-separate-recovery', None, None)
    pool_id = terms.get('poolId')
    pools = [p for p in transaction.get('expensePools', []) if p['id'] == pool_id and p['kind'] == 'operating-expenses']
    if not pool_id or len(pools) != 1:
        return ('unresolved', 'operating-expense-pool-unconfirmed', 'Identify a distinct Operating Expenses pool for this recovery.')
    items = terms.get('costItems', [])
    if not items:
        return ('unresolved', 'operating-expense-cost-scope-unconfirmed', 'Identify the recoverable building cost categories.')
    categories = [item['category'] for item in items]
    if any(category not in BUILDING_EXPENSES for category in categories):
        raise ValueError('Unknown building operating-expense category')
    scopes = {item['scope'] for item in items}
    if 'common-area' in scopes:
        return ('unresolved', 'operating-expense-common-area-overlap',
                'Keep common-area costs in their CAM or Base Rent treatment before charging building Operating Expenses.')
    if scopes != {'building'} or len(set(categories)) != len(categories):
        raise ValueError('Operating-expense recovery requires unique building cost categories')
    allocation = terms.get('allocation') or {}
    evidence = allocation.get('evidenceRef')
    if not isinstance(evidence, str) or not evidence.strip():
        return ('unresolved', 'operating-expense-share-unconfirmed', 'Confirm the premises and building rentable areas used for the tenant share.')
    numerator, denominator = (allocation.get(key) for key in ('premisesRentableSquareFeet', 'buildingRentableSquareFeet'))
    if (allocation.get('method') != 'rentable-area-share' or type(numerator) is not int
            or type(denominator) is not int or not 0 < numerator <= denominator):
        raise ValueError('Operating-expense share requires positive rentable areas and a premises area no greater than building area')
    return ('separate-recovery', None, None)


def render_operating_expenses(transaction, library):
    terms = transaction.get('operatingExpenseRecovery', {})
    outcome, code, message = resolve_operating_expenses(transaction)
    issues = [{'code': code, 'severity': 'block', 'message': message}] if code else []
    instance = None
    if outcome == 'separate-recovery':
        version = choices_api.select_version(library['version'], library.get('revisions', []))
        allocation = terms['allocation']
        text = version['text'].format(
            items=join_labels([BUILDING_EXPENSES[item['category']] for item in terms['costItems']]),
            numerator=f"{allocation['premisesRentableSquareFeet']:,}",
            denominator=f"{allocation['buildingRentableSquareFeet']:,}",
        )
        instance = {'slotId': 'operating-expense-recovery', 'familyId': version['familyId'],
                    'clauseVersionId': version['id'], 'renderedText': text,
                    'renderedSha256': sha256(text.encode('utf-8')).hexdigest(), 'status': version['status']}
        if not approved_version(version):
            issues.append({'code': 'operating-expense-clause-approval-pending', 'severity': 'block',
                           'message': 'The selected Operating Expenses clause is a draft pending approval.'})
    return {'libraryId': library['id'], 'ruleVersion': library['ruleVersion'], 'outcome': outcome,
            'operatingExpenseRecovery': terms, 'instance': instance, 'releaseIssues': issues}


def render_expenses(transaction, cam_library, operating_library):
    cam = render_cam(transaction, cam_library)
    operating = render_operating_expenses(transaction, operating_library)
    result = {'transactionRevisionId': transaction['revisionId'], 'cam': cam, 'operatingExpenses': operating,
              'releaseIssues': cam['releaseIssues'] + operating['releaseIssues']}
    text = ''.join(part['instance']['renderedText'] + '\n\n' for part in (cam, operating) if part['instance'])
    return text, result

"""Determine whether common-area costs can be billed separately."""

from decimal import Decimal, InvalidOperation
from hashlib import sha256
import re

from leaseforms.assembly.approval import approved_version
from leaseforms.assembly import versions as choices_api


SHARED_COST_ITEMS = {
    'private-roads': 'private roads',
    'parking': 'shared parking areas',
    'stormwater-facilities': 'shared stormwater facilities',
    'common-hallways': 'common hallways',
    'common-restrooms': 'common restrooms',
    'common-area-utilities': 'common-area utility systems',
    'landscaping': 'shared landscaping',
    'security': 'shared security services',
}


def confirmed_value(record, options):
    value = record.get('value')
    evidence = record.get('evidenceRef')
    if value is not None and value not in options:
        raise ValueError(f'Invalid expense election: {value!r}')
    return value if isinstance(evidence, str) and evidence.strip() else None


def join_labels(labels):
    return ', '.join(labels[:-1]) + ', and ' + labels[-1] if len(labels) > 2 else ' and '.join(labels)


def resolve_cam(common_area_costs):
    terms = common_area_costs or {}
    participation = confirmed_value(terms.get('participation', {}), ('shared', 'none'))
    billing = confirmed_value(terms.get('billing', {}), ('separate-cam', 'base-rent'))
    items = terms.get('sharedCostItems', [])
    if len(set(items)) != len(items) or any(item not in SHARED_COST_ITEMS for item in items):
        raise ValueError('Shared CAM costs must use unique, defined item IDs')
    allocation = terms.get('allocation')
    if participation is None:
        return ('unresolved', 'cam-participation-unconfirmed', 'Confirm whether the premises participate in shared costs.')
    if participation == 'none':
        if terms.get('billing') or items or allocation:
            return ('unresolved', 'cam-no-shared-costs-conflict', 'Resolve CAM billing or shared items recorded for premises with no shared costs.')
        return ('not-applicable', None, None)
    if not items:
        return ('unresolved', 'cam-shared-cost-scope-unconfirmed', 'Identify the shared areas or services covered by the election.')
    if billing is None:
        return ('unresolved', 'cam-billing-unconfirmed', 'Confirm whether shared costs are billed separately or included in Base Rent.')
    if billing == 'base-rent':
        if allocation:
            return ('unresolved', 'cam-base-rent-allocation-conflict', 'Remove or resolve the separate CAM allocation for costs included in Base Rent.')
        return ('included-in-base-rent', None, None)
    if not allocation:
        return ('unresolved', 'cam-allocation-unconfirmed', 'Confirm the tenant share for separately billed CAM.')
    share = allocation.get('percentagePoints')
    evidence = allocation.get('evidenceRef')
    if allocation.get('method') != 'fixed-share' or not isinstance(share, str) or not re.fullmatch(r'\d+(\.\d+)?', share):
        raise ValueError('Separate CAM requires a fixed percentage expressed as a decimal string')
    try:
        percentage = Decimal(share)
    except InvalidOperation as error:
        raise ValueError('Invalid CAM percentage') from error
    if not 0 < percentage <= 100:
        raise ValueError('Separate CAM percentage must be greater than zero and at most 100')
    if not isinstance(evidence, str) or not evidence.strip():
        return ('unresolved', 'cam-allocation-unconfirmed', 'Confirm the tenant share for separately billed CAM.')
    return ('separate-cam', None, None)


def render_cam(transaction, library):
    terms = transaction.get('commonAreaCosts', {})
    outcome, code, message = resolve_cam(terms)
    issues = [{'code': code, 'severity': 'block', 'message': message}] if code else []
    instance = None
    if version_id := library['outcomes'].get(outcome):
        versions = {item['id']: item for item in library['versions']}
        version = choices_api.select_version(versions[version_id], library['versions'])
        version_id = version['id']
        labels = [SHARED_COST_ITEMS[item] for item in terms['sharedCostItems']]
        percentage = terms.get('allocation', {}).get('percentagePoints')
        text = version['text'].format(shared_items=join_labels(labels), share=percentage)
        instance = {'slotId': 'cam-charges' if outcome == 'separate-cam' else 'common-area-costs-in-base-rent',
                    'familyId': version['familyId'], 'clauseVersionId': version_id,
                    'renderedText': text, 'renderedSha256': sha256(text.encode('utf-8')).hexdigest(),
                    'status': version['status']}
        if not approved_version(version):
            issues.append({'code': 'cam-clause-approval-pending', 'severity': 'block',
                           'message': 'The selected CAM clause is a draft pending approval.'})
    return {'transactionRevisionId': transaction['revisionId'], 'libraryId': library['id'],
            'ruleVersion': library['ruleVersion'], 'buildingMultiTenant': transaction['premises'].get('multiTenant'),
            'commonAreaCosts': terms, 'outcome': outcome,
            'separateCamCharge': None if outcome == 'unresolved' else outcome == 'separate-cam',
            'instance': instance, 'releaseIssues': issues}

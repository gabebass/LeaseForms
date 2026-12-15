"""Replacement funding, recovery elections and expense pool checks."""

from copy import deepcopy

from leaseforms.assembly.cam import resolve_cam
from leaseforms.assembly.maintenance_actions import action_paths
from leaseforms.assembly.operating_expenses import resolve_operating_expenses


MODE = 'per-feature-with-recovery'
REPLACEMENT = 'replacement-allocation'
PARTIES = ('landlord', 'tenant')
POOL_NAMES = {'cam': 'Common Area Maintenance (CAM)', 'operating-expenses': 'Operating Expenses'}
METHODS = {
    'none': set(),
    'direct-amortized': {'amortizationBasis', 'interest'},
    'expense-pool': {'poolId', 'amortizationBasis', 'shareBasis', 'interest'},
}


def validate_replacement(value):
    if not isinstance(value, dict) or set(value) != {'performer', 'invoicePayer', 'recovery'}:
        raise ValueError('Replacement requires performer, invoice payer, and one recovery election')
    if any(value[key] not in PARTIES for key in ('performer', 'invoicePayer')):
        raise ValueError('Replacement performer and invoice payer must each be landlord or tenant')
    recovery = value['recovery']
    method = recovery.get('method') if isinstance(recovery, dict) else None
    if not isinstance(method, str) or method not in METHODS or set(recovery) != METHODS[method] | {'method'}:
        raise ValueError('Select exactly one replacement recovery method and its required terms')
    if method != 'none' and (value['invoicePayer'] != 'landlord' or recovery['interest'] != 'none'):
        raise ValueError('This recovery profile supports landlord-funded recovery without interest')
    if method != 'none' and recovery['amortizationBasis'] != 'gaap-useful-life':
        raise ValueError('Capital replacement recovery requires the item’s GAAP useful life')
    if method == 'expense-pool':
        if recovery['shareBasis'] != 'lease-pool-share':
            raise ValueError('Pool recovery requires the lease pool share')
        if not isinstance(recovery['poolId'], str) or not recovery['poolId'].strip():
            raise ValueError('A recovery pool ID is required')


def pool_values(transaction, catalog):
    pools = {}
    for pool in transaction.get('expensePools', []):
        pool_id = pool['id']
        if pool_id in pools or pool['kind'] not in POOL_NAMES:
            raise ValueError(f'Unknown kind or duplicate expense pool: {pool_id}')
        if pool['capitalPolicy'] not in ('excluded', 'eligible', 'unconfirmed'):
            raise ValueError(f'Invalid capital-cost policy for {pool_id}')
        if type(pool.get('incorporatesCamCapitalExclusion', False)) is not bool:
            raise ValueError(f'Invalid CAM exclusion relationship for {pool_id}')
        seen = set()
        for exception in pool.get('capitalExceptions', []):
            feature = exception['featureId']
            evidence = exception.get('evidenceRef')
            if feature not in catalog or feature in seen or not isinstance(evidence, str) or not evidence.strip():
                raise ValueError(f'Capital-cost exceptions for {pool_id} need unique features and evidence')
            seen.add(feature)
        pools[pool_id] = pool
    return pools


def recovery_selection(option, slot, decisions):
    method = option.get('recoveryMethod')
    if method is None:
        return True
    decision = decisions.get(slot['recoveryDecision'])
    return decision is not None and decision['value']['recovery']['method'] == method


def capital_recovery_issues(catalog, decisions, pools, transaction):
    for feature in catalog:
        election = decisions.get(action_paths(feature)['replace'])
        if election is None or election['value']['recovery']['method'] != 'expense-pool':
            continue
        pool_id = election['value']['recovery']['poolId']
        if pool_id not in pools:
            raise ValueError(f'Replacement recovery references an undeclared expense pool: {pool_id}')
        pool = pools[pool_id]
        if pool['kind'] == 'cam' and resolve_cam(transaction.get('commonAreaCosts'))[0] != 'separate-cam':
            yield {'code': 'cam-separate-charge-inactive', 'severity': 'block',
                   'message': 'CAM recovery requires shared costs and a confirmed separate CAM charge.',
                   'featureIds': [feature], 'poolId': pool_id, 'decisionIds': [election['id']]}
        terms = transaction.get('operatingExpenseRecovery')
        if (pool['kind'] == 'operating-expenses' and terms is not None
                and (resolve_operating_expenses(transaction)[0] != 'separate-recovery' or terms.get('poolId') != pool_id)):
            yield {'code': 'operating-expense-recovery-inactive', 'severity': 'block',
                   'message': 'Capital recovery requires the selected Operating Expenses pool to be active for this lease.',
                   'featureIds': [feature], 'poolId': pool_id, 'decisionIds': [election['id']]}
        policy = pool['capitalPolicy']
        cam_applies = (pool['kind'] == 'cam' and policy == 'excluded') or pool.get('incorporatesCamCapitalExclusion', False)
        exception = any(row['featureId'] == feature for row in pool.get('capitalExceptions', []))
        if cam_applies and not exception:
            code = 'cam-capital-exclusion-conflict'
            message = 'The selected recovery route is subject to a CAM capital-cost exclusion. An express exception for this feature is required.'
        elif policy == 'excluded' and not exception:
            code = 'expense-pool-capital-exclusion-conflict'
            message = 'The selected operating expense pool excludes capital costs. An express exception for this feature is required.'
        elif policy == 'unconfirmed' and not exception:
            code = 'expense-pool-capital-eligibility-unconfirmed'
            message = 'Confirm whether capital replacement can enter the selected expense pool.'
        else:
            continue
        yield {'code': code, 'severity': 'block', 'message': message, 'featureIds': [feature],
               'poolId': pool_id, 'decisionIds': [election['id']]}


def capital_profile(base, config, *, profile_id=None):
    if base['id'] != config['baseProfileId']:
        raise ValueError('Capital recovery requires its pinned maintenance profile')
    profile = deepcopy(base)
    profile_id = profile_id or config['id']
    profile.update(id=profile_id, capitalRecovery=True)
    versions = config['clauseVersions'][profile_id]
    slots = []
    for slot in profile['slots']:
        slots.append(slot)
        if not slot.get('actionParameters'):
            continue
        slot['select'][0]['versionId'] = versions['feature-allocation']
        feature = slot['requiresFeature']
        slots.append({
            'id': f'capital-recovery-{feature}',
            'requiresFeature': feature,
            'recoveryDecision': slot['actionParameters']['replace'],
            'select': [
                {'versionId': versions[method], 'when': {}, 'recoveryMethod': method}
                for method in ('direct-amortized', 'expense-pool')
            ],
        })
    profile['slots'] = slots
    return profile


def replacement_sentence(allocation, *, tenant_pays_contractor_neglect_qualifier=True):
    performer, payer = (allocation[key].title() for key in ('performer', 'invoicePayer'))
    if performer == payer:
        sentence = f'{performer} shall perform and pay for replacement when necessary.'
    else:
        sentence = f'{performer} shall perform replacement when necessary. {payer} shall pay the contractor directly.'
    if allocation['recovery']['method'] == 'none':
        sentence += ' The invoice payer bears that cost without reimbursement or pass-through under this Lease'
        tenant_pays_contractor = payer == 'Tenant' and performer != payer
        if not tenant_pays_contractor or tenant_pays_contractor_neglect_qualifier:
            sentence += ', subject to the express Tenant neglect provisions of this section'
        sentence += '.'
    return sentence


def recovery_clause(template, feature, label, recovery, pools):
    if recovery['method'] == 'direct-amortized':
        return template.format(feature=label)
    pool = pools[recovery['poolId']]
    pool_name = POOL_NAMES[pool['kind']]
    exception = ''
    if any(row['featureId'] == feature for row in pool.get('capitalExceptions', [])):
        description = ('the CAM capital-cost exclusion applicable to that pool'
                       if pool.get('incorporatesCamCapitalExclusion') else f'any capital-cost exclusion in {pool_name}')
        exception = f' For this replacement only, the eligible installment may be included despite {description}.'
    return template.format(feature=label, pool=pool_name, exception=exception)

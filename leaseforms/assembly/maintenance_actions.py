"""Separate maintenance, repair, and replacement elections for premises features."""

from copy import deepcopy

from leaseforms.assembly.maintenance_features import draft_status


ACTIONS = ('maintain', 'repair', 'replace')


def action_paths(feature_id):
    return {action: f'maintenance.features.{feature_id}.{action}' for action in ACTIONS}


def action_requirements(facts):
    return {
        path: ['landlord', 'tenant']
        for feature_id, fact in facts.items() if draft_status(fact) == 'present'
        for path in action_paths(feature_id).values()
    }


def action_profile(base, config):
    if base['id'] != config['baseProfileId']:
        raise ValueError('Per-feature elections require their pinned feature profile')
    profile = deepcopy(base)
    profile.update(id=config['id'], perFeatureActions=True)
    for key, label in config['actionLabels'].items():
        profile['featureCatalog'][key]['actionLabel'] = label
    for path in config['requiredDecisionsToRemove']:
        del profile['requiredDecisions'][path]
    profile['slots'] = [slot for slot in profile['slots'] if slot['id'] not in config['slotsToRemove']]
    profile['checks'] = [check for check in profile['checks'] if check['code'] not in config['checksToRemove']]
    slots = {slot['id']: slot for slot in profile['slots']}
    slots['landlord-intro']['onlyIfSlotsEligible'] = ['landlord-interior', 'landlord-structure', 'landlord-landscape']
    for party in ('landlord', 'tenant'):
        slot = slots[f'{party}-interior']
        del slot['featureList']
        slot['select'][0]['versionId'] = f'leaseforms.maintenance.interior-{party}@action-1'
    for key, feature in [('smoke-detectors', 'smoke-detectors'), ('hvac-filters', 'hvac'), ('hvac-service-agreement', 'hvac')]:
        slots[key]['select'][0]['when'][action_paths(feature)['maintain']] = 'tenant'
        slots[key]['required'] = False
    feature_items = [{
        'id': f'feature-{feature}', 'requiresFeature': feature, 'actionParameters': action_paths(feature),
        'select': [{'versionId': 'leaseforms.maintenance.feature-allocation@1', 'when': {}}],
    } for feature in profile['featureCatalog']]
    intro = {'id': 'feature-priority', 'onlyIfSlotsEligible': [slot['id'] for slot in feature_items],
             'select': [{'versionId': 'leaseforms.maintenance.feature-priority@1', 'when': {}}]}
    boundary = {'id': 'shared-feed-boundary', 'featureList': 'systems', 'omitEmptyFeatureList': True,
                'select': [{'versionId': 'leaseforms.maintenance.shared-feed-boundary@1',
                            'when': {'premises.multiTenant': True}}]}
    position = profile['slots'].index(slots['tenant-residual']) + 1
    profile['slots'][position:position] = [intro, *feature_items, boundary]
    profile['materialTextChecks'] = [{
        'slotId': boundary['id'], 'versionId': boundary['select'][0]['versionId'],
        'code': 'shared-feed-exclusion-deleted',
        'text': ', but do not include feeder or bus pipes or lines provided by Landlord to serve more than one tenant, whether along the periphery or contained within the Leased Premises',
        'message': 'The returned clause deletes the exclusion for shared feeder or bus pipes or lines.',
    }]
    profile['checks'].extend([
        {'when': {'maintenance.hvacServiceAgreement': True, action_paths('hvac')['maintain']: 'landlord'},
         'code': 'hvac-service-election-conflicts-with-maintenance', 'severity': 'block',
         'message': 'The tenant HVAC service contract conflicts with the landlord routine maintenance election.'},
        {'when': {'premises.multiTenant': True}, 'code': 'shared-feed-allocation-review', 'severity': 'review',
         'message': 'Confirm responsibility and payment for excluded shared feeds elsewhere in the lease.'},
    ])
    return profile


def feature_label(feature, catalog):
    label = catalog[feature].get('actionLabel', catalog[feature]['label'])
    return label[0].upper() + label[1:]


def action_clause(template, feature, catalog, choices, replacement=None):
    return template.format(feature=feature_label(feature, catalog), replacement=replacement,
                           **{action: party.title() for action, party in choices.items() if isinstance(party, str)})

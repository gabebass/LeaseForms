"""Premises facts and the maintenance clauses that consume them."""


def feature_facts(catalog, reported):
    if not isinstance(reported, list):
        raise ValueError('maintenanceFeatures must be a list')
    known = {}
    for fact in reported:
        feature_id = fact['featureId']
        status = fact['status']
        if feature_id not in catalog or feature_id in known:
            raise ValueError(f'Unknown or duplicate premises feature: {feature_id}')
        if status not in ('present', 'absent', 'unknown'):
            raise ValueError(f'Invalid feature status: {status}')
        evidence = fact.get('evidenceRef')
        if status != 'unknown' and (not isinstance(evidence, str) or not evidence.strip()):
            raise ValueError(f'Presence or absence requires a source for {feature_id}')
        scope = fact.get('scope')
        if scope is not None and (status != 'present' or scope not in ('premises-only', 'shared-serving-premises')):
            raise ValueError(f'Invalid service scope for {feature_id}')
        known[feature_id] = dict(fact)
    return {k: known.get(k, {'featureId': k, 'status': 'unknown'}) for k in catalog}


def feature_issues(facts, decisions):
    unknown = [k for k, f in facts.items() if f['status'] == 'unknown']
    shared = [k for k, f in facts.items() if f.get('scope') == 'shared-serving-premises']
    if unknown:
        yield {'code': 'maintenance-feature-presence-unresolved', 'severity': 'block',
               'message': 'Confirm whether these features are present before final assembly.', 'featureIds': unknown}
    if shared:
        yield {'code': 'maintenance-shared-feature-allocation-review', 'severity': 'block',
               'message': 'Confirm the boundary, performer and payer for equipment shared with other premises.',
               'featureIds': shared}
    if decisions['maintenance.hvacServiceAgreement']['value'] and draft_status(facts['hvac']) != 'present':
        yield {'code': 'maintenance-hvac-election-feature-conflict', 'severity': 'block',
               'message': 'Confirm the equipment and its service scope before including the elected HVAC contract.',
               'featureIds': ['hvac'], 'decisionIds': [decisions['maintenance.hvacServiceAgreement']['id']]}


def draft_status(fact):
    if fact.get('scope') == 'shared-serving-premises':
        return 'unknown'
    return fact['status']


def feature_slots(slot, catalog):
    if feature_id := slot.get('requiresFeature'):
        return [feature_id]
    if group := slot.get('featureList'):
        return [k for k, v in catalog.items() if v.get('group') == group]
    return []


def feature_text(template, slot, catalog, facts):
    if not slot.get('featureList'):
        return template
    labels = [catalog[k]['label'] for k in feature_slots(slot, catalog) if draft_status(facts[k]) == 'present']
    if len(labels) > 2:
        listed = ', '.join(labels[:-1]) + ', and ' + labels[-1]
    else:
        listed = ' and '.join(labels)
    # These are controlled catalog labels. User evidence never enters contract text.
    addition = f' The interior allocation also includes {listed}.' if listed else ''
    return template.replace('{features}', listed).replace('{includedFeatures}', addition)

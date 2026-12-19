"""Deal-specific wording, clause placement, and reviewer sign-off."""

from copy import deepcopy
from .identifiers import canonical
from hashlib import sha256
import json
import re

from leaseforms.assembly.approval import OWNER_BATCH


SECTIONS = {'additional-provisions': 'Additional Provisions'}
SECTION_POSITIONS = ('section', 'undecided')


def required_text(record, key):
    value = record.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f'Bespoke drafting requires {key}')
    return value


def review_digest(bundle):
    draft = deepcopy(bundle)
    for clause in draft['bespokeClauses']:
        clause.pop('approval', None)
    serialized = json.dumps(draft, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
    return sha256(serialized.encode('utf-8')).hexdigest()


def drafting_clauses(bundle, requirements, capital):
    records = bundle.get('bespokeClauses', [])
    if not isinstance(records, list):
        raise ValueError('bespokeClauses must be a list')
    if not records:
        return {}, []
    ordinary_paths = {decision['path'] for decision in bundle.get('decisions', [])}
    transaction = bundle['transaction']
    premises_id = transaction['premises']['id']
    replacements, placements, ids = {}, [], set()
    for record in records:
        if not isinstance(record, dict):
            raise ValueError('Each bespoke clause must be a record')
        clause_id = required_text(record, 'id')
        text = required_text(record, 'text')
        required_text(record, 'evidenceRef')
        required_text(record, 'draftedBy')
        if not re.fullmatch(r'[a-z0-9-]+', clause_id) or clause_id in ids:
            raise ValueError(f'Invalid or duplicate bespoke clause ID: {clause_id}')
        ids.add(clause_id)
        if text != text.strip() or '<!-- leaseforms:' in text:
            raise ValueError('Bespoke text must have clean boundaries and no assembly markers')
        if 'placement' in record or 'targetPath' not in record:
            if 'targetPath' in record:
                raise ValueError('Use either a placement or an equipment replacement target')
            if record.get('scopeId') not in (premises_id, transaction['id']):
                raise ValueError('Bespoke placement scope must identify this lease or premises')
            placement = record.get('placement', {'position': 'undecided'})
            if not isinstance(placement, dict):
                raise ValueError('Bespoke placement must be a record')
            position = placement.get('position')
            if position in SECTION_POSITIONS:
                keys = {'position', 'sectionId'} if position == 'section' else {'position'}
                if placement.keys() != keys or (position == 'section' and placement['sectionId'] not in SECTIONS):
                    raise ValueError('Choose a defined bespoke section or leave placement undecided')
                placements.append({**record, 'placement': placement})
                continue
            if position not in ('before', 'after', 'replace'):
                raise ValueError('Invalid bespoke placement position')
            required_text(placement, 'slotId')
            if position == 'replace':
                required_text(placement, 'replacesClauseVersionId')
            elif 'replacesClauseVersionId' in placement:
                raise ValueError('A clause version can be replaced only with replace placement')
            placements.append(record)
            continue
        if not capital:
            raise ValueError('Bespoke equipment replacement targets require the per-feature capital recovery profile')
        path = required_text(record, 'targetPath')
        if path not in requirements or not path.startswith('maintenance.features.') or not path.endswith('.replace'):
            raise ValueError(f'Bespoke target must be a confirmed, applicable equipment replacement: {path}')
        if record.get('scopeId') != premises_id or path in replacements:
            raise ValueError(f'Incorrect scope or duplicate bespoke clause for {path}')
        if path in ordinary_paths:
            raise ValueError(f'Choose either bespoke text or a standard replacement election for {path}')
        replacements[path] = record
    return replacements, placements


def approve_clause(bundle, clause_id, reviewer, evidence):
    for key, value in [('reviewerId', reviewer), ('evidenceRef', evidence)]:
        required_text({key: value}, key)
    if reviewer != 'owner':
        raise ValueError('Owner approval is required for bespoke wording')
    approved = deepcopy(bundle)
    matches = [clause for clause in approved.get('bespokeClauses', []) if clause['id'] == clause_id]
    if len(matches) != 1:
        raise ValueError(f'Expected one bespoke clause with ID {clause_id}')
    clause = matches[0]
    position = clause.get('placement', {}).get('position')
    if position == 'undecided' or (position is None and 'targetPath' not in clause):
        raise ValueError('Choose a location before approving this bespoke clause')
    if position == 'section' and 'effects' not in clause:
        raise ValueError('Record the effects on other clauses before approving this bespoke clause')
    clause['approval'] = {'reviewerId': reviewer, 'evidenceRef': evidence,
                          'reviewedDraftSha256': review_digest(approved)}
    return approved


def approval_status(clause, draft_digest):
    approval = clause.get('approval')
    if approval is None:
        return 'pending'
    if not isinstance(approval, dict):
        raise ValueError('Bespoke approval must be a record')
    required_text(approval, 'reviewerId')
    required_text(approval, 'evidenceRef')
    if approval['reviewerId'] != 'owner':
        return 'pending'
    if approval['evidenceRef'] == OWNER_BATCH['id']:
        entry = OWNER_BATCH['entries'].get(clause.get('id'), {})
        if entry.get('draftSha256') != draft_digest:
            return 'stale'
    return 'approved' if approval.get('reviewedDraftSha256') == draft_digest else 'stale'


def render_bespoke(record, draft_digest, anchor, issues, replaced=None, effects=None):
    slot = 'bespoke-' + record['id']
    status = approval_status(record, draft_digest)
    keys = ('id', 'targetPath', 'scopeId', 'evidenceRef', 'draftedBy', 'placement')
    details = {key: record[key] for key in keys if key in record}
    details['approvalStatus'] = status
    position = record.get('placement', {}).get('position')
    if effects is not None:
        details['effects'] = effects
    if position == 'section':
        details['sectionTitle'] = SECTIONS[record['placement']['sectionId']]
        if effects is None:
            details['effectStatus'] = 'undecided'
    if 'approval' in record:
        details['approval'] = record['approval']
    if replaced:
        details['replaces'] = {key: replaced[key] for key in
                               ('slotId', 'clauseVersionId', 'renderedText', 'renderedSha256')}
    if status != 'approved':
        issue = {'code': f'bespoke-approval-{"pending" if status == "pending" else "stale"}',
                 'severity': 'block', 'slotId': slot, 'bespokeClauseId': record['id']}
        if 'targetPath' in record:
            issue.update(targetPath=record['targetPath'],
                         message='Owner approval is required for this bespoke replacement clause.')
        else:
            issue.update(placement=record['placement'],
                         message=('Owner approval is required for the bespoke wording, placement, and recorded effects.'
                                  if position in SECTION_POSITIONS else
                                  'Owner approval is required for this bespoke clause and its placement.'))
        issues.append(issue)
    return {'slotId': slot, 'familyId': anchor['familyId'] if anchor else None, 'clauseVersionId': None,
            'classification': 'bespoke', 'renderedText': record['text'],
            'renderedSha256': sha256(record['text'].encode('utf-8')).hexdigest(), 'decisionIds': [],
            **({'featureIds': anchor['featureIds']} if anchor and 'featureIds' in anchor else {}), 'bespoke': details}


def effect_details(record, by_slot, displaced):
    effects = record.get('effects')
    if effects is None and 'effects' not in record:
        return None
    if not isinstance(effects, list):
        raise ValueError('Bespoke effects must be a list')
    result = []
    seen = set()
    for effect in effects:
        if not isinstance(effect, dict):
            raise ValueError('Each bespoke effect must be a record')
        slot = required_text(effect, 'slotId')
        version = canonical(required_text(effect, 'clauseVersionId'))
        relationship = required_text(effect, 'relationship')
        description = required_text(effect, 'description')
        if relationship not in ('supplements', 'limits', 'overrides') or slot in seen:
            raise ValueError(f'Invalid or duplicate bespoke effect for {slot}')
        affected = by_slot.get(slot)
        if affected is None or slot in displaced or affected['clauseVersionId'] != version:
            raise ValueError(f'Bespoke effect must identify the selected clause version still in use at {slot}')
        result.append({'slotId': slot, 'clauseVersionId': version, 'relationship': relationship,
                       'description': description, 'renderedText': affected['renderedText'],
                       'renderedSha256': affected['renderedSha256']})
        seen.add(slot)
    return result


def apply_placements(records, instances, outcomes, issues, draft_digest):
    if not records:
        return instances, outcomes, []
    by_slot = {item['slotId']: item for item in instances}
    outcome_by_slot = {item['slotId']: item for item in outcomes}
    displaced = {record['placement']['slotId'] for record in records if record['placement']['position'] == 'replace'}
    placed, section_items, unplaced = {}, {}, []
    for record in records:
        placement = record['placement']
        if 'bespoke-' + record['id'] in outcome_by_slot:
            raise ValueError(f"Bespoke clause anchor conflicts with a profile slot: {record['id']}")
        position = placement['position']
        effects = effect_details(record, by_slot, displaced)
        if position in SECTION_POSITIONS:
            issue = {'severity': 'block', 'slotId': 'bespoke-' + record['id'], 'bespokeClauseId': record['id']}
            if position == 'undecided':
                issues.append({**issue, 'code': 'bespoke-placement-needed',
                               'message': 'Choose where this bespoke provision belongs in the lease.'})
                item = render_bespoke(record, draft_digest, None, [], effects=effects)
                item['bespoke']['approvalStatus'] = 'placement-needed'
                unplaced.append({'slotId': item['slotId'], 'classification': 'bespoke',
                                 'proposedText': item['renderedText'], 'bespoke': item['bespoke']})
                continue
            if effects is None:
                issues.append({**issue, 'code': 'bespoke-effects-needed',
                               'message': 'Record which clauses this provision affects or confirm it stands on its own.'})
            section_items.setdefault(placement['sectionId'], []).append(
                render_bespoke(record, draft_digest, None, issues, effects=effects))
            continue
        slot = placement['slotId']
        anchor = by_slot.get(slot)
        if anchor is None or anchor['classification'] == 'bespoke':
            raise ValueError(f'Bespoke placement requires a selected standard clause at {slot}')
        positions = placed.setdefault(slot, {'before': [], 'after': [], 'replace': []})
        if position == 'replace':
            if positions['replace']:
                raise ValueError(f'Multiple bespoke clauses replace {slot}')
            if canonical(placement['replacesClauseVersionId']) != canonical(anchor['clauseVersionId']):
                raise ValueError(f'Bespoke replacement version does not match the selected clause at {slot}')
        positions[position].append(render_bespoke(record, draft_digest, anchor, issues,
                                                  replaced=anchor if position == 'replace' else None, effects=effects))

    result, result_outcomes = [], []
    for outcome in outcomes:
        slot = outcome['slotId']
        if slot not in placed:
            if slot in by_slot:
                result.append(by_slot[slot])
            result_outcomes.append(outcome)
            continue
        positions = placed[slot]
        for position in ('before', 'replace', 'after'):
            if position == 'replace':
                if positions[position]:
                    result_outcomes.append({**outcome, 'state': 'omitted',
                                            'supersededByBespokeClauseId': positions[position][0]['bespoke']['id']})
                else:
                    result.append(by_slot[slot])
                    result_outcomes.append(outcome)
            for item in positions[position]:
                result.append(item)
                result_outcomes.append({'slotId': item['slotId'], 'state': 'selected',
                                        'bespokeClauseId': item['bespoke']['id']})
    for section_id, items in section_items.items():
        slot = 'section-' + section_id
        if slot in outcome_by_slot:
            raise ValueError(f'Bespoke section anchor conflicts with a profile slot: {slot}')
        text = '## ' + SECTIONS[section_id]
        result.append({'slotId': slot, 'kind': 'section-heading', 'clauseVersionId': None,
                       'classification': 'unverified', 'renderedText': text,
                       'renderedSha256': sha256(text.encode('utf-8')).hexdigest(), 'decisionIds': []})
        result_outcomes.append({'slotId': slot, 'state': 'selected', 'sectionId': section_id})
        for item in items:
            result.append(item)
            result_outcomes.append({'slotId': item['slotId'], 'state': 'selected',
                                    'bespokeClauseId': item['bespoke']['id']})
    result_outcomes.extend({'slotId': item['slotId'], 'state': 'unresolved',
                            'bespokeClauseId': item['bespoke']['id']} for item in unplaced)
    return result, result_outcomes, unplaced

"""Native LeaseForms assembly and review for the maintenance section."""

import argparse
from difflib import unified_diff
from hashlib import sha256
import json
from pathlib import Path
import re

from leaseforms.assembly.identifiers import canonical
from leaseforms.assembly.hvac_linker import link_hvac
from leaseforms.assembly.library import library as sql_library, snapshot
from leaseforms.assembly.approval import approved_version
from leaseforms.assembly import versions as choices_api
from leaseforms.assembly.bespoke import apply_placements, approve_clause, drafting_clauses, render_bespoke, review_digest
from leaseforms.assembly.cam import render_cam
from leaseforms.assembly.maintenance_actions import action_clause, action_profile, action_requirements, feature_label
from leaseforms.assembly.maintenance_features import draft_status, feature_facts, feature_issues, feature_slots, feature_text
from leaseforms.assembly.maintenance_recovery import (MODE, REPLACEMENT, capital_profile, capital_recovery_issues,
                                             pool_values, recovery_clause, recovery_selection,
                                             replacement_sentence, validate_replacement)
from leaseforms.assembly.operating_expenses import render_expenses


ROOT = Path(__file__).resolve().parent.parent
CLAUSES = ROOT / 'clauses'
PROFILES = ROOT / 'profiles'
FORMAT = 'leaseforms-anchored-markdown@1'
ANCHOR = re.compile(r'^<!-- leaseforms:([a-z0-9-]+) -->$', re.MULTILINE)
MARKER = '<!-- leaseforms:'
EXPENSE_PREVIEWS = ('assemble-cam', 'assemble-expenses')


def fingerprint(text):
    return sha256(text.encode('utf-8')).hexdigest()


def json_text(data):
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'


def read_json(path):
    if path.is_relative_to(CLAUSES):
        return sql_library(path.relative_to(CLAUSES).as_posix())
    return json.loads(path.read_text(encoding='utf-8'))


def write_text(path, value):
    path.write_text(value, encoding='utf-8', newline='\n')


def extend_library(base, layer):
    if base['id'] != layer['baseLibraryId']:
        raise ValueError('Profile requires its pinned base library')
    return {'id': layer['id'], 'versions': base['versions'] + layer['versions']}


def load_clause_records(filename, profile):
    records = read_json(CLAUSES / filename)
    if records['id'] != profile['libraryId']:
        raise ValueError('Profile requires its pinned clause library')
    return records


def load_expense_config(library_filename, profile_filename):
    profile = read_json(PROFILES / profile_filename)
    records = load_clause_records(library_filename, profile)
    return {**records, **{key: value for key, value in profile.items() if key != 'libraryId'}}


def transaction_values(bundle, requirements):
    transaction = bundle['transaction']
    premises = transaction['premises']
    decisions = bundle['decisions']
    by_path = {}
    for item in decisions:
        if item['scopeId'] != premises['id'] or item['path'] not in requirements:
            raise ValueError(f"Unexpected maintenance decision scope or path: {item['id']}")
        if item['path'] in by_path:
            raise ValueError(f"Multiple decisions for {item['path']}")
        by_path[item['path']] = item
    if len({d['id'] for d in decisions}) != len(decisions):
        raise ValueError('Decision IDs must be unique')
    for path, options in requirements.items():
        item = by_path.get(path)
        if item is None or item['status'] not in ('confirmed', 'approved') or not item['evidenceRef']:
            raise ValueError(f'Missing confirmed decision and evidence for {path}')
        value = item['value']
        if options == REPLACEMENT:
            validate_replacement(value)
        elif not any(type(value) is type(option) and value == option for option in options):
            raise ValueError(f'Invalid value for {path}: {value!r}')
    if type(premises['multiTenant']) is not bool or premises['multiTenant'] != by_path['premises.multiTenant']['value']:
        raise ValueError('Premises type conflicts with its confirmed decision')
    return by_path


def matches(conditions, values):
    return all(path in values and values[path]['value'] == value for path, value in conditions.items())


def assemble(bundle, library, profile, *, final=False):
    transaction = bundle['transaction']
    premises = transaction['premises']
    catalog = profile.get('featureCatalog', {})
    if 'maintenanceFeatures' in premises and not catalog:
        raise ValueError('Premises features require a feature-aware maintenance profile')
    facts = feature_facts(catalog, premises.get('maintenanceFeatures', []))
    per_feature = profile.get('perFeatureActions', False)
    mode = transaction.get('maintenanceAllocationMode')
    capital = profile.get('capitalRecovery', False)
    if per_feature != (mode in ('per-feature', MODE)) or capital != (mode == MODE):
        raise ValueError('Select the matching profile for the maintenance allocation mode')
    if per_feature and 'maintenanceFeatures' not in premises:
        raise ValueError('Per-feature maintenance requires a premises feature inventory')
    requirements = profile['requiredDecisions']
    if per_feature:
        requirements = requirements | {
            path: REPLACEMENT if capital and path.endswith('.replace') else choices
            for path, choices in action_requirements(facts).items()
        }
    bespoke, placements = drafting_clauses(bundle, requirements, capital)
    draft_digest = review_digest(bundle) if bespoke or placements else None
    decisions = transaction_values(bundle, {path: rule for path, rule in requirements.items() if path not in bespoke})
    pools = pool_values(transaction, catalog) if capital else {}
    versions = {v['id']: v for v in library['versions']}
    if len(versions) != len(library['versions']):
        raise ValueError('Library version IDs must be unique')
    issues = [
        {k: check[k] for k in ('code', 'severity', 'message')}
        for check in profile['checks'] if matches(check['when'], decisions)
    ]
    if facts:
        issues.extend(feature_issues(facts, decisions))
    if capital:
        issues.extend(capital_recovery_issues(catalog, decisions, pools, transaction))
    by_slot, eligibility = {}, {}
    for slot in profile['slots']:
        slot_id = slot['id']
        if not re.fullmatch(r'[a-z0-9-]+', slot_id) or slot_id in by_slot:
            raise ValueError(f'Invalid or repeated slot ID: {slot_id}')
        by_slot[slot_id] = [option for option in slot['select']
                            if matches(option['when'], decisions) and recovery_selection(option, slot, decisions)]
        ids = feature_slots(slot, catalog)
        if slot.get('requiresFeature') or slot.get('omitEmptyFeatureList'):
            statuses = {draft_status(facts[k]) for k in ids}
            eligibility[slot_id] = ('selected' if 'present' in statuses else
                                    'unresolved' if 'unknown' in statuses else 'omitted')
        else:
            eligibility[slot_id] = 'selected'
    outcomes, instances = [], []
    selected = set()
    for slot in profile['slots']:
        slot_id = slot['id']
        candidates = by_slot[slot_id]
        if len(candidates) > 1 or (slot.get('required') and not candidates):
            raise ValueError(f'Invalid clause selection for {slot_id}')
        parameters = slot.get('actionParameters', {})
        custom = bespoke.get(parameters.get('replace'))
        if custom:
            parameters = {action: path for action, path in parameters.items() if action != 'replace'}
        recovery_path = slot.get('recoveryDecision')
        paths = {p for option in slot['select'] for p in option['when']} | set(parameters.values())
        if recovery_path:
            paths.add(recovery_path)
        decision_ids = [decisions[p]['id'] for p in sorted(paths) if p in decisions]
        ids = feature_slots(slot, catalog)
        context = {'decisionIds': decision_ids, **({'featureIds': ids} if ids else {})}
        state = eligibility[slot_id]
        if linked := slot.get('onlyIfSlotsEligible'):
            relevant = {eligibility[s] for s in linked if by_slot[s]}
            state = ('selected' if 'selected' in relevant else
                     'unresolved' if 'unresolved' in relevant else 'omitted')
        if not candidates or state != 'selected':
            outcome = {'slotId': slot_id, 'state': state if candidates else 'omitted', **context}
            if recovery_path in bespoke:
                outcome['supersededByBespokeClauseId'] = bespoke[recovery_path]['id']
            outcomes.append(outcome)
            continue
        version_id = ('leaseforms.maintenance.feature-maintenance-and-repair@1'
                      if custom else canonical(candidates[0]['versionId']))
        version = choices_api.select_version(versions[version_id], library["versions"])
        dependencies = set(version.get('requiresSlots', []))
        if not dependencies <= selected:
            raise ValueError(f'Missing context for {slot_id}: {sorted(dependencies - selected)}')
        template = version['text'].strip('\n')
        if parameters:
            choices = {action: decisions[path]['value'] for action, path in parameters.items()}
            allocation = choices.get('replace') if capital else None
            sentence = replacement_sentence(
                allocation, tenant_pays_contractor_neglect_qualifier=version.get('tenantPaysContractorNeglectQualifier', True),
            ) if allocation else None
            text = action_clause(template, slot['requiresFeature'], catalog, choices, replacement=sentence)
            context['actionAllocations'] = {
                action: {'performer': party, 'costBearer': party, 'decisionId': decisions[parameters[action]]['id']}
                for action, party in choices.items() if isinstance(party, str)
            }
            if allocation:
                context['actionAllocations']['replace'] = {**allocation, 'decisionId': decisions[parameters['replace']]['id']}
        elif recovery_path:
            feature = slot['requiresFeature']
            recovery = decisions[recovery_path]['value']['recovery']
            context['recovery'] = recovery
            if recovery['method'] == 'expense-pool':
                context['expensePool'] = pools[recovery['poolId']]
            text = recovery_clause(template, feature, feature_label(feature, catalog), recovery, pools)
        else:
            text = feature_text(template, slot, catalog, facts)
        if not text.strip() or MARKER in text:
            raise ValueError(f'Invalid clause text for {version["id"]}')
        approved = approved_version(version)
        classification = 'unverified'
        if approved:
            classification = ('parameterized' if slot.get('featureList') or parameters or recovery_path
                              else 'standard-election' if paths else 'standard')
        instance = {'slotId': slot_id, 'familyId': version['familyId'], 'variantId': version['variantId'],
                    'clauseVersionId': version['id'], 'classification': classification,
                    'renderedText': text, 'renderedSha256': fingerprint(text),
                    **context, 'sourceRefs': version['sourceRefs']}
        instances.append(instance)
        selected.add(slot_id)
        outcomes.append({'slotId': slot_id, 'state': 'selected', 'clauseVersionId': version['id'],
                         **context})
        if custom:
            custom_slot = 'bespoke-' + custom['id']
            if custom_slot in by_slot:
                raise ValueError(f'Bespoke clause anchor conflicts with a profile slot: {custom_slot}')
            instances.append(render_bespoke(custom, draft_digest, instance, issues))
            outcomes.append({'slotId': custom_slot, 'state': 'selected', 'bespokeClauseId': custom['id']})
    instances, outcomes, unplaced = apply_placements(placements, instances, outcomes, issues, draft_digest)
    if any(i['classification'] == 'unverified' and i.get('kind') != 'section-heading' for i in instances):
        issues.append({'code': 'clause-approval-pending', 'severity': 'block',
                       'message': 'New or revised clause wording requires owner approval.'})
    if profile['status'] != 'approved' or not profile.get('approvalRef'):
        issues.append({'code': 'assembly-profile-approval-pending', 'severity': 'block',
                       'message': 'The assembly profile requires approval before final release.'})
    if per_feature and 'hvac' in facts:
        linkage = link_hvac(facts['hvac'], decisions, instances, pools, transaction, issues)
    else:
        linkage = None
    if final and any(i['severity'] == 'block' for i in issues):
        raise ValueError('Final assembly blocked: ' + ', '.join(i['code'] for i in issues if i['severity'] == 'block'))
    markdown = anchored_markdown(instances)
    manifest = {'format': FORMAT, 'mode': 'final' if final else 'preview',
                'transactionId': transaction['id'], 'transactionRevisionId': transaction['revisionId'],
                'inputSha256': fingerprint(json_text(bundle)),
                'profileId': profile['id'], 'profileSha256': fingerprint(json_text(profile)),
                'libraryId': library['id'], 'librarySha256': fingerprint(json_text(library)),
                'documentSha256': fingerprint(markdown), 'decisions': list(decisions.values()),
                'instances': instances, 'outcomes': outcomes, 'releaseIssues': issues}
    if linkage:
        manifest['hvacLinkage'] = linkage
    if facts:
        manifest['premisesFeatures'] = list(facts.values())
    if capital:
        manifest['expensePools'] = list(pools.values())
    if unplaced:
        manifest['unplacedBespoke'] = unplaced
    return markdown, manifest


def anchored_markdown(instances):
    return ''.join(f'{MARKER}{i["slotId"]} -->\n{i["renderedText"]}\n\n' for i in instances)


@snapshot()
def expense_configs(command):
    cam = load_expense_config('common-area-costs/cam-library.json', 'common-area-costs/cam-profile.json')
    operating = None
    if command == 'assemble-expenses':
        operating = load_expense_config(
            'operating-expenses/operating-expense-library.json',
            'operating-expenses/operating-expense-profile.json',
        )
    return cam, operating


def expense_review_profile(command, cam, operating):
    # Published revisions must not change the pinned rule configuration of an old draft.
    cam = {**cam, 'versions': [v for v in cam['versions'] if not v.get('publishedRevision')]}
    if operating:
        operating = {key: value for key, value in operating.items() if key != 'revisions'}
    return {'id': f'leaseforms.preview.{command}@1', 'materialTextChecks': [],
            'configSha256': fingerprint(json_text([cam, operating]))}


def assemble_expense_preview(bundle, command):
    transaction = bundle['transaction']
    cam, operating = expense_configs(command)
    if operating is None:
        rendered = render_cam(transaction, cam)
        instance = rendered['instance']
        text = instance['renderedText'] + '\n' if instance else ''
        sections = {'cam': rendered}
    else:
        text, rendered = render_expenses(transaction, cam, operating)
        sections = {key: rendered[key] for key in ('cam', 'operatingExpenses')}
    _, placements = drafting_clauses(bundle, {}, False)
    if not placements:
        return text, rendered

    profile = expense_review_profile(command, cam, operating)
    instances = []
    for section in sections.values():
        if item := section['instance']:
            instances.append({**item, 'decisionIds': [],
                              'classification': 'parameterized' if item['status'] == 'approved' else 'unverified'})
    outcomes = [{'slotId': item['slotId'], 'state': 'selected', 'clauseVersionId': item['clauseVersionId']}
                for item in instances]
    issues = list(rendered['releaseIssues'])
    instances, outcomes, unplaced = apply_placements(placements, instances, outcomes, issues, review_digest(bundle))
    active_slots = {item['slotId'] for item in instances}
    for key, code in [('cam', 'cam-clause-approval-pending'),
                      ('operatingExpenses', 'operating-expense-clause-approval-pending')]:
        original = sections.get(key, {}).get('instance')
        if original and original['slotId'] not in active_slots:
            issues = [issue for issue in issues if issue['code'] != code]
    text = anchored_markdown(instances)
    manifest = {
        'format': FORMAT, 'mode': 'preview', 'transactionId': transaction['id'],
        'transactionRevisionId': transaction['revisionId'], 'inputSha256': fingerprint(json_text(bundle)),
        'profileId': profile['id'], 'profileSha256': fingerprint(json_text(profile)), 'documentSha256': fingerprint(text),
        'decisions': [], 'instances': instances, 'outcomes': outcomes, 'releaseIssues': issues,
        'expenseOutcomes': {key: {field: value for field, value in section.items() if field != 'instance'}
                            for key, section in sections.items()},
    }
    if unplaced:
        manifest['unplacedBespoke'] = unplaced
    return text, manifest


def parse_document(markdown):
    anchors = list(ANCHOR.finditer(markdown))
    if not anchors or markdown[:anchors[0].start()].strip() or markdown.count(MARKER) != len(anchors):
        raise ValueError('Returned document has invalid clause anchors or unanchored text')
    sections = {}
    for pos, anchor in enumerate(anchors):
        slot = anchor[1]
        if slot in sections:
            raise ValueError(f'Duplicate clause anchor: {slot}')
        end = anchors[pos + 1].start() if pos + 1 < len(anchors) else len(markdown)
        sections[slot] = markdown[anchor.end():end].strip('\n')
    return sections


def review(manifest, observed, profile):
    if manifest['format'] != FORMAT or manifest['profileSha256'] != fingerprint(json_text(profile)):
        raise ValueError('Review requires the original manifest and its pinned assembly profile')
    baseline = manifest['instances']
    slots = {item['slotId']: item for item in baseline}
    if len(slots) != len(baseline):
        raise ValueError('Duplicate slots in baseline manifest')
    for item in baseline:
        if item['renderedSha256'] != fingerprint(item['renderedText']):
            raise ValueError(f'Baseline text digest mismatch for {item["slotId"]}')
    expected_markdown = anchored_markdown(baseline)
    if fingerprint(expected_markdown) != manifest['documentSha256']:
        raise ValueError('Baseline document digest mismatch')
    decisions = {item['id']: item for item in manifest['decisions']}
    facts = {item['featureId']: item for item in manifest.get('premisesFeatures', [])}
    sections = {} if not baseline and not observed.strip() else parse_document(observed)
    expected_order = [slot for slot in slots if slot in sections]
    observed_order = [slot for slot in sections if slot in slots]
    findings = [
        {**item, 'code': 'bespoke-placement-needed', 'severity': 'block',
         'message': 'Choose a location before approving this bespoke provision.'}
        for item in manifest.get('unplacedBespoke', [])
    ]
    for slot, item in slots.items():
        expected = item['renderedText']
        actual = sections.get(slot)
        if item['classification'] == 'bespoke':
            status = item['bespoke']['approvalStatus']
            effects_undecided = item['bespoke'].get('effectStatus') == 'undecided'
            changed_effects = [
                effect['slotId'] for effect in item['bespoke'].get('effects', [])
                if sections.get(effect['slotId']) != effect['renderedText']
            ]
            moved = (actual is not None and expected_order != observed_order
                     and set(expected_order[:expected_order.index(slot)]) != set(observed_order[:observed_order.index(slot)]))
            placement = item['bespoke'].get('placement', {})
            if placement.get('position') == 'section':
                section_slot = 'section-' + placement['sectionId']
                moved = moved or sections.get(section_slot) != '## ' + item['bespoke']['sectionTitle']
            if actual != expected or moved or effects_undecided or changed_effects or status != 'approved':
                code = ('bespoke-clause-missing' if actual is None else 'bespoke-text-changed' if actual != expected
                        else 'bespoke-placement-changed' if moved
                        else 'bespoke-effect-context-changed' if changed_effects
                        else 'bespoke-effects-needed' if effects_undecided
                        else 'bespoke-approval-stale' if status == 'stale' else 'bespoke-approval-pending')
                findings.append({
                    'code': code, 'severity': 'block', 'slotId': slot, 'classification': 'bespoke',
                    'message': ('Review the bespoke effect against the changed or missing clause.' if changed_effects
                                else 'Record effects on other clauses before approving this provision.' if effects_undecided
                                else 'Review the bespoke clause and record approval for the exact draft before final assembly.'),
                    'bespoke': item['bespoke'], 'expectedText': expected, 'observedText': actual,
                    **({'changedEffectSlots': changed_effects} if changed_effects else {}),
                    'expectedSha256': item['renderedSha256'],
                    'observedSha256': fingerprint(actual) if actual is not None else None,
                })
            continue
        if actual == expected:
            continue
        protection = next((rule for rule in profile['materialTextChecks']
                               if rule['slotId'] == slot and canonical(rule['versionId']) == canonical(manifest.get('profileVersions', {}).get(item['clauseVersionId'], item['clauseVersionId']))
                               and rule['text'] in expected and actual is not None and rule['text'] not in actual), None)
        code = 'clause-missing' if actual is None else 'clause-text-changed'
        message = 'An expected clause is missing.' if actual is None else 'Text differs from the pinned clause instance.'
        if protection:
            if expected.replace(protection['text'], '', 1) == actual:
                code, message = protection['code'], protection['message']
            else:
                code = 'protected-clause-text-changed'
                message = protection.get('changeMessage', 'The original exclusion text is absent. Review how the revised wording allocates shared feeds.')
        findings.append({
            'code': code, 'severity': 'block',
            'slotId': slot, 'clauseVersionId': item['clauseVersionId'],
            'baselineClassification': item['classification'],
            'classification': 'modified-standard' if item['classification'] != 'unverified' and actual is not None else 'unverified',
            'message': message,
            'expectedSha256': item['renderedSha256'],
            'observedSha256': fingerprint(actual) if actual is not None else None,
            'decisions': [decisions[d] for d in item['decisionIds']],
            **({'premisesFeatures': [facts[k] for k in item['featureIds']]} if item.get('featureIds') else {}),
            **({'expensePool': item['expensePool']} if 'expensePool' in item else {}),
            **({'expectedProtection': protection['text']} if protection else {}),
            'diff': list(unified_diff(expected.splitlines(), (actual or '').splitlines(),
                                      fromfile='expected', tofile='returned', lineterm='')),
        })
    for slot in sorted(sections.keys() - slots.keys()):
        findings.append({'code': 'unexpected-clause', 'severity': 'block', 'slotId': slot,
                         'message': 'The returned clause has no pinned baseline.'})
    if observed_order != expected_order:
        findings.append({'code': 'clause-order-changed', 'severity': 'block',
                         'message': 'Relative placement of the pinned clauses changed.'})
    return {'baselineDocumentSha256': manifest['documentSha256'], 'observedDocumentSha256': fingerprint(observed),
            'transactionRevisionId': manifest['transactionRevisionId'],
            'baselineReleaseIssues': manifest['releaseIssues'], 'findings': findings}


@snapshot()
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    generate = commands.add_parser('assemble')
    generate.add_argument('input', type=Path)
    generate.add_argument('output', type=Path)
    generate.add_argument('manifest', type=Path)
    choices_api.options(generate)
    generate.add_argument('--final', action='store_true')
    check = commands.add_parser('review')
    check.add_argument('manifest', type=Path)
    check.add_argument('returned', type=Path)
    check.add_argument('report', type=Path)
    approve = commands.add_parser('approve-bespoke')
    approve.add_argument('input', type=Path)
    approve.add_argument('clause_id')
    approve.add_argument('output', type=Path)
    approve.add_argument('--reviewer', required=True)
    approve.add_argument('--evidence', required=True)
    for command in EXPENSE_PREVIEWS:
        expense = commands.add_parser(command)
        choices_api.options(expense)
        expense.add_argument('input', type=Path)
        expense.add_argument('output', type=Path)
        expense.add_argument('manifest', type=Path)
    args = parser.parse_args()
    try:
        if args.command == 'approve-bespoke':
            approved = approve_clause(read_json(args.input), args.clause_id, args.reviewer, args.evidence)
            write_text(args.output, json_text(approved))
            return
        if args.command in EXPENSE_PREVIEWS:
            bundle = read_json(args.input)
            choices_api.produce(args, bundle, args.output, args.manifest,
                                lambda: assemble_expense_preview(bundle, args.command))
            return
        profile = read_json(PROFILES / 'maintenance/maintenance-profile.json')
        if args.command == 'assemble':
            bundle = read_json(args.input)
            mode = bundle['transaction'].get('maintenanceAllocationMode')
            library = read_json(CLAUSES / 'maintenance/maintenance-library.json')
            if 'maintenanceFeatures' in bundle['transaction']['premises']:
                profile = read_json(PROFILES / 'maintenance/maintenance-feature-profile.json')
                library = extend_library(library, read_json(CLAUSES / 'maintenance/maintenance-feature-clauses.json'))
            if mode in ('per-feature', MODE):
                config = read_json(PROFILES / 'maintenance/maintenance-actions-profile.json')
                profile = action_profile(profile, config)
                library = extend_library(library, load_clause_records('maintenance/maintenance-action-clauses.json', config))
            if mode == MODE:
                config = read_json(PROFILES / 'maintenance/maintenance-capital-recovery-profile.json')
                profile = capital_profile(profile, config)
                recovery_clauses = load_clause_records('maintenance/maintenance-capital-recovery-clauses.json', config)
                library = extend_library(library, recovery_clauses)
                records = bundle.get('bespokeClauses', [])
                if isinstance(records, list) and any(isinstance(clause, dict) and 'targetPath' in clause for clause in records):
                    library = extend_library(library, read_json(CLAUSES / 'maintenance/maintenance-bespoke-support-clauses.json'))
            choices_api.produce(args, bundle, args.output, args.manifest,
                                lambda: assemble(bundle, library, profile, final=args.final))
        else:
            manifest = read_json(args.manifest)
            for command in EXPENSE_PREVIEWS:
                if manifest['profileId'] == f'leaseforms.preview.{command}@1':
                    profile = expense_review_profile(command, *expense_configs(command))
                    break
            if manifest.get('premisesFeatures'):
                profile = read_json(PROFILES / 'maintenance/maintenance-feature-profile.json')
                config = read_json(PROFILES / 'maintenance/maintenance-actions-profile.json')
                capital_config = read_json(PROFILES / 'maintenance/maintenance-capital-recovery-profile.json')
                capital_profiles = capital_config['clauseVersions']
                if manifest['profileId'] in (config['id'], *capital_profiles):
                    profile = action_profile(profile, config)
                if manifest['profileId'] in capital_profiles:
                    profile = capital_profile(profile, capital_config, profile_id=manifest['profileId'])
            report = review(manifest, args.returned.read_text(encoding='utf-8'), profile)
            write_text(args.report, json_text(report))
    except (ValueError, KeyError, OSError) as error:
        parser.exit(1, f'{error}\n')


if __name__ == '__main__':
    main()

from itertools import product
import unittest

from leaseforms.assembly.maintenance import (CLAUSES, PROFILES, ROOT, assemble, extend_library,
                                   load_clause_records, read_json, review)
from leaseforms.assembly.maintenance_actions import ACTIONS, action_paths, action_profile


class MaintenanceActionsTest(unittest.TestCase):
    def setUp(self):
        base = read_json(CLAUSES / 'maintenance/maintenance-library.json')
        features = read_json(CLAUSES / 'maintenance/maintenance-feature-clauses.json')
        config = read_json(PROFILES / 'maintenance/maintenance-actions-profile.json')
        actions = load_clause_records('maintenance/maintenance-action-clauses.json', config)
        self.library = extend_library(extend_library(base, features), actions)
        self.profile = action_profile(read_json(PROFILES / 'maintenance/maintenance-feature-profile.json'), config)
        self.examples = ROOT.parent / 'docs/crelease/maintenance-native'
        self.bundle = read_json(ROOT.parent / 'tests/fixtures/crelease/hvac-split.input.json')

    def assemble(self):
        return assemble(self.bundle, self.library, self.profile)

    def test_hvac_actions_are_independent_and_pinned_to_elections(self):
        paths = action_paths('hvac')
        decisions = {d['path']: d for d in self.bundle['decisions']}
        for parties in product(('landlord', 'tenant'), repeat=3):
            with self.subTest(parties=parties):
                for action, party in zip(ACTIONS, parties):
                    decisions[paths[action]]['value'] = party
                text, manifest = self.assemble()
                slots = {i['slotId']: i for i in manifest['instances']}
                allocation = slots['feature-hvac']['actionAllocations']
                self.assertEqual([allocation[a]['performer'] for a in ACTIONS], list(parties))
                self.assertEqual([allocation[a]['costBearer'] for a in ACTIONS], list(parties))
                self.assertEqual([allocation[a]['decisionId'] for a in ACTIONS], [decisions[paths[a]]['id'] for a in ACTIONS])
                self.assertNotIn('tenant-systems', slots)
                self.assertIn('allocations control over the general and residual', text)
                self.assertEqual('hvac-filters' in slots, parties[0] == 'tenant')

    def test_missing_action_does_not_inherit_group_responsibility(self):
        self.bundle['decisions'] = [d for d in self.bundle['decisions'] if d['path'] != action_paths('hvac')['replace']]
        with self.assertRaisesRegex(ValueError, 'Missing confirmed decision.*hvac.replace'):
            self.assemble()

    def test_absence_suppresses_actions_and_rejects_stale_elections(self):
        hvac = next(f for f in self.bundle['transaction']['premises']['maintenanceFeatures'] if f['featureId'] == 'hvac')
        hvac['status'] = 'absent'
        with self.assertRaisesRegex(ValueError, 'Unexpected maintenance decision'):
            self.assemble()
        self.bundle['decisions'] = [d for d in self.bundle['decisions'] if d['path'] not in action_paths('hvac').values()]
        _, manifest = self.assemble()
        states = {o['slotId']: o['state'] for o in manifest['outcomes']}
        self.assertEqual(states['feature-hvac'], 'omitted')
        self.assertEqual(states['hvac-filters'], 'omitted')

    def test_changed_replacement_traces_back_to_the_hvac_elections(self):
        text, manifest = self.assemble()
        self.assertEqual(text, (self.examples / 'hvac-split.md').read_text(encoding='utf-8'))
        returned = text.replace('Landlord shall perform and pay for replacement when necessary.',
                                'Tenant shall perform and pay for replacement when necessary.')
        finding, = review(manifest, returned, self.profile)['findings']
        self.assertEqual(finding['slotId'], 'feature-hvac')
        decisions = {d['path']: d['value'] for d in finding['decisions']}
        self.assertEqual(decisions[action_paths('hvac')['replace']], 'landlord')
        boundary = self.profile['materialTextChecks'][0]['text']
        finding, = review(manifest, text.replace(boundary, ''), self.profile)['findings']
        self.assertEqual(finding['code'], 'shared-feed-exclusion-deleted')

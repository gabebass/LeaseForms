from copy import deepcopy
import unittest

from leaseforms.assembly.cam import render_cam, resolve_cam
from leaseforms.assembly.maintenance import ROOT, load_expense_config, read_json


class CamTest(unittest.TestCase):
    def setUp(self):
        self.folder = ROOT.parent / 'tests/fixtures/crelease/cam'
        self.library = load_expense_config('common-area-costs/cam-library.json', 'common-area-costs/cam-profile.json')
        self.results = read_json(self.folder / 'results.json')

    def transaction(self, name):
        return read_json(self.folder / f'{name}.input.json')['transaction']

    def test_three_scenarios_reproduce_and_charge_only_shared_park(self):
        for name, expected in [('standalone', False), ('shared-park', True), ('multi-tenant-base-rent', False)]:
            with self.subTest(name=name):
                result = render_cam(self.transaction(name), self.library)
                self.assertEqual(result, self.results[name])
                self.assertIs(result['separateCamCharge'], expected)
        self.assertIsNone(self.results['standalone']['instance'])
        self.assertIn('20%', self.results['shared-park']['instance']['renderedText'])
        self.assertIn('Base Rent includes', self.results['multi-tenant-base-rent']['instance']['renderedText'])

    def test_occupancy_is_not_an_eligibility_gate(self):
        park = self.transaction('shared-park')
        park['premises']['multiTenant'] = True
        self.assertTrue(render_cam(park, self.library)['separateCamCharge'])
        base_rent = self.transaction('multi-tenant-base-rent')
        base_rent['premises']['multiTenant'] = False
        self.assertEqual(render_cam(base_rent, self.library)['outcome'], 'included-in-base-rent')

    def test_unknown_and_conflicting_elections_stay_unresolved(self):
        park = self.transaction('shared-park')['commonAreaCosts']
        for changed, code in [
            ({}, 'cam-participation-unconfirmed'),
            ({**park, 'participation': {'value': 'none', 'evidenceRef': 'fixture/source'}}, 'cam-no-shared-costs-conflict'),
            ({**park, 'sharedCostItems': []}, 'cam-shared-cost-scope-unconfirmed'),
            ({**park, 'billing': {}}, 'cam-billing-unconfirmed'),
            ({**park, 'allocation': None}, 'cam-allocation-unconfirmed'),
            ({**park, 'billing': {'value': 'base-rent', 'evidenceRef': 'fixture/source'}}, 'cam-base-rent-allocation-conflict'),
        ]:
            self.assertEqual(resolve_cam(changed)[:2], ('unresolved', code))

    def test_share_range_and_evidence(self):
        park = self.transaction('shared-park')['commonAreaCosts']
        unsupported = deepcopy(park)
        unsupported['allocation']['percentagePoints'] = '105'
        with self.assertRaisesRegex(ValueError, 'at most 100'):
            resolve_cam(unsupported)
        park['allocation'].pop('evidenceRef')
        self.assertEqual(resolve_cam(park)[1], 'cam-allocation-unconfirmed')

import unittest

from leaseforms.assembly.maintenance import ROOT, load_expense_config, read_json
from leaseforms.assembly.operating_expenses import render_expenses


class OperatingExpensesTest(unittest.TestCase):
    def setUp(self):
        self.examples = ROOT.parent / 'docs/crelease/maintenance-native/combined-expenses'
        self.fixtures = ROOT.parent / 'tests/fixtures/crelease/combined-expenses'
        self.tx = read_json(self.fixtures / 'cam-and-operating.input.json')['transaction']
        self.cam_library = load_expense_config('common-area-costs/cam-library.json', 'common-area-costs/cam-profile.json')
        self.operating_library = load_expense_config(
            'operating-expenses/operating-expense-library.json',
            'operating-expenses/operating-expense-profile.json',
        )

    def render(self):
        return render_expenses(self.tx, self.cam_library, self.operating_library)

    def test_both_clauses_have_independent_inputs_and_render_together(self):
        text, manifest = self.render()
        self.assertEqual(text, (self.examples / 'cam-and-operating.md').read_text(encoding='utf-8'))
        self.assertEqual(manifest, read_json(self.fixtures / 'cam-and-operating.manifest.json'))
        cam = manifest['cam']['instance']['renderedText']
        operating = manifest['operatingExpenses']['instance']['renderedText']
        self.assertIn('20%', cam)
        self.assertIn('common-area utility systems', cam)
        for phrase in ('10,000 square feet', '40,000 square feet', 'building property insurance',
                       'real estate taxes', 'exclude common-area costs', 'allocate and document'):
            self.assertIn(phrase, operating)

    def test_cam_in_base_rent_does_not_disable_building_operating_recovery(self):
        _, baseline = self.render()
        cam = self.tx['commonAreaCosts']
        cam['billing']['value'] = 'base-rent'
        del cam['allocation']
        _, changed = self.render()
        self.assertEqual(changed['cam']['outcome'], 'included-in-base-rent')
        self.assertEqual(changed['operatingExpenses'], baseline['operatingExpenses'])

    def test_inactive_operating_pool_does_not_disable_cam(self):
        self.tx['operatingExpenseRecovery'] = {
            'billing': {'value': 'no-separate-recovery', 'evidenceRef': 'fixture/confirmed'},
        }
        _, manifest = self.render()
        self.assertTrue(manifest['cam']['separateCamCharge'])
        self.assertIsNone(manifest['operatingExpenses']['instance'])
        self.assertEqual(manifest['operatingExpenses']['outcome'], 'no-separate-recovery')

    def test_shared_utility_and_cam_pool_cannot_be_billed_as_building_costs(self):
        terms = self.tx['operatingExpenseRecovery']
        terms['costItems'][0]['scope'] = 'common-area'
        _, manifest = self.render()
        self.assertIsNone(manifest['operatingExpenses']['instance'])
        self.assertEqual(manifest['operatingExpenses']['releaseIssues'][0]['code'], 'operating-expense-common-area-overlap')
        terms['costItems'][0]['scope'] = 'building'
        terms['poolId'] = 'cam'
        _, manifest = self.render()
        self.assertIsNone(manifest['operatingExpenses']['instance'])
        self.assertEqual(manifest['operatingExpenses']['releaseIssues'][0]['code'], 'operating-expense-pool-unconfirmed')

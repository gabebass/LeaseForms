from copy import deepcopy
import unittest

from leaseforms.assembly.maintenance import (CLAUSES, PROFILES, ROOT, assemble, extend_library,
                                   load_clause_records, read_json, review)
from leaseforms.assembly.maintenance_actions import action_profile
from leaseforms.assembly.maintenance_recovery import capital_profile


class MaintenanceRecoveryTest(unittest.TestCase):
    def setUp(self):
        self.examples = ROOT.parent / 'tests/fixtures/crelease/capital-replacement'
        features = read_json(CLAUSES / 'maintenance/maintenance-feature-clauses.json')
        actions = read_json(PROFILES / 'maintenance/maintenance-actions-profile.json')
        capital = read_json(PROFILES / 'maintenance/maintenance-capital-recovery-profile.json')
        self.library = read_json(CLAUSES / 'maintenance/maintenance-library.json')
        for layer in (features, load_clause_records('maintenance/maintenance-action-clauses.json', actions),
                      load_clause_records('maintenance/maintenance-capital-recovery-clauses.json', capital)):
            self.library = extend_library(self.library, layer)
        self.base = action_profile(read_json(PROFILES / 'maintenance/maintenance-feature-profile.json'), actions)
        self.capital = capital
        self.profile = capital_profile(self.base, capital)

    def test_four_options_reproduce_linked_clauses(self):
        results = read_json(self.examples / 'results.json')
        # Replay the original publication set behind results.json. New leases are
        # exercised with the current catalog in test_hvac_linker.
        archived = {**self.library, 'versions': [
            v for v in self.library['versions'] if v.get('assemblyRoot') not in {
                'leaseforms.maintenance.direct-capital-recovery@3',
                'leaseforms.maintenance.expense-pool-capital-recovery@2'
            } or v['id'] == v.get('assemblyRoot')]}
        for name in ('landlord-pays', 'tenant-pays', 'direct-amortized', 'operating-expenses'):
            with self.subTest(name=name):
                markdown, manifest = assemble(read_json(self.examples / f'{name}.input.json'), archived, self.profile)
                hvac = [i for i in manifest['instances'] if i['slotId'] in ('feature-hvac', 'capital-recovery-hvac')]
                self.assertEqual(hvac, results[name]['clauseInstances'])
                self.assertEqual(review(manifest, markdown, self.profile)['findings'], [])
                self.assertEqual([i for i in manifest['releaseIssues'] if i.get('poolId')], [])
                self.assertEqual(hvac[0]['clauseVersionId'], 'leaseforms.maintenance.feature-allocation@3')
                if name == 'landlord-pays':
                    self.assertIn('subject to the express Tenant neglect provisions', hvac[0]['renderedText'])
                if name == 'tenant-pays':
                    self.assertIn('Landlord shall perform replacement', hvac[0]['renderedText'])
                    self.assertIn('Tenant shall pay the contractor directly', hvac[0]['renderedText'])
                    self.assertNotIn('Tenant neglect', hvac[0]['renderedText'])
                if name == 'direct-amortized':
                    self.assertEqual(hvac[1]['clauseVersionId'], 'leaseforms.maintenance.direct-capital-recovery@3')
                    self.assertIn('including any renewal or extension of this Lease that takes effect', hvac[1]['renderedText'])
                    self.assertIn('amortization schedule continues without adjustment', hvac[1]['renderedText'])
                    self.assertIn('no further installments shall accrue', hvac[1]['renderedText'])
                    self.assertIn('remaining unamortized balance shall not become due', hvac[1]['renderedText'])
                    self.assertIn('excluded from CAM and Operating Expenses', hvac[1]['renderedText'])
                if name == 'operating-expenses':
                    self.assertIn('full calendar months within the lease term', hvac[1]['renderedText'])
                    self.assertEqual(hvac[1]['expensePool']['kind'], 'operating-expenses')
                if name in ('direct-amortized', 'operating-expenses'):
                    self.assertIn('estimated useful life', hvac[1]['renderedText'])
                    self.assertEqual(hvac[1]['recovery']['amortizationBasis'], 'gaap-useful-life')
                if name == 'operating-expenses':
                    self.assertEqual(hvac[1]['clauseVersionId'], 'leaseforms.maintenance.expense-pool-capital-recovery@2')
                    self.assertIn('does not shorten the amortization period or accelerate the unpaid balance',
                                  hvac[1]['renderedText'])

    def test_previous_profile_retains_direct_reimbursement_v2(self):
        bundle = read_json(self.examples / 'direct-amortized.input.json')
        profile = capital_profile(self.base, self.capital, profile_id='leaseforms.maintenance.profile@0.4.1')
        markdown, manifest = assemble(bundle, self.library, profile)
        recovery = next(item for item in manifest['instances'] if item['slotId'] == 'capital-recovery-hvac')
        self.assertEqual(recovery['clauseVersionId'], 'leaseforms.maintenance.direct-capital-recovery@2')
        self.assertIn('No installments carry into an extension.', recovery['renderedText'])
        self.assertEqual(review(manifest, markdown, profile)['findings'], [])

    def test_previous_profile_retains_both_replacement_responsibility_v2_options(self):
        profile = capital_profile(self.base, self.capital, profile_id='leaseforms.maintenance.profile@0.4.2')
        archived = read_json(self.examples / 'results.json')['historicalReplacementExamples']
        for name in ('landlord-pays', 'tenant-pays'):
            with self.subTest(name=name):
                markdown, manifest = assemble(read_json(self.examples / f'{name}.input.json'), self.library, profile)
                hvac = next(i for i in manifest['instances'] if i['slotId'] == 'feature-hvac')
                self.assertEqual(hvac['clauseVersionId'], 'leaseforms.maintenance.feature-allocation@2')
                self.assertEqual(hvac['renderedText'], archived[hvac['clauseVersionId']][name])
                self.assertEqual(review(manifest, markdown, profile)['findings'], [])

    def test_cam_exclusion_applies_on_direct_pool_or_incorporation(self):
        risk = read_json(self.examples / 'cam-conflict.input.json')
        _, manifest = assemble(risk, self.library, self.profile)
        issues = [i for i in manifest['releaseIssues'] if i.get('poolId')]
        self.assertEqual(issues, read_json(self.examples / 'results.json')['cam-conflict']['expensePoolFindings'])
        self.assertEqual(issues[0]['code'], 'cam-capital-exclusion-conflict')
        with self.assertRaisesRegex(ValueError, 'cam-capital-exclusion-conflict'):
            assemble(risk, self.library, self.profile, final=True)

        op = read_json(self.examples / 'operating-expenses.input.json')
        pool = next(p for p in op['transaction']['expensePools'] if p['kind'] == 'operating-expenses')
        pool.pop('capitalExceptions')
        _, manifest = assemble(op, self.library, self.profile)
        self.assertIn('expense-pool-capital-exclusion-conflict', {i['code'] for i in manifest['releaseIssues']})
        pool.update(capitalPolicy='eligible', incorporatesCamCapitalExclusion=True)
        _, manifest = assemble(op, self.library, self.profile)
        self.assertIn('cam-capital-exclusion-conflict', {i['code'] for i in manifest['releaseIssues']})

    def test_explicit_exception_is_limited_to_its_pool_and_feature(self):
        risk = read_json(self.examples / 'cam-conflict.input.json')
        cam = risk['transaction']['expensePools'][0]
        cam['capitalExceptions'] = [{'featureId': 'electrical', 'evidenceRef': 'fixture/electrical-only'}]
        _, manifest = assemble(risk, self.library, self.profile)
        self.assertIn('cam-capital-exclusion-conflict', {i['code'] for i in manifest['releaseIssues']})
        cam['capitalExceptions'].append({'featureId': 'hvac', 'evidenceRef': 'fixture/cam-hvac-exception'})
        markdown, manifest = assemble(risk, self.library, self.profile)
        self.assertNotIn('cam-capital-exclusion-conflict', {i['code'] for i in manifest['releaseIssues']})
        self.assertIn('For this replacement only', markdown)

    def test_capital_exception_does_not_activate_a_separate_cam_charge(self):
        risk = read_json(self.examples / 'cam-conflict.input.json')
        base_rent = read_json(self.examples.parent / 'cam/multi-tenant-base-rent.input.json')
        risk['transaction']['commonAreaCosts'] = base_rent['transaction']['commonAreaCosts']
        risk['transaction']['expensePools'][0]['capitalExceptions'] = [
            {'featureId': 'hvac', 'evidenceRef': 'fixture/cam-hvac-exception'},
        ]
        _, manifest = assemble(risk, self.library, self.profile)
        issues = {i['code'] for i in manifest['releaseIssues']}
        self.assertIn('cam-separate-charge-inactive', issues)
        self.assertNotIn('cam-capital-exclusion-conflict', issues)
        with self.assertRaisesRegex(ValueError, 'cam-separate-charge-inactive'):
            assemble(risk, self.library, self.profile, final=True)

    def test_configured_inactive_operating_recovery_blocks_capital_pass_through(self):
        pool = read_json(self.examples / 'operating-expenses.input.json')
        pool['transaction']['operatingExpenseRecovery'] = {
            'billing': {'value': 'no-separate-recovery', 'evidenceRef': 'fixture/confirmation'},
        }
        with self.assertRaisesRegex(ValueError, 'operating-expense-recovery-inactive'):
            assemble(pool, self.library, self.profile, final=True)

    def test_dual_route_unknown_pool_and_tenant_funded_recovery_are_invalid(self):
        valid = read_json(self.examples / 'operating-expenses.input.json')
        for edit, error in [
            (lambda election: election['recovery'].update(termBasis='remaining-initial-term'), 'exactly one'),
            (lambda election: election['recovery'].update(poolId='missing'), 'undeclared expense pool'),
            (lambda election: election.update(invoicePayer='tenant'), 'landlord-funded'),
        ]:
            bundle = deepcopy(valid)
            election = next(d['value'] for d in bundle['decisions'] if d['path'] == 'maintenance.features.hvac.replace')
            edit(election)
            with self.assertRaisesRegex(ValueError, error):
                assemble(bundle, self.library, self.profile)

    def test_new_recovery_rejects_lease_term_and_fixed_period_as_amortization_bases(self):
        for name, old_basis in [('direct-amortized', {'termBasis': 'remaining-initial-term'}),
                                ('operating-expenses', {'amortizationMonths': 120})]:
            bundle = read_json(self.examples / f'{name}.input.json')
            election = next(d['value'] for d in bundle['decisions'] if d['path'] == 'maintenance.features.hvac.replace')
            election['recovery'].pop('amortizationBasis')
            election['recovery'].update(old_basis)
            with self.assertRaisesRegex(ValueError, 'exactly one replacement recovery method and its required terms'):
                assemble(bundle, self.library, self.profile)

from copy import deepcopy
from itertools import product
import unittest

from leaseforms.assembly.maintenance import CLAUSES, PROFILES, ROOT, assemble, fingerprint, read_json, review


EXAMPLES = ROOT.parent / 'docs' / 'crelease' / 'maintenance-native'
FIXTURES = ROOT.parent / 'tests' / 'fixtures' / 'crelease'


class MaintenanceTest(unittest.TestCase):
    def setUp(self):
        self.library = read_json(CLAUSES / 'maintenance/maintenance-library.json')
        self.profile = read_json(PROFILES / 'maintenance/maintenance-profile.json')
        self.single = read_json(FIXTURES / 'single-tenant.input.json')
        self.multi = read_json(FIXTURES / 'multi-tenant.input.json')

    def test_allocations_and_gates(self):
        groups = ('interior', 'structure', 'systems', 'landscape')
        for answers in product(*self.profile['requiredDecisions'].values()):
            with self.subTest(answers=answers):
                bundle = deepcopy(self.single)
                by_path = {d['path']: d for d in bundle['decisions']}
                for path, value in zip(self.profile['requiredDecisions'], answers):
                    by_path[path]['value'] = value
                multi, service = answers[-2:]
                bundle['transaction']['premises']['multiTenant'] = multi
                _, manifest = assemble(bundle, self.library, self.profile)
                clauses = {i['slotId']: i for i in manifest['instances']}
                self.assertEqual(len(manifest['outcomes']), 19)
                for group, party in zip(groups, answers):
                    other = 'landlord' if party == 'tenant' else 'tenant'
                    self.assertIn(f'{party}-{group}', clauses)
                    self.assertNotIn(f'{other}-{group}', clauses)
                self.assertEqual('all-tenant-summary' in clauses, all(v == 'tenant' for v in answers[:4]))
                self.assertEqual('hvac-service-agreement' in clauses, service)
                self.assertIn('hvac-filters', clauses)
                if 'tenant-systems' in clauses:
                    self.assertEqual('feeder or bus pipes' in clauses['tenant-systems']['renderedText'], multi)
                else:
                    self.assertIn('feeder or bus pipes', clauses['landlord-systems']['renderedText'])

    def test_review_pinpoints_deleted_shared_feed_exclusion(self):
        markdown, manifest = assemble(self.multi, self.library, self.profile)
        self.assertEqual(review(manifest, markdown, self.profile)['findings'], [])
        removed = self.profile['materialTextChecks'][0]['text']
        self.assertEqual(markdown.count(removed), 1)
        returned = markdown.replace(removed, '')
        finding, = review(manifest, returned, self.profile)['findings']
        self.assertEqual(finding['code'], 'shared-feed-exclusion-deleted')
        self.assertEqual(finding['severity'], 'block')
        self.assertEqual(finding['slotId'], 'tenant-systems')
        self.assertEqual({d['path'] for d in finding['decisions']},
                         {'maintenance.building-systems', 'premises.multiTenant'})
        self.assertNotEqual(finding['expectedSha256'], finding['observedSha256'])
        self.assertEqual(returned, (EXAMPLES / 'multi-tenant-returned.md').read_text(encoding='utf-8'))

    def test_unconfirmed_and_disagreeing_elections_block_assembly(self):
        self.single['decisions'][0]['status'] = 'proposed'
        with self.assertRaisesRegex(ValueError, 'Missing confirmed decision'):
            assemble(self.single, self.library, self.profile)
        self.multi['transaction']['premises']['multiTenant'] = False
        with self.assertRaisesRegex(ValueError, 'Premises type conflicts'):
            assemble(self.multi, self.library, self.profile)

    def test_final_release_requires_approval_and_resolved_checks(self):
        with self.assertRaisesRegex(ValueError, 'clause-approval-pending'):
            assemble(self.single, self.library, self.profile, final=True)
        for version in self.library['versions']:
            version.update(status='approved', approvalRef='test-only',
                           approvedTextSha256=fingerprint(version['text']))
        self.profile.update(status='approved', approvalRef='test-only')
        _, result = assemble(self.single, self.library, self.profile, final=True)
        self.assertEqual(result['mode'], 'final')
        with self.assertRaisesRegex(ValueError, 'hvac-service-cadence-unresolved'):
            assemble(self.multi, self.library, self.profile, final=True)

    def test_returned_structure_and_baseline_integrity(self):
        markdown, manifest = assemble(self.single, self.library, self.profile)
        with self.assertRaisesRegex(ValueError, 'Duplicate clause anchor'):
            review(manifest, markdown + markdown, self.profile)
        start = markdown.index('<!-- leaseforms:tenant-systems -->')
        end = markdown.index('<!-- leaseforms:', start + 1)
        report = review(manifest, markdown[:start] + markdown[end:], self.profile)
        self.assertEqual([f['code'] for f in report['findings']], ['clause-missing'])
        manifest['instances'][0]['renderedText'] += ' edited'
        with self.assertRaisesRegex(ValueError, 'Baseline text digest mismatch'):
            review(manifest, markdown, self.profile)


if __name__ == '__main__':
    unittest.main()

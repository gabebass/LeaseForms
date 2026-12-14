import unittest

from leaseforms.assembly.maintenance import CLAUSES, PROFILES, ROOT, assemble, extend_library, read_json, review


class MaintenanceFeaturesTest(unittest.TestCase):
    def setUp(self):
        baseline = read_json(CLAUSES / 'maintenance/maintenance-library.json')
        extension = read_json(CLAUSES / 'maintenance/maintenance-feature-clauses.json')
        self.library = extend_library(baseline, extension)
        self.profile = read_json(PROFILES / 'maintenance/maintenance-feature-profile.json')
        self.bundle = read_json(ROOT.parent / 'tests/fixtures/crelease/feature-aware.input.json')
        self.facts = self.bundle['transaction']['premises']['maintenanceFeatures']

    def assemble(self):
        return assemble(self.bundle, self.library, self.profile)

    def test_confirmed_specialty_features_discoverable_in_text_and_manifest(self):
        markdown, manifest = self.assemble()
        self.assertIn('loading docks, dock bumpers, and overhead doors', markdown)
        self.assertIn('fire sprinkler heads', markdown)
        self.assertNotIn('interior plumbing', markdown)
        self.assertNotIn('in-rack sprinklers', markdown)
        self.assertNotIn('downspouts', markdown)
        self.assertNotIn('good working order', markdown)
        self.assertIn('maintenance-shared-feature-allocation-review',
                      {issue['code'] for issue in manifest['releaseIssues']})
        findings = review(manifest, markdown, self.profile)['findings']
        self.assertEqual(findings, [])
        exclusion = self.profile['materialTextChecks'][0]['text']
        finding, = review(manifest, markdown.replace(exclusion, ''), self.profile)['findings']
        self.assertEqual(finding['code'], 'shared-feed-exclusion-deleted')
        self.assertIn('plumbing', {f['featureId'] for f in finding['premisesFeatures']})

    def test_absent_hvac_suppresses_filter_and_service_and_flags_election(self):
        next(f for f in self.facts if f['featureId'] == 'hvac')['status'] = 'absent'
        markdown, manifest = self.assemble()
        self.assertNotIn('HVAC', markdown)
        self.assertIn('maintenance-hvac-election-feature-conflict', {i['code'] for i in manifest['releaseIssues']})

    def test_unreported_hvac_stays_unknown_and_fixed_slots_are_pending(self):
        self.facts[:] = [f for f in self.facts if f['featureId'] != 'hvac']
        _, manifest = self.assemble()
        outcome = next(o for o in manifest['outcomes'] if o['slotId'] == 'hvac-filters')
        self.assertEqual(outcome['state'], 'unresolved')
        self.assertIn('maintenance-feature-presence-unresolved', {i['code'] for i in manifest['releaseIssues']})

    def test_all_systems_absent_leaves_no_empty_landlord_lead_in(self):
        for fact in self.facts:
            if self.profile['featureCatalog'][fact['featureId']]['group'] == 'systems':
                fact['status'] = 'absent'
                fact.pop('scope', None)
        for decision in self.bundle['decisions']:
            if decision['path'] in ('maintenance.structure-roof-exterior', 'maintenance.landscape'):
                decision['value'] = 'tenant'
            if decision['path'] == 'maintenance.building-systems':
                decision['value'] = 'landlord'
        markdown, manifest = self.assemble()
        slots = {o['slotId']: o['state'] for o in manifest['outcomes']}
        self.assertEqual(slots['landlord-systems'], 'omitted')
        self.assertEqual(slots['landlord-intro'], 'omitted')
        self.assertNotIn('following systems', markdown)

    def test_absence_requires_evidence(self):
        absent = next(f for f in self.facts if f['status'] == 'absent')
        absent.pop('evidenceRef')
        with self.assertRaisesRegex(ValueError, 'requires a source'):
            self.assemble()

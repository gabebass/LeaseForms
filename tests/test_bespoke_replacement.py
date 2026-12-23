import unittest

from leaseforms.assembly.bespoke import approve_clause
from leaseforms.assembly.maintenance import CLAUSES, PROFILES, ROOT, assemble, extend_library, fingerprint, json_text, read_json, review
from leaseforms.assembly.maintenance_actions import action_profile
from leaseforms.assembly.maintenance_recovery import capital_profile


class BespokeReplacementTest(unittest.TestCase):
    def setUp(self):
        self.examples = ROOT.parent / 'tests/fixtures/crelease/capital-replacement'
        config = read_json(PROFILES / 'maintenance/maintenance-actions-profile.json')
        capital = read_json(PROFILES / 'maintenance/maintenance-capital-recovery-profile.json')
        profile = read_json(PROFILES / 'maintenance/maintenance-feature-profile.json')
        self.profile = capital_profile(action_profile(profile, config), capital)
        self.library = read_json(CLAUSES / 'maintenance/maintenance-library.json')
        for name in ('maintenance-feature-clauses', 'maintenance-action-clauses',
                     'maintenance-capital-recovery-clauses', 'maintenance-bespoke-support-clauses'):
            self.library = extend_library(self.library, read_json(CLAUSES / f'maintenance/{name}.json'))
        self.bundle = read_json(self.examples / 'bespoke-hvac-split.input.json')

    def assemble(self, final=False):
        return assemble(self.bundle, self.library, self.profile, final=final)

    def test_bespoke_clause_renders_and_requires_approval_with_no_text_changes(self):
        preview = ROOT.parent / 'docs/crelease/maintenance-native/capital-replacement/bespoke-hvac-split.md'
        text, manifest = self.assemble()
        self.assertEqual(text, preview.read_text(encoding='utf-8'))
        archived = read_json(self.examples / 'bespoke-hvac-split.manifest.json')
        self.assertEqual(manifest['librarySha256'], fingerprint(json_text(self.library)))
        self.assertEqual(manifest['hvacLinkage']['inputs']['method'], 'bespoke')
        extra = manifest['releaseIssues'][-1]
        self.assertEqual((extra['code'], extra['severity']), ('hvac-link-bespoke', 'review'))
        self.assertEqual(manifest, dict(archived, librarySha256=manifest['librarySha256'],
                         hvacLinkage=manifest['hvacLinkage'], releaseIssues=archived['releaseIssues'] + [extra]))
        result = review(manifest, text, self.profile)
        expected = read_json(self.examples / 'bespoke-hvac-split.review.json')
        expected['baselineReleaseIssues'].append(extra)
        self.assertEqual(result, expected)
        finding, = result['findings']
        self.assertEqual(finding['classification'], 'bespoke')
        self.assertEqual(finding['code'], 'bespoke-approval-pending')
        self.assertEqual(finding['expectedText'], finding['observedText'])
        self.assertIn('first $5,000', finding['observedText'])
        self.assertNotIn('capital-recovery-hvac', {i['slotId'] for i in manifest['instances']})
        self.assertNotIn('maintenance.features.hvac.replace', {d['path'] for d in manifest['decisions']})
        self.assertIn('Tenant shall perform and pay for repairs.', text)
        with self.assertRaisesRegex(ValueError, 'bespoke-approval-pending'):
            self.assemble(final=True)

    def test_approval_is_pinned_to_the_draft_and_does_not_change_classification(self):
        self.bundle = approve_clause(self.bundle, 'hvac-replacement-split', 'owner', 'fixture/signoff')
        text, manifest = self.assemble()
        bespoke = next(item for item in manifest['instances'] if item['classification'] == 'bespoke')
        self.assertEqual(bespoke['bespoke']['approvalStatus'], 'approved')
        self.assertEqual(review(manifest, text, self.profile)['findings'], [])
        changed = text.replace('$5,000', '$4,000')
        finding, = review(manifest, changed, self.profile)['findings']
        self.assertEqual(finding['code'], 'bespoke-text-changed')
        self.assertEqual(finding['classification'], 'bespoke')
        self.bundle['bespokeClauses'][0]['text'] = self.bundle['bespokeClauses'][0]['text'].replace('$5,000', '$4,000')
        with self.assertRaisesRegex(ValueError, 'bespoke-approval-stale'):
            self.assemble(final=True)

    def test_bespoke_and_standard_replacement_cannot_coexist_for_the_same_feature(self):
        standard = read_json(self.examples / 'direct-amortized.input.json')
        replacement = next(d for d in standard['decisions'] if d['path'] == 'maintenance.features.hvac.replace')
        self.bundle['decisions'].append(replacement)
        with self.assertRaisesRegex(ValueError, 'either bespoke text or a standard replacement election'):
            self.assemble()

    def test_bespoke_target_must_be_present_and_scoped_to_the_premises(self):
        clause = self.bundle['bespokeClauses'][0]
        clause['scopeId'] = 'another-premises'
        with self.assertRaisesRegex(ValueError, 'Incorrect scope'):
            self.assemble()
        clause['scopeId'] = self.bundle['transaction']['premises']['id']
        clause['targetPath'] = 'maintenance.features.plumbing.replace'
        with self.assertRaisesRegex(ValueError, 'confirmed, applicable equipment replacement'):
            self.assemble()

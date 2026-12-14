from copy import deepcopy
import unittest

from leaseforms.assembly.bespoke import approve_clause
from leaseforms.assembly.maintenance import CLAUSES, PROFILES, ROOT, assemble, read_json, review


class BespokeSectionsTest(unittest.TestCase):
    def setUp(self):
        self.fixtures = ROOT.parent / 'tests/fixtures/crelease/bespoke-staging-yard'
        self.profile = read_json(PROFILES / 'maintenance/maintenance-profile.json')
        self.library = read_json(CLAUSES / 'maintenance/maintenance-library.json')

    def bundle(self, state):
        return read_json(self.fixtures / f'{state}.input.json')

    def test_section_contains_standalone_provision_and_records_affected_clause(self):
        text, manifest = assemble(self.bundle('placed'), self.library, self.profile)
        draft = ROOT.parent / 'docs/crelease/maintenance-native/bespoke-staging-yard-preview.md'
        self.assertEqual(text, draft.read_text(encoding='utf-8'))
        self.assertEqual(manifest, read_json(self.fixtures / 'placed.manifest.json'))
        heading, clause = manifest['instances'][-2:]
        self.assertEqual(heading['renderedText'], '## Additional Provisions')
        self.assertIsNone(clause['familyId'])
        self.assertIsNone(clause['clauseVersionId'])
        result = review(manifest, text, self.profile)
        self.assertEqual(result, read_json(self.fixtures / 'placed.review.json'))
        finding, = result['findings']
        self.assertEqual(finding['code'], 'bespoke-approval-pending')
        effect, = finding['bespoke']['effects']
        self.assertEqual(effect['relationship'], 'supplements')
        affected = next(item for item in manifest['instances'] if item['slotId'] == effect['slotId'])
        self.assertEqual(effect['renderedText'], affected['renderedText'])

    def test_undecided_placement_is_visible_only_in_review_queue(self):
        bundle = self.bundle('undecided')
        text, manifest = assemble(bundle, self.library, self.profile)
        self.assertNotIn('staging-yard access', text)
        self.assertNotIn('Additional Provisions', text)
        self.assertEqual(manifest, read_json(self.fixtures / 'undecided.manifest.json'))
        result = review(manifest, text, self.profile)
        self.assertEqual(result, read_json(self.fixtures / 'undecided.review.json'))
        finding, = result['findings']
        self.assertEqual(finding['code'], 'bespoke-placement-needed')
        self.assertIn('staging-yard access', finding['proposedText'])
        with self.assertRaisesRegex(ValueError, 'location before approving'):
            approve_clause(bundle, 'temporary-staging-yard', 'test/reviewer', 'test/approval')
        with self.assertRaisesRegex(ValueError, 'bespoke-placement-needed'):
            assemble(bundle, self.library, self.profile, final=True)

    def test_approval_binds_text_placement_and_effects(self):
        approved = self.bundle('approved')
        text, manifest = assemble(approved, self.library, self.profile)
        self.assertEqual(manifest, read_json(self.fixtures / 'approved.manifest.json'))
        reviewed = review(manifest, text, self.profile)
        self.assertEqual(reviewed, read_json(self.fixtures / 'approved.review.json'))
        self.assertEqual(reviewed['findings'], [])
        for key, value in [
            ('text', 'Revised staging wording.'),
            ('placement', {'position': 'after', 'slotId': 'work-notice-and-liability'}),
            ('effects', []),
        ]:
            with self.subTest(key=key):
                changed = deepcopy(approved)
                changed['bespokeClauses'][0][key] = value
                with self.assertRaisesRegex(ValueError, 'bespoke-approval-stale'):
                    assemble(changed, self.library, self.profile, final=True)
        affected = next(i for i in manifest['instances'] if i['slotId'] == 'work-notice-and-liability')
        altered = text.replace(affected['renderedText'], 'Revised notice wording.')
        codes = {finding['code'] for finding in review(manifest, altered, self.profile)['findings']}
        self.assertIn('bespoke-effect-context-changed', codes)
        renamed_section = text.replace('## Additional Provisions', '## Other Terms')
        codes = {finding['code'] for finding in review(manifest, renamed_section, self.profile)['findings']}
        self.assertIn('bespoke-placement-changed', codes)

    def test_explicit_no_effect_is_distinct_from_open_effect_question(self):
        bundle = self.bundle('placed')
        provision = bundle['bespokeClauses'][0]
        del provision['effects']
        text, manifest = assemble(bundle, self.library, self.profile)
        self.assertEqual(review(manifest, text, self.profile)['findings'][0]['code'], 'bespoke-effects-needed')
        with self.assertRaisesRegex(ValueError, 'Record the effects'):
            approve_clause(bundle, provision['id'], 'test/reviewer', 'test/approval')
        provision['effects'] = []
        approved = approve_clause(bundle, provision['id'], 'test/reviewer', 'test/approval')
        text, manifest = assemble(approved, self.library, self.profile)
        self.assertEqual(review(manifest, text, self.profile)['findings'], [])

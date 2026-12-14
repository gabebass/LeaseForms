from copy import deepcopy
import unittest

from leaseforms.assembly.bespoke import approve_clause
from leaseforms.assembly.maintenance import (
    CLAUSES, PROFILES, ROOT, anchored_markdown, assemble, assemble_expense_preview,
    expense_configs, expense_review_profile, read_json, review,
)


class BespokePlacementTest(unittest.TestCase):
    def setUp(self):
        self.fixtures = ROOT.parent / 'tests/fixtures/crelease'
        self.bundle = read_json(self.fixtures / 'bespoke-placement.input.json')
        self.profile = read_json(PROFILES / 'maintenance/maintenance-profile.json')
        self.library = read_json(CLAUSES / 'maintenance/maintenance-library.json')
        self.anchor = 'work-notice-and-liability'

    def assemble(self):
        return assemble(self.bundle, self.library, self.profile)

    def test_example_inserts_at_anchor_and_replaces_only_pinned_clause(self):
        text, manifest = self.assemble()
        preview = ROOT.parent / 'docs/crelease/maintenance-native/bespoke-placement-preview.md'
        self.assertEqual(text, preview.read_text(encoding='utf-8'))
        self.assertEqual(manifest, read_json(self.fixtures / 'bespoke-placement.manifest.json'))
        self.assertEqual(review(manifest, text, self.profile), read_json(self.fixtures / 'bespoke-placement.review.json'))
        slots = [item['slotId'] for item in manifest['instances']]
        self.assertNotIn(self.anchor, slots)
        self.assertEqual(slots[-2:], ['bespoke-maintenance-contacts', 'bespoke-repair-notice-response'])
        replacement = manifest['instances'][-1]
        self.assertEqual(replacement['bespoke']['replaces']['slotId'], self.anchor)
        self.assertNotIn('replaces', manifest['instances'][-2]['bespoke'])
        self.assertIsNone(replacement['clauseVersionId'])

    def test_after_keeps_the_standard_anchor_and_approvals_detect_moved_text(self):
        insert = self.bundle['bespokeClauses'][0]
        insert['placement']['position'] = 'after'
        self.bundle['bespokeClauses'] = [insert]
        self.bundle = approve_clause(self.bundle, insert['id'], 'fixture/reviewer', 'fixture/signoff')
        text, manifest = self.assemble()
        instances = manifest['instances']
        self.assertEqual([item['slotId'] for item in instances[-2:]], [self.anchor, 'bespoke-maintenance-contacts'])
        self.assertEqual(review(manifest, text, self.profile)['findings'], [])
        moved = anchored_markdown([*instances[:-2], instances[-1], instances[-2]])
        findings = review(manifest, moved, self.profile)['findings']
        self.assertEqual(findings[0]['code'], 'bespoke-placement-changed')
        self.assertEqual(findings[0]['severity'], 'block')
        self.bundle['bespokeClauses'][0]['placement']['position'] = 'before'
        _, changed = self.assemble()
        self.assertIn('bespoke-approval-stale', {i['code'] for i in changed['releaseIssues']})

    def test_wrong_version_missing_anchor_and_double_replacement_are_rejected(self):
        insertion, replacement = self.bundle['bespokeClauses']
        placement = replacement['placement']
        version = placement['replacesClauseVersionId']
        placement['replacesClauseVersionId'] = 'wrong-version'
        with self.assertRaisesRegex(ValueError, 'version does not match'):
            self.assemble()
        placement['replacesClauseVersionId'] = version
        insertion['placement']['slotId'] = 'unknown-slot'
        with self.assertRaisesRegex(ValueError, 'selected standard clause'):
            self.assemble()
        insertion['placement']['slotId'] = self.anchor
        duplicate = deepcopy(replacement)
        duplicate['id'] = 'second-replacement'
        self.bundle['bespokeClauses'].append(duplicate)
        with self.assertRaisesRegex(ValueError, 'Multiple bespoke clauses replace'):
            self.assemble()

    def test_expense_previews_can_place_and_review_bespoke_clauses(self):
        for command, source, slot, version in [
            ('assemble-cam', 'cam/shared-park.input.json', 'cam-charges', 'leaseforms.cam.separate-fixed-share@1'),
            ('assemble-expenses', 'combined-expenses/cam-and-operating.input.json',
             'operating-expense-recovery', 'leaseforms.operating-expenses.building-proportionate-share@1'),
        ]:
            with self.subTest(command=command):
                bundle = read_json(self.fixtures / source)
                record = deepcopy(self.bundle['bespokeClauses'][1])
                record['scopeId'] = bundle['transaction']['premises']['id']
                record['placement'] = {'position': 'replace', 'slotId': slot, 'replacesClauseVersionId': version}
                bundle['bespokeClauses'] = [record]
                text, manifest = assemble_expense_preview(bundle, command)
                profile = expense_review_profile(command, *expense_configs(command))
                finding, = review(manifest, text, profile)['findings']
                self.assertEqual(finding['code'], 'bespoke-approval-pending')
                self.assertEqual(finding['bespoke']['replaces']['clauseVersionId'], version)
                self.assertNotIn(slot, [i['slotId'] for i in manifest['instances']])

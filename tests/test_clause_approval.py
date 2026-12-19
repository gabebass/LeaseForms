from copy import deepcopy
import unittest

from leaseforms.assembly.approval import OWNER_BATCH, approved_version
from leaseforms.assembly.bespoke import approval_status, approve_clause, review_digest
from leaseforms.assembly.maintenance import CLAUSES, fingerprint, read_json


class ApprovalTest(unittest.TestCase):
    def setUp(self):
        self.deposit = read_json(CLAUSES / 'security-deposit/library.json')['versions'][0]

    def test_originals_and_rewrites(self):
        for name in ['security-deposit/library', 'maintenance/maintenance-library']:
            for version in read_json(CLAUSES / (name + '.json'))['versions']:
                self.assertTrue(approved_version(version))
        for version in read_json(CLAUSES / 'maintenance/maintenance-feature-clauses.json')['versions']:
            self.assertTrue(approved_version(version))
            self.assertFalse(approved_version(dict(version, status='draft')))
            changed = dict(version, text='Different', approvedTextSha256=fingerprint('Different'))
            with self.assertRaises(ValueError):
                approved_version(changed)

    def test_baseline_cannot_be_carried_to_new_text_or_ids(self):
        for key in ['id', 'text']:
            changed = deepcopy(self.deposit)
            changed[key] += ' revised'
            changed['approvedTextSha256'] = fingerprint(changed['text'])
            with self.assertRaisesRegex(ValueError, 'digest mismatch'):
                approved_version(changed)

    def test_explicit_approval_binds_owner_and_text(self):
        version = dict(self.deposit, id='new@1', text='New clause', approvalRef='fixture/signoff',
                       approvedTextSha256=fingerprint('New clause'), reviewerId='other')
        with self.assertRaises(ValueError):
            approved_version(version)
        version['reviewerId'] = 'owner'
        self.assertTrue(approved_version(version))
        version['text'] += ' changed'
        with self.assertRaises(ValueError):
            approved_version(version)

    def test_owner_batch_covers_exact_versions_and_example_drafts(self):
        covered = set()
        for path in CLAUSES.rglob('*.json'):
            library = read_json(path)
            for version in library.get('versions') or [library['version']]:
                if version.get('approvalRef') == OWNER_BATCH['id']:
                    self.assertTrue(approved_version(version))
                    covered.add(version['id'])
        self.assertEqual(len(covered), 22)
        examples = CLAUSES.parents[1] / 'docs/crelease/approved-examples'
        for path in examples.glob('*.input.json'):
            bundle = read_json(path)
            for clause in bundle['bespokeClauses']:
                covered.add(clause['id'])
                self.assertEqual(approval_status(clause, review_digest(bundle)), 'approved')
                changed = dict(clause, approval=dict(clause['approval'], reviewedDraftSha256='other'))
                self.assertEqual(approval_status(changed, 'other'), 'stale')
        self.assertEqual(covered, set(OWNER_BATCH['entries']))
        self.assertEqual(len(covered), 26)

    def test_non_owner_bespoke_signoff_is_not_accepted(self):
        with self.assertRaisesRegex(ValueError, 'Owner approval'):
            approve_clause({}, 'extra', 'other', 'fixture/signoff')
        record = {'reviewerId': 'other', 'evidenceRef': 'fixture/signoff', 'reviewedDraftSha256': 'abc'}
        self.assertEqual(approval_status({'approval': record}, 'abc'), 'pending')

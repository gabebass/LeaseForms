import json
import unittest
from argparse import Namespace
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from leaseforms.assembly import hvac_linker as linker
from leaseforms.assembly.versions import digest, produce
from leaseforms.assembly.maintenance import (CLAUSES, PROFILES, ROOT, assemble, extend_library, read_json)
from leaseforms.assembly.maintenance_actions import action_profile
from leaseforms.assembly.maintenance_recovery import capital_profile


class RulePins(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.args = Namespace(input=self.folder/'input', baseline=None, decisions=None,
                              accept_version=[], final=False)
        self.bundle = {'transaction': {'id': 'lease', 'revisionId': 'r1'}}
        self.rows = read_json(ROOT.parent/'tests/fixtures/hvac-rules-v1.json')
        self.enterContext(patch.object(linker, 'rule_versions', return_value=self.rows))
        self.root = self.rows[0]['id']
        self.next = self.root[:-1] + '2'

    def render(self, name):
        def build():
            rules = list(linker.selected_rules())
            return 'same wording', dict(transactionRevisionId='r1', rules=[r['id'] for r in rules])
        path = self.folder/(name+'.json')
        produce(self.args, self.bundle, self.folder/(name+'.md'), path, build)
        return read_json(path)

    def publish(self):
        new = deepcopy(self.rows[0])
        new.update(id=self.next, publishedRevision='2026-12-24T00:00:00.000Z')
        new['definition']['require']['priority'] = False
        new['sha256'] = digest(json.dumps(new['definition'], sort_keys=True, separators=(',', ':')))
        self.rows.append(new)

    def test_rule_only_update_and_replay(self):
        first = self.render('first')
        self.assertEqual(first['selectedRoots'], [])
        self.assertIn(self.root, first['selectedRuleRoots'])
        self.publish()
        self.rows[-1]['status'] = 'draft'
        self.assertFalse(self.render('draft')['availableUpdates'])
        self.rows[-1]['status'] = 'released'
        old = self.render('old')
        self.assertEqual(first['rules'], old['rules'])
        self.assertEqual(old['availableUpdates'][self.root]['to'], self.next)
        self.bundle['transaction']['id'] = 'new'
        self.assertIn(self.next, self.render('new')['rules'])
        self.bundle['transaction']['id'] = 'lease'
        self.args.accept_version = [self.next]
        current = self.render('adopt')
        self.assertEqual(current['leaseVersions']['history'][0]['changes'], old['availableUpdates'])
        self.assertIn(self.next, current['rules'])
        with self.assertRaisesRegex(ValueError, 'stale'):
            self.render('stale')
        self.args.accept_version = []
        self.rows.pop()
        with self.assertRaisesRegex(ValueError, 'Pinned rule'):
            self.render('missing')
        self.assertEqual(read_json(self.folder/'first.json'), first)

    def test_tamper_and_missing_family(self):
        self.render('first')
        self.rows[0]['definition']['message'] += ' changed'
        with self.assertRaisesRegex(ValueError, 'digest mismatch'):
            self.render('bad')
        self.rows.pop(0)
        with self.assertRaisesRegex(ValueError, 'rules unavailable'):
            self.render('deleted')


class HvacAssembly(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.library = read_json(CLAUSES/'maintenance/maintenance-library.json')
        for name in ('feature', 'action', 'capital-recovery'):
            layer = read_json(CLAUSES/f'maintenance/maintenance-{name}-clauses.json')
            cls.library = extend_library(cls.library, layer)
        base, actions, capital = [read_json(PROFILES/f'maintenance/maintenance-{name}-profile.json')
                                  for name in ('feature', 'actions', 'capital-recovery')]
        cls.profile = capital_profile(action_profile(base, actions), capital)

    def bundle(self, name):
        return read_json(ROOT.parent/'tests/fixtures/crelease/capital-replacement'/f'{name}.input.json')

    def test_recovery_and_conditional_deadline(self):
        for name, method in [('direct-amortized', 'direct-amortized'), ('operating-expenses', 'expense-pool'),
                             ('tenant-pays', 'none'), ('landlord-pays', 'none')]:
            with self.subTest(name=name):
                _, manifest = assemble(self.bundle(name), self.library, self.profile)
                report = manifest['hvacLinkage']
                self.assertEqual(report['inputs']['method'], method)
                self.assertFalse([r for r in report['results'] if r['outcome'] == 'block'])
                deadline, = [r for r in report['results'] if '.deadline@' in r['ruleVersionId']]
                current = report['inputs']['recoveryId'] in ('direct-capital-recovery@5',
                                                             'expense-pool-capital-recovery@4')
                self.assertEqual(deadline['outcome'], 'pass' if current else 'skipped')

    def test_missing_dependency_blocks_and_recovers(self):
        b = self.bundle('direct-amortized')
        profile = deepcopy(self.profile)
        profile['slots'] = [s for s in profile['slots'] if s['id'] != 'neglect-and-cost-recovery']
        _, manifest = assemble(b, self.library, profile)
        self.assertIn('hvac-link-neglect', [i['code'] for i in manifest['releaseIssues']])
        with self.assertRaisesRegex(ValueError, 'hvac-link-neglect'):
            assemble(b, self.library, profile, final=True)
        _, fresh = assemble(b, self.library, self.profile)
        self.assertNotIn('hvac-link-neglect', [i['code'] for i in fresh['releaseIssues']])

    def test_duplicate_recovery_and_pool_specific_exception(self):
        b = self.bundle('cam-conflict')
        _, manifest = assemble(b, self.library, self.profile)
        self.assertIn('hvac-link-pool-exception', [i['code'] for i in manifest['releaseIssues']])
        b['transaction']['expensePools'][0]['capitalExceptions'] = [
            {'featureId': 'hvac', 'evidenceRef': 'fixture/approval'}]
        _, manifest = assemble(b, self.library, self.profile)
        self.assertNotIn('hvac-link-pool-exception', [i['code'] for i in manifest['releaseIssues']])
        items = manifest['instances']
        charge = next(i for i in items if i['slotId'] == 'capital-recovery-hvac')
        issues = []
        linker.link_hvac(manifest['hvacLinkage']['feature'], {d['path']: d for d in b['decisions']},
                         items + [charge], {p['id']: p for p in manifest['expensePools']}, b['transaction'], issues)
        self.assertIn('hvac-link-pool', [i['code'] for i in issues])

    def test_saved_lease_replays_both_kinds_of_pin(self):
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            b = self.bundle('direct-amortized')
            args = Namespace(input=folder/'input', baseline=None, decisions=None,
                             accept_version=[], final=False)
            rules = read_json(ROOT.parent/'tests/fixtures/hvac-rules-v1.json')
            def build(name):
                with patch.object(linker, 'rule_versions', return_value=rules):
                    produce(args, b, folder/(name+'.md'), folder/(name+'.json'),
                            lambda: assemble(b, self.library, self.profile))
                return read_json(folder/(name+'.json'))

            old = build('original')
            self.assertTrue(old['selectedRoots'])
            self.assertEqual(set(old['leaseVersions']['pins']),
                             set(old['selectedRoots'] + old['selectedRuleRoots']))
            new = deepcopy(next(r for r in rules if '.direct@' in r['id']))
            root = new['id']
            new.update(id=root[:-1]+'2', publishedRevision='2026-12-24T00:00:00.000Z')
            new['definition']['require']['payer'] = 'tenant'  # synthetic incompatible rule
            new['sha256'] = digest(json.dumps(new['definition'], sort_keys=True, separators=(',', ':')))
            rules.append(new)
            args.baseline = folder/'original.json'
            retained = build('retained')
            self.assertEqual(old['hvacLinkage'], retained['hvacLinkage'])
            args.decisions = folder/'accept.json'
            args.decisions.write_text(json.dumps(dict(transactionId=old['transactionId'],
                transactionRevisionId=old['transactionRevisionId'], accept={root: retained['availableUpdates'][root]})))
            changed = build('changed')
            self.assertEqual(old['documentSha256'], changed['documentSha256'])
            self.assertEqual(old['profileVersions'], changed['profileVersions'])
            self.assertIn('hvac-link-direct', [i['code'] for i in changed['releaseIssues']])
            self.assertNotIn('hvac-link-direct', [i['code'] for i in old['releaseIssues']])
            self.assertEqual(old, read_json(folder/'original.json'))

    def test_deadline_is_version_specific(self):
        b = self.bundle('direct-amortized')
        _, m = assemble(b, self.library, self.profile)
        items = m['instances']
        charge = next(i for i in items if i['slotId'] == 'capital-recovery-hvac')
        charge['renderedText'] = 'Missing receipt trigger'
        for revision, expected in [(5, True), (3, False)]:
            charge['clauseVersionId'] = f'leaseforms.maintenance.direct-capital-recovery@{revision}'
            issues = []
            linker.link_hvac(m['hvacLinkage']['feature'], {d['path']: d for d in b['decisions']},
                             items, {}, b['transaction'], issues)
            self.assertEqual('hvac-link-deadline' in [i['code'] for i in issues], expected)

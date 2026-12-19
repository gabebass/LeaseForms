from argparse import Namespace
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
import json

from leaseforms.assembly.versions import digest, produce, select_version


def record(name, root=None, stamp=None):
    return dict(id=name, familyId='test', status='approved', text=name, reviewerId='owner',
                approvalRef='test', approvedTextSha256=digest(name), assemblyRoot=root, publishedRevision=stamp)


class LeaseVersions(TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.bundle = {'transaction': {'id': 'lease', 'revisionId': 'r1'}}
        self.args = Namespace(input=self.root/'input.json', baseline=None, decisions=None,
                              accept_version=[], final=False)
        self.a, self.b = record('a@1'), record('b@1')
        self.versions = [self.a, self.b]
        self.new = [record('a@2', 'a@1', '2020-01-01'), record('b@2', 'b@1', '2021-01-01')]

    def run_assembly(self, name):
        def render():
            versions = [select_version(base, self.versions) for base in [self.a, self.b]]
            return ','.join(v['text'] for v in versions), dict(transactionRevisionId='r1',
                instances=[dict(clauseVersionId=v['id']) for v in versions])
        doc, output = self.root/(name+'.md'), self.root/(name+'.json')
        produce(self.args, self.bundle, doc, output, render)
        return doc.read_text(), json.loads(output.read_text())

    def test_original_pin_retained_after_database_rekey(self):
        old, current = 'r107.preamble.p0001@source-1', 'leaseforms.preamble@1'
        self.a = record(current)
        self.versions = [self.a, self.b, record('leaseforms.preamble@2', current, '2026')]
        self.args.baseline = self.root / 'prior.json'
        prior = json.dumps(dict(transactionId='lease', leaseVersions=dict(
            pins={old: dict(id=old, sha256=digest(current))})))
        self.args.baseline.write_text(prior)
        _, result = self.run_assembly('rekeyed')
        self.assertEqual(result['leaseVersions']['pins'][current]['id'], current)
        self.assertEqual(result['availableUpdates'][current]['to'], 'leaseforms.preamble@2')
        self.assertEqual(self.args.baseline.read_text(), prior)

    def test_new_draft_selective_and_historical(self):
        self.run_assembly('first')
        self.versions += self.new + [dict(record('a@3', 'a@1', '2022-03-03'), status='draft')]
        text, pending = self.run_assembly('pending')
        self.assertEqual(text, 'a@1,b@1')
        self.assertEqual(len(pending['availableUpdates']), 2)
        self.args.decisions = self.root/'choices.json'
        self.args.decisions.write_text(json.dumps(dict(transactionId='lease', transactionRevisionId='r1',
            accept={'b@1':pending['availableUpdates']['b@1']})))
        self.assertEqual(self.run_assembly('revised')[0], 'a@1,b@2')
        self.assertEqual((self.root/'first.md').read_text(), 'a@1,b@1')
        with self.assertRaises(ValueError):
            self.run_assembly('replay')
        self.args.decisions = None
        self.assertEqual(self.run_assembly('again')[0], 'a@1,b@2')
        with self.assertRaises(ValueError):
            self.run_assembly('first')
        self.bundle['transaction']['id'] = 'new'
        self.assertEqual(self.run_assembly('new')[0], 'a@2,b@2')

    def test_final_and_executed_are_read_only(self):
        self.args.final = True
        self.run_assembly('locked')
        self.args.final = False
        self.versions += self.new
        with self.assertRaises(ValueError):
            self.run_assembly('rewrite')
        self.bundle['transaction'].update(id='other', status='executed')
        with self.assertRaises(ValueError):
            self.run_assembly('executed')

    def test_legacy_manifest_and_changed_text(self):
        self.versions += self.new
        self.args.baseline = self.root/'legacy.json'
        self.args.baseline.write_text(json.dumps(dict(transactionId='lease',
            instances=[{'clauseVersionId':'a@1'}, {'clauseVersionId':'b@1'}])))
        self.assertEqual(self.run_assembly('imported')[0], 'a@1,b@1')
        self.args.baseline = None
        self.args.accept_version = ['a@2']
        self.assertEqual(self.run_assembly('accepted')[0], 'a@2,b@1')
        self.args.accept_version = []
        self.new[0].update(text='changed', approvedTextSha256=digest('changed'))
        with self.assertRaises(ValueError):
            self.run_assembly('tampered')

    def test_stale_offer_and_unapproved_publication(self):
        self.run_assembly('original')
        self.versions.extend(self.new)
        self.versions.append(record('a@3', 'a@1', '2023-01-01'))
        self.args.accept_version = ['a@2']
        with self.assertRaises(ValueError):
            self.run_assembly('stale')
        self.args.accept_version = []
        self.assertEqual(self.run_assembly('kept')[0], 'a@1,b@1')
        self.versions[-1]['status'] = 'draft'
        self.bundle['transaction']['id'] = 'different'
        self.assertEqual(self.run_assembly('latest')[0], 'a@2,b@2')

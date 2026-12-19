import unittest
from leaseforms.standard import Standard


class StandardTests(unittest.TestCase):
    def setUp(self):
        def version(name, status='approved'):
            return dict(id=name, assemblyRoot='root', text=name, number='1',
                        alternatives=[], status=status)
        self.api = Standard([dict(slug=slug, title=slug, family='rent', familyId='rent', versions=versions)
                             for slug, versions in [
                                 ('draft', [version('hidden', 'draft')]),
                                 ('monthly', [version('secret', 'draft'), version('latest'), version('old')]),
                                 ('scheduled', [version('other')])]])

    def test_drafts_invisible(self):
        for ref in ('secret', 'hidden', 'draft'):
            for fn in (self.api.get, self.api.variations, self.api.related):
                with self.assertRaises(ValueError):
                    fn(ref)
            with self.assertRaises(ValueError):
                self.api.compare('monthly', ref)
        self.assertEqual(self.api.search('hidden secret')['total'], 0)
        self.assertEqual(self.api.search('rent')['total'], 2)
        self.assertEqual(len(self.api.related('monthly')['results']), 1)
        self.assertEqual(self.api.variations('monthly')['alternatives'][0]['approved_ids'], ['latest', 'old'])

    def test_version_and_pagination(self):
        self.assertEqual(self.api.get('monthly')['text'], 'latest')
        self.assertEqual(self.api.get('old')['text'], 'old')
        self.assertIn('+latest', self.api.compare('old', 'monthly')['diff'])
        self.assertEqual(self.api.search('rent', 1, 1)['results'][0]['slug'], 'scheduled')
        with self.assertRaises(ValueError):
            self.api.search('rent', 11)

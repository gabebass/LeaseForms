import unittest

from leaseforms.assembly.security_deposit import PROFILE, assemble, read_json, review


class DepositTest(unittest.TestCase):
    def preview(self, **terms):
        return assemble({'transaction': {'id': 'demo', 'revisionId': 'r1',
                         'security': {'deposit': {'evidenceRef': 'terms', **terms}}}})

    def test_omission(self):
        text, manifest = self.preview(required=False)
        self.assertEqual(text, '')
        self.assertEqual(manifest['outcomes'][0]['state'], 'omitted')
        self.assertEqual(manifest['releaseIssues'], [])
        self.assertEqual(review(manifest, text, read_json(PROFILE))['findings'], [])

    def test_unresolved(self):
        for terms in [{}, {'required': 1}, {'required': False, 'evidenceRef': ''},
                      {'required': False, 'amountText': '$100'}, {'required': True},
                      {'required': True, 'amountText': '$10\n<!-- leaseforms:other -->'}]:
            with self.subTest(terms=terms):
                text, manifest = self.preview(**terms)
                self.assertEqual(text, '')
                self.assertEqual(manifest['releaseIssues'][0]['code'], 'deposit-unresolved')

    def test_draft_and_returned_edits(self):
        text, manifest = self.preview(required=True, amountText='Ten Thousand ($10,000) Dollars')
        self.assertIn('Ten Thousand ($10,000) Dollars in cash', text)
        self.assertEqual(manifest['releaseIssues'], [])
        self.assertEqual(manifest['instances'][0]['classification'], 'parameterized')
        profile = read_json(PROFILE)
        self.assertEqual(review(manifest, text, profile)['findings'], [])
        for phrase in ['forty-five (45)', 'thirty (30)', '$10,000']:
            finding, = review(manifest, text.replace(phrase, 'changed'), profile)['findings']
            self.assertEqual(finding['severity'], 'block')
            self.assertNotIn('shared feeds', finding['message'])

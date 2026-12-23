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

    def test_retired_history_is_readable_but_not_offered(self):
        rows = [dict(id=name, assemblyRoot=name, text=name, number=name,
                     alternatives=[], status='approved', retired=name != 'current')
                for name in ('initial', 'remaining', 'current')]
        api = Standard([dict(slug='direct', title='Direct', family='maintenance',
                             familyId='maintenance', versions=rows)])
        self.assertTrue(api.get('initial')['retired'])
        self.assertEqual(api.get('direct')['text'], 'current')
        self.assertEqual(api.search('remaining')['total'], 0)
        self.assertEqual([a['approved_ids'] for a in api.variations('direct')['alternatives']], [['current']])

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

    def test_sql_visibility_across_intake_and_variations(self):
        from leaseforms.intake.guide import clause_intake
        api = Standard.load()
        ref = 'leaseforms.preamble@1'
        for selections, expected in [
            ({}, set()),
            ({'Lessor Type': 'Entity', 'Lessor Marital Status': 'Married', 'Include Spouse on Lease': True},
             {'Lessor Entity Description'}),
            ({'Lessor Type': 'Individual'}, {'Lessor Marital Status'}),
            ({'Lessor Type': 'Individual', 'Lessor Marital Status': 'Single'}, set()),
            ({'Lessor Type': 'Individual', 'Lessor Marital Status': 'Married'}, {'Include Spouse on Lease'}),
            ({'Lessor Type': 'Individual', 'Lessor Marital Status': 'Married', 'Include Spouse on Lease': True},
             {'Lessor Spouse Name'}),
        ]:
            confirmed = {k: dict(value=v, evidenceRef='test') for k, v in selections.items()}
            view = clause_intake(ref, confirmed, api)
            variations = api.variations(ref, selections)
            self.assertEqual(view['questions'], variations['questions'])
            names = {q['id'] for q in view['questions']}
            self.assertEqual(names & {'Lessor Entity Description', 'Lessor Marital Status', 'Lessor Gender',
                                      'Include Spouse on Lease', 'Lessor Spouse Name'}, expected)
            if selections.get('Lessor Type') == 'Entity':
                self.assertEqual(set(view['confirmedAnswers']), {'Lessor Type'})
                self.assertNotIn('Lessor Marital Status', variations['inputs'])
                self.assertNotIn('Include Spouse on Lease', api.get(ref, selections)['selections'])
                self.assertNotIn('Lessor Marital Status', api.get(ref, {'Lessor Type': 'Entity'})['illustrative_defaults'])
        with self.assertRaises(ValueError):
            clause_intake(ref, {'Lessor Type': dict(value='Entity')}, api)

    def test_published_question_text_and_guidance(self):
        from leaseforms.intake.guide import clause_intake
        api = Standard.load()
        ref = 'leaseforms.preamble@1'
        _, version = api.resolve(ref)
        common = version['hotdocs']['shared']['Matter Number']
        common.update(label='Shared reference', help='Shared guidance', revision=2)
        for result in (clause_intake(ref, {}, api), api.variations(ref)):
            question = next(q for q in result['questions'] if q['id'] == 'Matter Number')
            self.assertEqual(question['label'], 'Shared reference')
            self.assertEqual(question['question_revision'], 2)
        prompt = dict(label='File reference', help='Use the file number.')
        version['hotdocs']['visibility']['prompts'] = {'Matter Number': prompt}
        for result in (clause_intake(ref, {}, api), api.variations(ref)):
            question = next(q for q in result['questions'] if q['id'] == 'Matter Number')
            self.assertEqual(question['label'], prompt['label'])
            self.assertEqual(question['help'], prompt['help'])

    def test_clean_wording_across_sql_catalog(self):
        api = Standard.load()
        for group in api.groups:
            for version in group['versions']:
                ref = version['id']
                with self.subTest(ref=ref):
                    item = api.get(ref)
                    self.assertTrue(item['text'].strip())
                    self.assertTrue(ref.startswith('leaseforms.'))
                    self.assertNotIn('r107', item['url'])
                    self.assertNotIn('r107', item['assembly_root'])
                    self.assertNotRegex(item['text'], r'(?i)HotDocs|[«»{}\[\]]|END IF|END REPEAT')
                    self.assertNotIn('conditions', api.variations(ref))

    def test_rendered_choices_and_comparison(self):
        api = Standard.load()
        ref = 'leaseforms-rent-fixed-monthly'
        names = {q['id'] for q in api.variations('leaseforms.preamble@1')['questions']}
        self.assertTrue({'Lessors', 'Lessees'} <= names)
        self.assertFalse(any('Information' in k for k in names))
        item = api.get('leaseforms.preamble@1')
        self.assertEqual(item['slug'], 'leaseforms-preamble')
        self.assertEqual(item['assembly_root'], item['version_id'])
        self.assertTrue(item['url'].endswith('/leaseforms-preamble?v=1'))
        for old in ('r107.preamble.p0001@source-1', 'r107-preamble-p0001'):
            with self.assertRaises(ValueError):
                api.resolve(old)
        self.assertIn('_____', api.get(ref)['text'])
        self.assertNotIn('{amount}', api.get('leaseforms-security-deposit')['text'])
        with self.assertRaises(ValueError):
            api.get(ref, {'Rent Type': 'Unknown'})
        comparison = api.compare(ref, ref, right_selections={'Rent Type': 'Annual'})
        self.assertTrue(comparison['same_source'])
        self.assertFalse(comparison['identical'])
        self.assertFalse(comparison['right']['included'])
        self.assertNotRegex(comparison['diff'], r'(?i)HotDocs|[«»{}\[\]]')

import unittest

from leaseforms.intake.guide import lease_intake


class GroupedIntakeTest(unittest.TestCase):
    def test_shared_false_answer_with_evidence(self):
        field = dict(id='Renewal', type='trueFalse', options=[], revision=1)
        group = dict(id='term', label='Term', parent=None, fields=[field])
        definition = dict(fields={'Renewal': field},
                          visibility=dict(version=1, elections=[], when={'Renewal': [{}]}))
        snapshot = dict(layout='lease@1', groups=[group], clauses=[
            dict(id=name, title=name, slug=name, text=name, definition=definition)
            for name in ['term', 'options']
        ])
        view = lease_intake({}, snapshot)
        questions = view['sections'][0]['instances'][0]['questions']
        self.assertEqual(len(questions), 1)
        self.assertEqual([use['id'] for use in questions[0]['uses']], ['term', 'options'])
        records = {'Renewal': dict(value=False, evidenceRef='LOI section 2')}
        view = lease_intake(records, snapshot)
        self.assertEqual(view['answers'], {'Renewal': False})
        self.assertEqual(view['confirmedAnswers'], records)
        self.assertEqual(view['sections'][0]['instances'][0]['questions'], [])
        with self.assertRaisesRegex(ValueError, 'Missing evidence'):
            lease_intake({'Renewal': dict(value=False)}, snapshot)

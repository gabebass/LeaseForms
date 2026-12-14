import json
import unittest

from leaseforms.intake.guide import OFFICE_PRESET, intake_view


class OfficeIntakeTest(unittest.TestCase):
    def setUp(self):
        self.preset = json.loads(OFFICE_PRESET.read_text(encoding='utf-8'))

    def test_defaults_never_become_confirmed_answers(self):
        view = intake_view(self.preset, {})
        self.assertEqual(view['confirmedAnswers'], {})
        self.assertEqual(view['suggestedDefaults']['maintenance-allocation-mode']['value'], 'per-feature')
        self.assertNotIn('operating-expense-share-method', view['suggestedDefaults'])
        self.assertNotIn('cam-billing', {q['id'] for q in view['questions']})

    def test_confirmed_choices_override_suggestions_and_control_follow_up(self):
        answers = {
            'multi-tenant': {'value': False, 'evidenceRef': 'fixture/property'},
            'shared-costs': {'value': 'shared', 'evidenceRef': 'fixture/site-plan'},
            'hvac-presence': {'value': 'present', 'evidenceRef': 'fixture/equipment'},
            'operating-expense-billing': {'value': 'separate-recovery', 'evidenceRef': 'fixture/terms'},
            'maintenance-allocation-mode': {'value': 'per-feature-with-recovery', 'evidenceRef': 'fixture/terms'},
        }
        view = intake_view(self.preset, answers)
        self.assertEqual(view['confirmedAnswers'], answers)
        self.assertTrue({'cam-billing', 'hvac-scope'} <= {q['id'] for q in view['questions']})
        self.assertNotIn('maintenance-allocation-mode', view['suggestedDefaults'])
        self.assertEqual(view['suggestedDefaults']['operating-expense-share-method']['value'], 'rentable-area-share')
        self.assertNotIn('operating-expense-share-method', view['confirmedAnswers'])

    def test_confirmation_requires_evidence_and_a_supported_value(self):
        with self.assertRaisesRegex(ValueError, 'requires evidence'):
            intake_view(self.preset, {'hvac-presence': {'value': 'present'}})
        with self.assertRaisesRegex(ValueError, 'Invalid answer'):
            intake_view(self.preset, {'multi-tenant': {'value': 1, 'evidenceRef': 'fixture/property'}})

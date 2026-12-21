import unittest

from leaseforms.assembly.r107 import assemble


class R107Tests(unittest.TestCase):
    def test_sql_draft(self):
        answers = {
            'Rent Type': 'Scheduled rent changes (inserts table)',
            'Require Security Deposit': True, 'Security Deposit Amount': '$1234',
            'Party Responsible for Electric Plumbing and HVAC': 'Tenant',
            'Is a Multi-Tenant Property': True,
            'Include Option to Extend Term': True,
            'Extension Term Rent Type': 'Market Rental Rate',
            'Include Guaranty Agreement': True,
            'Lessors': [{'Lessor Name': 'Test Company', 'Lessor Type': 'Entity',
                         'Signers for Lessor Entity': [{'Signer for Lessor Entity': 'Taylor Example'}]},
                        {'Lessor Name': 'Other Owner', 'Lessor Type': 'Individual'}],
            'Guarantors': [{'Guarantor Name': 'First'}, {'Guarantor Name': 'Second'}],
        }
        bundle = {'transaction': {'revisionId': 'test'}, 'answers': answers}
        text, report = assemble(bundle)
        self.assertIn('$1234', text)
        self.assertEqual(text.count('| Year |'), 1)
        self.assertIn('GUARANTY AGREEMENT', text)
        self.assertIn('Taylor Example', text)
        self.assertIn('Other Owner', text)
        self.assertIn('First', text)
        self.assertIn('Second', text)
        self.assertIn('leaseforms.maintenance.systems-tenant-multi@1', report['included'])
        self.assertNotIn('«', text)
        self.assertNotIn('»', text)
        self.assertTrue(report['releaseIssues'])

    def test_omissions(self):
        text, report = assemble({'transaction': {'revisionId': 'test'}, 'answers': {
            'Require Security Deposit': False, 'Include Guaranty Agreement': False, 'Rent Type': 'Annual'}})
        self.assertNotIn('SECURITY DEPOSIT.', text)
        self.assertNotIn('GUARANTY AGREEMENT', text)
        self.assertIn('Annual rent has no approved wording', report['releaseIssues'])

    def test_expense_formulas(self):
        answers = {
            "Include Tenant Proportionate Share of Expenses": True,
            "Lessee's Initial Proportionate Share": "10%",
            "Property has Common Area Maintenance": True,
            "Party Responsible for Common Area Maintenance": "Tenant",
            "Responsibility for Real Estate Taxes": "All Paid by Tenant",
            "Responsibility for Property Insurance": "All Paid by Tenant",
        }
        plan = dict(kind="modified", tax="stop", insurance="stop", cam="base", share="yes",
                    taxYear="", insuranceYear="", camYear="2026", amount="40000", unit="USD / year")
        text, report = assemble({"transaction": {"revisionId": "example"}, "answers": answers,
                                 "intake": {"expenseHistory": [{"manual": [], "plan": plan}]}})
        self.assertEqual(text.count("C. Administration of Expense Stops"), 1)
        self.assertIn("$40,000 for the Leased Premises", text)
        self.assertIn("Real Estate Taxes and Property Insurance", text)
        self.assertIn("calendar year 2026", text)
        self.assertIn("Use of Common Area.", text)
        self.assertIn("five percent (5%)", text)
        self.assertIn("If any special assessment", text)
        self.assertNotIn("All such premiums shall be prorated", text)
        self.assertNotIn("All such payments shall be prorated", text)
        self.assertFalse(any("rent.additional-" in v for v in report["included"]))
        self.assertEqual(sum("leaseforms.expenses." in v for v in report["included"]), 3)

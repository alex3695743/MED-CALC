import unittest

from calculators.cardiology.score2.validation import prepare
from .fixtures import BASE, DM


class ValidationTests(unittest.TestCase):
    def test_age(self):
        for data, ages, expected in [(BASE, (39, 40, 69, 70, 89, 90),
                                      (None, 'SCORE2', 'SCORE2', 'SCORE2-OP', 'SCORE2-OP', None)),
                                     (dict(DM, age_at_diagnosis=35), (39, 40, 69, 70, 89),
                                      (None, 'SCORE2-Diabetes', 'SCORE2-Diabetes', None, None))]:
            for age, model in zip(ages, expected):
                with self.subTest(age=age, model=model):
                    status, result = prepare(dict(data, age=age))
                    self.assertEqual(status, 200 if model else 422)
                    self.assertEqual(result.get('candidate_model'), model)

    def test_invalid_inputs(self):
        for key, value in [('age', True), ('sex', []), ('country', 'US'), ('country', []),
                           ('diabetes', 'type1'), ('smoker', 1), ('sbp_mmhg', 0),
                           ('total_cholesterol', 50), ('hdl_cholesterol', 221),
                           ('egfr', 0), ('hba1c', float('nan')), ('hba1c_unit', 'mg/dL'),
                           ('age_at_diagnosis', 56), ('region', 'low'), ('model', 'SCORE2'),
                           ('egfr', 10**400), ('ascvd', 'false'), ('egfr', float('inf'))]:
            with self.subTest(field=key, value=value):
                self.assertEqual(prepare({**DM, key: value})[0], 422)
        self.assertEqual(prepare(dict(BASE, egfr=55))[0], 422)
        for key in DM.keys() - BASE.keys() - {'severe_target_organ_damage'}:
            with self.subTest(missing=key):
                self.assertEqual(prepare({k:v for k,v in DM.items() if k != key})[0], 422)

    def test_eligibility(self):
        for data in (BASE, DM, dict(BASE, age=70)):
            self.assertEqual(prepare(data)[1]['eligibility'], 'eligible')
            for field in ('ascvd', 'familial_hypercholesterolemia'):
                incomplete = data.copy()
                del incomplete[field]
                self.assertEqual(prepare(incomplete)[1]['pending'], [field])
        for data in (dict(BASE, ascvd=True), dict(BASE, lipid_lowering_therapy=True),
                     dict(BASE, chronic_kidney_disease=True), dict(DM, egfr=44.99),
                     dict(DM, severe_target_organ_damage=True)):
            with self.subTest(case=data):
                result = prepare(data)[1]
                self.assertEqual(result['eligibility'], 'excluded')
                self.assertIsNone(result['predictors'])
        self.assertEqual(prepare(dict(DM, egfr=45))[1]['eligibility'], 'eligible')
        self.assertEqual(prepare(dict(DM, egfr_source='CKD-EPI 2021'))[1]['eligibility'], 'pending')

    def test_units(self):
        n = prepare(dict(DM, hba1c_unit='%', hba1c=7))[1]['normalized_inputs']
        self.assertAlmostEqual(n['hba1c'], 52.995, places=2)
        self.assertAlmostEqual(n['non_hdl_mmol_l'], 170/38.67)
        self.assertAlmostEqual(n['hdl_cholesterol'], 50/38.67)
        self.assertEqual(prepare(n | {'non_hdl_mmol_l': 0})[0], 422)
        del n['non_hdl_mmol_l']
        self.assertEqual(prepare(n)[1]['normalized_inputs']['total_cholesterol'], 220/38.67)

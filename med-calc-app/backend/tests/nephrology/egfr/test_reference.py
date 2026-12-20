import unittest
import json
from decimal import Decimal

from tests.common.reporting import OBSERVATIONS
from .fixtures import TESTS, actual_value
from .reference import calculate


class ReferenceTests(unittest.TestCase):
    def test_nkf_observed_outputs(self):
        observed = json.loads((TESTS / 'evidence/nkf-observed.json').read_text(encoding='utf-8'))
        outputs = {'creatinine': 'result_1', 'combined': 'result_2', 'cystatin': 'result_3'}
        for anchor in observed['cases']:
            for method, field in outputs.items():
                case = {'method': method, 'age': anchor['age'], 'sex': anchor['sex'][0],
                        'creatinine_mg_dl': anchor['cr'] if method != 'cystatin' else None,
                        'cystatin_mg_l': anchor['cy'] if method != 'creatinine' else None}
                external = Decimal(anchor['observed'][field])
                reference = calculate(method, case['age'], case['sex'], case['creatinine_mg_dl'], case['cystatin_mg_l'])
                actual = actual_value(case)
                OBSERVATIONS.append({'kind': 'nkf', 'id': anchor['id'], 'method': method,
                                     'observed': str(external), 'reference': str(reference), 'actual': actual,
                                     'difference': abs(actual - float(external)), 'tolerance': 0.50000001,
                                     'source_ids': ['NKF-CALCULATOR'], 'evidence': 'tests/nephrology/egfr/evidence/' + anchor['id'] + '.png'})
                with self.subTest(anchor=anchor['id'], method=method):
                    self.assertLessEqual(abs(reference - external), Decimal('0.5'))
                    self.assertLessEqual(abs(actual - float(external)), 0.50000001)

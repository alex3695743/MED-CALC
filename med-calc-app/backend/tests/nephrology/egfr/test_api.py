from tests.common.api_client import ApiTestCase
from decimal import Decimal

from tests.common.reporting import OBSERVATIONS
from .fixtures import CASES, EGFR_URL, tolerance
from .reference import calculate, category


class ApiTests(ApiTestCase):
    async def test_frozen_cases_through_api(self):
        for case in CASES:
            payload = {'age': case['age'], 'sex': case['sex'], 'method': case['method']}
            for marker in ['creatinine_mg_dl', 'cystatin_mg_l']:
                if case[marker] is not None:
                    payload[marker] = float(case[marker])
            with self.subTest(case=case['id']):
                response = await self.client.post(EGFR_URL, json=payload)
                self.assertEqual(response.status_code, 200, response.text)
                result = response.json()
                self.assertIsNone(result['kdigo'])
                trace = result['trace']
                self.assertEqual(trace['calculator_id'], 'N1-eGFR-CKD-EPI')
                self.assertEqual(trace['inputs'], payload)
                self.assertEqual(trace['normalized_inputs'], payload)
                self.assertEqual(trace['conversions'], [])
                self.assertEqual(trace['equation']['name'], result['equation'])
                self.assertEqual(trace['equation']['version'], '2012' if case['method'] == 'cystatin' else '2021')
                self.assertEqual(trace['output_unit'], result['unit'])
                self.assertEqual(set(trace['comparison_equations']), {'creatinine', 'cystatin'} if case['method'] == 'combined' else set())
                expected = float(case['expected_value'])
                self.assertLessEqual(abs(result['value'] - expected), tolerance(expected))
                self.assertEqual(result['category'], case['expected_category'])
                self.assertEqual(result['unit'], 'mL/min/1.73 m²')
                equations = {'creatinine': 'CKD-EPI 2021 eGFRcr', 'cystatin': 'CKD-EPI 2012 eGFRcys', 'combined': 'CKD-EPI 2021 eGFRcr-cys'}
                self.assertEqual(result['equation'], equations[case['method']])
                if case['creatinine_mg_dl'] is not None:
                    # La misma entrada física en SI debe conservar resultado, categoría y avisos.
                    si_payload = {key: value for key, value in payload.items() if key != 'creatinine_mg_dl'}
                    si_value = float(Decimal(case['creatinine_mg_dl']) * Decimal('88.4'))
                    si_payload['creatinine_umol_l'] = si_value
                    si_response = await self.client.post(EGFR_URL, json=si_payload)
                    self.assertEqual(si_response.status_code, 200, si_response.text)
                    si_result = si_response.json()
                    si_trace = si_result['trace']
                    self.assertEqual(si_trace['inputs'], si_payload)
                    self.assertEqual(si_trace['input_units']['creatinine_umol_l'], 'µmol/L')
                    self.assertNotIn('creatinine_umol_l', si_trace['normalized_inputs'])
                    self.assertAlmostEqual(si_trace['normalized_inputs']['creatinine_mg_dl'], float(case['creatinine_mg_dl']), places=12)
                    self.assertEqual(si_trace['normalized_units']['creatinine_mg_dl'], 'mg/dL')
                    self.assertEqual(si_trace['conversions'], [{
                        'field': 'creatinine', 'input_value': si_value, 'input_unit': 'µmol/L',
                        'output_value': si_trace['normalized_inputs']['creatinine_mg_dl'],
                        'output_unit': 'mg/dL', 'divisor': 88.4,
                    }])
                    self.assertLessEqual(abs(si_result['value'] - expected), tolerance(expected))
                    self.assertEqual(si_result['category'], result['category'])
                    self.assertEqual(si_result['equation'], result['equation'])
                    self.assertEqual(si_result['unit'], result['unit'])
                    self.assertEqual([w['field'] for w in si_result['warnings']],
                                     ['creatinine_umol_l' if w['field'] == 'creatinine_mg_dl' else w['field'] for w in result['warnings']])
                    for name, comparison in result['comparisons'].items():
                        self.assertEqual(si_result['comparisons'][name]['category'], comparison['category'])
                        self.assertLessEqual(abs(si_result['comparisons'][name]['value'] - comparison['value']), tolerance(comparison['value']))
                    if result['discrepancy'] is not None:
                        self.assertEqual(si_result['discrepancy']['detected'], result['discrepancy']['detected'])
                        self.assertEqual(si_result['discrepancy']['different_categories'], result['discrepancy']['different_categories'])
                    OBSERVATIONS.append({'kind': 'conversion', 'id': case['id'], 'method': case['method'],
                                         'creatinine_umol_l': si_value, 'expected': case['expected_value'],
                                         'actual': si_result['value'], 'difference': abs(si_result['value'] - expected),
                                         'tolerance': tolerance(expected), 'source_ids': ['NIDDK-ADULTS']})
                if case['method'] == 'combined':
                    self.assertEqual(set(result['comparisons']), {'creatinine', 'cystatin'})
                    for method in ['creatinine', 'cystatin']:
                        reference = calculate(method, case['age'], case['sex'],
                                              case['creatinine_mg_dl'] if method == 'creatinine' else None,
                                              case['cystatin_mg_l'] if method == 'cystatin' else None)
                        comparison = result['comparisons'][method]
                        self.assertEqual(comparison['equation'], equations[method])
                        self.assertLessEqual(abs(comparison['value'] - float(reference)), tolerance(float(reference)))
                        self.assertEqual(comparison['category'], category(reference))
                    cr, cy = result['comparisons']['creatinine'], result['comparisons']['cystatin']
                    discrepancy = result['discrepancy']
                    difference = abs(cr['value'] - cy['value'])
                    different_categories = cr['category'] != cy['category']
                    self.assertEqual(discrepancy['absolute_difference'], difference)
                    self.assertEqual(discrepancy['threshold'], 25)
                    self.assertEqual(discrepancy['different_categories'], different_categories)
                    detected = difference >= 25 or different_categories
                    self.assertEqual(discrepancy['detected'], detected)
                    self.assertEqual(bool(discrepancy['message']), detected)
                else:
                    self.assertEqual(result['comparisons'], {})
                    self.assertIsNone(result['discrepancy'])

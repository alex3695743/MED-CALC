import json
import subprocess
import sys
import tempfile
from pathlib import Path
from math import exp, log

from stage_android import stage
from tests.common.api_client import ApiTestCase
from tests.common.reporting import OBSERVATIONS
from .fixtures import BASE, DM
from .test_coefficients import check_table


def references():
    yield 'memory', BASE, 4.576, 3
    yield 'memory', dict(BASE, smoker=True), 7.475, 3
    yield 'memory', DM, 7.960, 3
    common = dict(cholesterol_unit='mmol/L', total_cholesterol=5.5, hdl_cholesterol=1.3)
    for country, values in [('ES', (5.9, 4.2)), ('RO', (14.0, 13.7))]:
        for sex, expected in zip('MF', values):
            yield 'ehab309', dict(BASE, **common, age=50, sex=sex, smoker=True, country=country), expected, 1
    for diagnosis, hb, egfr, values in [
        (60, 50, 90, [8.4, 6.1, 11., 7.6, 12.5, 11.1, 20.3, 20.6]),
        (50, 70, 60, [12.9, 9.8, 17.2, 12.7, 21., 20.4, 31.2, 34.]),
    ]:
        for i, expected in enumerate(values):
            case = dict(DM, **common, age=60, sex='MF'[i % 2], country=('ES','DE','PL','RO')[i//2],
                        age_at_diagnosis=diagnosis, hba1c=hb, egfr=egfr)
            yield 'ehad260', case, expected, 1


def older_cases():
    for age in (70, 75, 89):
        for country in ('ES', 'DE', 'PL', 'RO'):
            for sex in 'MF':
                for smoker in (False, True):
                    yield dict(BASE, age=age, sex=sex, smoker=smoker, country=country)


class CalculationTests(ApiTestCase):
    async def test_published_and_memory(self):
        for source, case, expected, digits in references():
            with self.subTest(source=source, case=case):
                web = await self.client.post('/api/score2', json=case)
                self.assertEqual(web.status_code, 200)
                result = web.json()
                actual = result['risk_percent']
                OBSERVATIONS.append(dict(kind=source, inputs=case, expected=expected,
                                         actual=actual, decimals=digits, difference=abs(actual-expected)))
                self.assertEqual(round(actual, digits), expected)
                self.assertEqual(result['display_percent'], round(actual, 1))
                trace = result['trace']
                self.assertEqual(trace['inputs'], case)
                self.assertEqual(trace['calibrated_percent'], actual)
                self.assertAlmostEqual(sum(x['contribution'] for x in trace['terms'].values()),
                                       trace['linear_predictor'], places=13)
                self.assertTrue(trace['application']['revision']['source_sha256'])
                if source == 'memory':
                    expected_levels = ['moderate'] if case == DM else [
                        'high' if case['smoker'] else 'low_to_moderate', 'moderate']
                    self.assertEqual([x['level'] for x in result['categories']], expected_levels)

    async def test_op_supplement(self):
        # El método (tabla 2) remite a la tabla 1. Verificamos por separado los
        # factores incompatibles usados en la última línea de los ejemplos.
        for sex, lp, raw, factors, example_factors, published in [
            ('M', .3298, 29.7, (-.34, 1.19), (-.61, .89), 19.3),
            ('F', .5029, 24.4, (-.52, 1.01), (-.85, .82), 14.0),
        ]:
            with self.subTest(sex=sex):
                case = dict(BASE, age=75, sex=sex, smoker=True, cholesterol_unit='mmol/L',
                            total_cholesterol=5.5, hdl_cholesterol=1.3)
                result = (await self.client.post('/api/score2', json=case)).json()
                trace = result['trace']
                self.assertEqual(round(trace['linear_predictor'], 4), lp)
                self.assertEqual(round(trace['uncalibrated_percent'], 1), raw)
                self.assertEqual((trace['scale1'], trace['scale2']), factors)
                log_hazard = log(-log(1 - trace['uncalibrated_percent']/100))
                def recalibrate(pair):
                    return 100 * (1 - exp(-exp(pair[0] + pair[1] * log_hazard)))
                self.assertAlmostEqual(result['risk_percent'], recalibrate(factors), places=11)
                self.assertEqual(round(recalibrate(example_factors), 1), published)
                self.assertNotEqual(result['display_percent'], published)
                self.assertIn('conflict', trace['calibration_status'])
                OBSERVATIONS.append(dict(kind='ehab312_calibration_conflict', inputs=case,
                                         uncalibrated=trace['uncalibrated_percent'], expected_raw=raw,
                                         method_percent=result['risk_percent'], example_percent=published,
                                         example_replayed=recalibrate(example_factors)))

    async def test_op_alternative_formula(self):
        for case in older_cases():
            with self.subTest(case=case):
                result = (await self.client.post('/api/score2', json=case)).json()
                self.assertEqual(result['model'], 'SCORE2-OP')
                self.assertAlmostEqual(result['risk_percent'], check_table(case), places=11)
                self.assertEqual(result['trace']['offset'], .0929 if case['sex']=='M' else .229)
                self.assertEqual(result['clinical_signoff'], 'pending')

    async def test_no_result_on_invalid_or_incomplete(self):
        incomplete = BASE.copy()
        del incomplete['ascvd']
        for case in (incomplete, dict(incomplete, lipid_lowering_therapy=True), dict(BASE, age=90),
                     dict(BASE, sbp_mmhg=1e300), dict(DM, age=70), dict(DM, egfr=0),
                     dict(DM, egfr_source='invalid'), dict(BASE, country='XX')):
            with self.subTest(case=case):
                web = await self.client.post('/api/score2', json=case)
                self.assertEqual(web.status_code, 422)
                self.assertNotIn('risk_percent', web.json())

    async def test_review_warnings_do_not_block_calculation(self):
        for case, expected in [
            (BASE, []),
            (dict(BASE, sbp_mmhg=100, total_cholesterol=387, hdl_cholesterol=19), []),
            (dict(BASE, sbp_mmhg=201, total_cholesterol=388, hdl_cholesterol=18),
             [('sbp_mmhg', 'mmHg', 100, 200), ('total_cholesterol', 'mg/dL', 58, 387),
              ('hdl_cholesterol', 'mg/dL', 19, 175)]),
            (dict(DM, cholesterol_unit='mmol/L', total_cholesterol=5.5, hdl_cholesterol=0.4,
                  egfr=14, hba1c=0.9),
             [('hdl_cholesterol', 'mmol/L', 0.5, 4.5), ('hba1c', 'mmol/mol', 1, 200),
              ('egfr', 'mL/min/1,73 m²', 15, 200)]),
            (dict(DM, hba1c_unit='%', hba1c=21.1), [('hba1c', '%', 2, 21)]),
        ]:
            with self.subTest(case=case):
                web = await self.client.post('/api/score2', json=case)
                self.assertEqual(web.status_code, 200)
                result = web.json()
                self.assertEqual(result['input_warnings'],
                                 [dict(field=f, unit=u, lower=lo, upper=hi) for f, u, lo, hi in expected])
                self.assertEqual(result['trace']['inputs'], case)

    async def test_android_staged_calculation(self):
        cases = [case for _,case,_,_ in references()] + list(older_cases())
        cases.extend(dict(BASE, age=75, sex=sex, smoker=True, cholesterol_unit='mmol/L',
                          total_cholesterol=5.5, hdl_cholesterol=1.3) for sex in 'MF')
        cases.extend([{}, dict(BASE, ascvd=True), dict(DM, egfr_source='unknown')])
        cases.extend([dict(BASE, sbp_mmhg=201), dict(DM, hba1c_unit='%', hba1c=21.1, egfr=14)])
        code = """
import sys, json
sys.path.insert(0, sys.argv[1])
from android_bridge import calculate_score2
from medcalc_snapshot import METADATA
for data in json.load(sys.stdin):
    print(calculate_score2(json.dumps(data), METADATA))
"""
        with tempfile.TemporaryDirectory() as folder:
            stage(Path(folder))
            output = subprocess.check_output([sys.executable, '-I', '-S', '-c', code, folder],
                                             input=json.dumps(cases), text=True)
        for case, line in zip(cases, output.splitlines(), strict=True):
            with self.subTest(case=case):
                web = await self.client.post('/api/score2', json=case)
                android = json.loads(line)
                expected = web.json()
                if web.status_code == 200:
                    expected['trace'].pop('calculated_at_utc')
                    android['data']['trace'].pop('calculated_at_utc')
                self.assertEqual(android, dict(status=web.status_code, data=expected))

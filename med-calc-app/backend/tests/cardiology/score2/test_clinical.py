"""Reclasificación y avisos, incluidos los límites y la ejecución sin FastAPI."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile

from stage_android import stage
from tests.common.api_client import ApiTestCase
from .fixtures import BASE, DM
from .test_coefficients import check_table


class ClinicalTests(ApiTestCase):
    async def test_thresholds(self):
        si = dict(BASE, cholesterol_unit='mmol/L', hdl_cholesterol=1.3)
        for data, codes in [
            (dict(BASE, sbp_mmhg=179.99), []),
            (dict(BASE, sbp_mmhg=180), ['sbp']),
            (dict(BASE, total_cholesterol=310), []),
            (dict(BASE, total_cholesterol=310.01), ['total_cholesterol']),
            (dict(si, total_cholesterol=8), []),
            (dict(si, total_cholesterol=8.001), ['total_cholesterol']),
            (dict(DM, egfr=60), []),
            (dict(DM, egfr=59.99), ['egfr_45_59']),
            (dict(DM, egfr=45), ['egfr_45_59']),
            (dict(DM, egfr=50, sbp_mmhg=180, total_cholesterol=311),
             ['sbp', 'total_cholesterol', 'egfr_45_59']),
        ]:
            with self.subTest(data=data):
                response = await self.client.post('/api/score2', json=data)
                self.assertEqual(response.status_code, 200)
                result = response.json()
                assessment = result['clinical_assessment']
                self.assertEqual([r['code'] for r in assessment['reasons']], codes)
                self.assertAlmostEqual(result['risk_percent'], check_table(data), places=11)
                self.assertEqual(assessment['model_level'], result['categories'][-1]['level'])
                if codes:
                    self.assertIn(assessment['level'], ['high', 'very_high'])
                else:
                    self.assertFalse(assessment['reclassified'])

    async def test_floor_never_lowers_risk(self):
        for case, before, after in [
            (dict(BASE, sbp_mmhg=185), 'moderate', 'high'),
            (dict(BASE, age=80, country='RO', sbp_mmhg=185, smoker=True), 'very_high', 'very_high'),
            (dict(DM, age=50, egfr=55), 'moderate', 'high'),
        ]:
            with self.subTest(case=case):
                result = (await self.client.post('/api/score2', json=case)).json()
                a = result['clinical_assessment']
                self.assertEqual((a['model_level'], a['level']), (before, after))
                self.assertEqual(a['reclassified'], before != after)

    async def test_informational_results(self):
        for data, category, reason in [
            (dict(DM, egfr=44.99, sbp_mmhg=184), 'very_high', 'egfr_below_45'),
            (dict(DM, severe_target_organ_damage=True), 'very_high', 'severe_target_organ_damage'),
            (dict(DM, egfr=43, egfr_source='unknown'), 'very_high', 'egfr_source_review'),
            (dict(DM, egfr_source='CKD-EPI 2021'), None, 'egfr_source_review'),
            (dict(BASE, sbp_mmhg=190, lipid_lowering_therapy=True), 'high', 'sbp'),
            (dict(BASE, lipid_lowering_therapy=True), None, 'lipid_lowering_therapy'),
            (dict(BASE, chronic_kidney_disease=True), None, 'chronic_kidney_disease'),
            (dict(BASE, familial_hypercholesterolemia=True), 'high', 'familial_hypercholesterolemia'),
            (dict(BASE, ascvd=True), 'very_high', 'ascvd'),
            (dict(BASE, age=75, ascvd=True, lipid_lowering_therapy=True), 'very_high', 'ascvd'),
        ]:
            with self.subTest(data=data):
                response = await self.client.post('/api/score2', json=data)
                self.assertEqual(response.status_code, 200)
                result = response.json()
                a = result['clinical_assessment']
                self.assertTrue(result['applicability']['informational_only'])
                self.assertIn('informativo', result['warnings'][0])
                self.assertTrue(result['trace']['terms'])
                self.assertEqual(result['trace']['applicability'], result['applicability'])
                self.assertEqual(a['level'], category)
                self.assertEqual(a['minimum_only'], category == 'high')
                self.assertIn(reason, [r['code'] for r in a['reasons']])
                self.assertEqual(result['trace']['calibrated_percent'], result['risk_percent'])
                if data == dict(BASE, ascvd=True):
                    self.assertEqual(result['display_percent'], 4.6)
                    self.assertEqual(a['model_level'], 'moderate')

    async def test_android_clinical_parity(self):
        cases = [dict(BASE, sbp_mmhg=185), dict(BASE, age=75, total_cholesterol=311),
                 dict(DM, egfr=55), dict(DM, egfr=44), dict(BASE, lipid_lowering_therapy=True),
                 dict(BASE, age=75, ascvd=True), dict(DM, egfr_source='CKD-EPI 2021')]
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
            lines = subprocess.check_output([sys.executable, '-I', '-S', '-c', code, folder],
                                            input=json.dumps(cases), text=True).splitlines()
        for case, line in zip(cases, lines, strict=True):
            with self.subTest(case=case):
                web = await self.client.post('/api/score2', json=case)
                android = json.loads(line)
                self.assertEqual(android['status'], web.status_code)
                self.assertEqual(android['data'].get('clinical_assessment'),
                                 web.json().get('clinical_assessment'))
                self.assertEqual(android['data'].get('risk_percent'), web.json().get('risk_percent'))

                self.assertEqual(android['data']['applicability'], web.json()['applicability'])
                self.assertEqual(android['data']['warnings'], web.json()['warnings'])
                self.assertEqual(android['data']['trace']['terms'], web.json()['trace']['terms'])

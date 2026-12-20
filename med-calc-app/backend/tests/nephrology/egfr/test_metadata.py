from tests.common.api_client import ApiTestCase
import hashlib
import json
from unittest.mock import patch

from metadata import code_revision
from tests.common.integrity import ROOT
from .fixtures import EGFR_URL


class MetadataTests(ApiTestCase):
    async def test_metadata_and_trace_replay(self):
        # La misma instantánea de versión identifica los metadatos y las respuestas del proceso.
        response = await self.client.get('/api/metadata')
        self.assertEqual(response.status_code, 200, response.text)
        metadata = response.json()
        self.assertEqual(metadata['calculator_id'], 'N1-eGFR-CKD-EPI')
        package = json.loads((ROOT.parent / 'frontend/package.json').read_text(encoding='utf-8'))
        self.assertEqual(metadata['application']['version'], package['version'])
        self.assertRegex(metadata['application']['revision']['source_sha256'], r'^[0-9a-f]{64}$')
        self.assertEqual(set(metadata['equations']), {'creatinine', 'cystatin', 'combined'})
        self.assertTrue(metadata['changelog'])
        reference_ids = {item['id'] for item in metadata['references']}
        for equation in metadata['equations'].values():
            self.assertTrue(set(equation['reference_ids']) <= reference_ids)
            self.assertTrue(equation['expression_latex'].startswith(r'\mathrm{eGFR} = '))
            self.assertEqual(equation['output_unit'], 'mL/min/1.73 m²')
            self.assertTrue(equation['notes'])
        for method, expected in {
            'creatinine': {'age': 'años', 'Scr': 'mg/dL'},
            'cystatin': {'age': 'años', 'Scys': 'mg/L'},
            'combined': {'age': 'años', 'Scr': 'mg/dL', 'Scys': 'mg/L'},
        }.items():
            self.assertEqual({item['symbol']: item['unit'] for item in metadata['equations'][method]['variables']}, expected)
        sheet = ROOT.parent.parent / metadata['sheet']['source_file']
        self.assertEqual(hashlib.sha256(sheet.read_bytes()).hexdigest(), metadata['sheet']['sha256'])
        for method, fields in [
            ('creatinine', {'creatinine_umol_l': 106.08}),
            ('cystatin', {'cystatin_mg_l': 0.9}),
            ('combined', {'creatinine_mg_dl': 1.2, 'cystatin_mg_l': 0.9}),
        ]:
            with self.subTest(trace_replay=method):
                payload = {'age': 62, 'sex': 'F', 'method': method, **fields, 'acr_mg_g': 80}
                result = (await self.client.post(EGFR_URL, json=payload)).json()
                trace = result['trace']
                self.assertEqual(trace['inputs'], payload)
                self.assertEqual(trace['application'], metadata['application'])
                self.assertEqual(trace['sheet'], metadata['sheet'])
                self.assertEqual(trace['equation'], metadata['equations'][method])
                for name, equation in trace['comparison_equations'].items():
                    self.assertEqual(equation, metadata['equations'][name])
                self.assertTrue(trace['calculated_at_utc'].endswith('+00:00'))
                self.assertEqual(trace['normalized_inputs']['acr_mg_g'], 80)
                self.assertEqual(trace['input_units']['acr_mg_g'], 'mg/g')
                for inputs in [trace['inputs'], trace['normalized_inputs']]:
                    replay = (await self.client.post(EGFR_URL, json=inputs)).json()
                    self.assertEqual(replay['value'], result['value'])
                    self.assertEqual(replay['category'], result['category'])
                    self.assertEqual(replay['kdigo'], result['kdigo'])
        # Git es opcional; sin él se conserva la huella real, sin inventar un commit.
        with patch('metadata.subprocess.check_output', side_effect=FileNotFoundError):
            revision = code_revision()
        self.assertIsNone(revision.git_commit)
        self.assertIsNone(revision.git_dirty)
        self.assertEqual(revision.source_sha256, metadata['application']['revision']['source_sha256'])

from tests.common.api_client import ApiTestCase
import json

from android_bridge import calculate as calculate_on_android
from .fixtures import CASES, EGFR_URL


class AndroidTests(ApiTestCase):
    async def test_android_bridge_matches_http(self):
        response = await self.client.get('/api/metadata')
        metadata = response.json()
        fields = ('age', 'sex', 'method', 'creatinine_mg_dl', 'cystatin_mg_l')
        inputs = [{field: case[field] for field in fields} for case in CASES]
        for data in inputs:
            for field in ('creatinine_mg_dl', 'cystatin_mg_l'):
                if data[field] is not None:
                    data[field] = float(data[field])

        valid = {'age': 62, 'sex': 'F', 'method': 'creatinine', 'creatinine_mg_dl': 1.2}
        inputs += [
            {'age': 62, 'sex': 'F', 'method': 'combined', 'creatinine_umol_l': 106.08,
             'cystatin_mg_l': 0.2, 'acr_mg_g': 80},
            {**valid, 'age': True},
            {**valid, 'creatinine_umol_l': 88.4},
            {**valid, 'creatinine_mg_dl': 1e308},
            {**valid, 'method': 'combined', 'acr_mg_g': -1},
            {**valid, 'unknown': 1},
        ]
        for data in inputs:
            body = json.dumps(data)
            with self.subTest(data=data):
                web = await self.client.post(EGFR_URL, content=body, headers={'Content-Type': 'application/json'})
                android = json.loads(calculate_on_android(body, metadata))
                self.assertEqual(android['status'], web.status_code)
                expected = web.json()
                if web.status_code == 200:
                    expected['trace'].pop('calculated_at_utc')
                    android['data']['trace'].pop('calculated_at_utc')
                self.assertEqual(android['data'], expected)

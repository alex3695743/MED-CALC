import json
import subprocess
import sys
import tempfile
from pathlib import Path

from android_bridge import validate_score2
from stage_android import stage
from tests.common.api_client import ApiTestCase
from .fixtures import BASE, DM


class AndroidTests(ApiTestCase):
    async def test_parity(self):
        for body in [json.dumps(d) for d in (BASE, DM, dict(BASE, age=70), {}, None)] + ['{']:
            with self.subTest(body=body):
                web = await self.client.post('/api/score2/validate', content=body,
                                             headers={'Content-Type': 'application/json'})
                self.assertEqual(json.loads(validate_score2(body)),
                                 {'status': web.status_code, 'data': web.json()})
                self.assertNotIn('risk', web.json())
        response = await self.client.get('/api/score2/metadata')
        self.assertEqual(len(response.json()['countries']), 56)

    def test_staged_without_web_dependencies(self):
        with tempfile.TemporaryDirectory() as folder:
            stage(Path(folder))
            code = """
import sys, json
sys.path.insert(0, sys.argv[1])
from android_bridge import calculate, validate_score2
from medcalc_snapshot import METADATA
assert json.loads(calculate(json.dumps(dict(age=55, sex='M', method='creatinine',
                                           creatinine_mg_dl=1)), METADATA))['status'] == 200
print(validate_score2(sys.stdin.read()))
"""
            output = subprocess.check_output([sys.executable, '-I', '-S', '-c', code, folder],
                                             input=json.dumps(DM), text=True)
            self.assertEqual(json.loads(output), json.loads(validate_score2(json.dumps(DM))))

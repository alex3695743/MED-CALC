"""Casos de la tabla 3, contrastados con las tres referencias de la memoria."""

import json
from math import exp, log
from pathlib import Path

from tests.common.api_client import ApiTestCase
from tests.common.reporting import OBSERVATIONS

DATA = Path(__file__).parent / 'data'


class ExternalOpTests(ApiTestCase):
    async def test_external_references(self):
        fixture = json.loads((DATA / 'op-external.json').read_text(encoding='utf-8'))
        sources = json.loads((DATA / 'sources.json').read_text(encoding='utf-8'))['op_external']
        self.assertEqual(set(sources), {'CardioTeca', 'MDCalc', 'Mediately'})
        self.assertCountEqual([row['sex'] for row in fixture['cases']], ['M', 'F'])
        for row in fixture['cases']:
            sex = row['sex']
            inputs = dict(fixture['inputs'], sex=sex)
            response = await self.client.post('/api/score2', json=inputs)
            self.assertEqual(response.status_code, 200)
            result = response.json()
            self.assertEqual((result['model'], result['region']), ('SCORE2-OP', 'low'))
            self.assertEqual(result['categories'][0]['level'], 'very_high')
            trace = result['trace']
            for name, source in sources.items():
                with self.subTest(source=name, sex=sex):
                    if name == 'Mediately':
                        expected = source['percent'][sex]
                        actual = result['display_percent']
                        self.assertEqual(actual, expected)
                    else:
                        # Valores de referencia independientes de las tablas de producción.
                        a, b = source['scales'][sex]
                        self.assertEqual([trace['scale1'], trace['scale2']], [a, b])
                        self.assertAlmostEqual(trace['linear_predictor'], row['linear_predictor'], places=12)
                        raw = 1 - row['survival'] ** exp(row['linear_predictor'] - row['offset'])
                        expected = 100 * (1 - exp(-exp(a + b * log(-log(1 - raw)))))
                        actual = result['risk_percent']
                        self.assertAlmostEqual(actual, expected, places=11)
                        self.assertEqual(result['display_percent'], round(expected, 1))
                    OBSERVATIONS.append(dict(kind=source['method'], source=name, inputs=inputs,
                                             expected=expected, actual=actual, difference=abs(actual-expected)))

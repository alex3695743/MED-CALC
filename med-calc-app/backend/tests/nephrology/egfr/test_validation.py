from tests.common.api_client import ApiTestCase
import json

from .fixtures import EGFR_URL


class ValidationTests(ApiTestCase):
    async def test_warning_boundaries(self):
        # Avisos no bloqueantes en los límites operativos de revisión de entradas.
        warning_cases = []
        for method, field, boundaries in [
            ('creatinine', 'creatinine_mg_dl', [(0.199, True), (0.2, False), (0.201, False), (14.999, False), (15, False), (15.001, True)]),
            ('cystatin', 'cystatin_mg_l', [(0.299, True), (0.3, False), (0.301, False), (7.999, False), (8, False), (8.001, True)]),
            ('creatinine', 'creatinine_umol_l', [(17.5916, True), (17.68, False), (17.7684, False), (1325.9116, False), (1326, False), (1326.0884, True)]),
        ]:
            for value, warned in boundaries:
                warning_cases.append((method, {field: value}, [field] if warned else []))
        warning_cases.extend([
            ('combined', {'creatinine_mg_dl': 0.1, 'cystatin_mg_l': 0.1}, ['creatinine_mg_dl', 'cystatin_mg_l']),
            ('combined', {'creatinine_mg_dl': 0.2, 'cystatin_mg_l': 8}, []),
            ('combined', {'creatinine_mg_dl': 16, 'cystatin_mg_l': 0.9}, ['creatinine_mg_dl']),
        ])
        for method, fields, expected_fields in warning_cases:
            with self.subTest(method=method, fields=fields):
                response = await self.client.post(EGFR_URL, json={'age': 62, 'sex': 'F', 'method': method, **fields})
                self.assertEqual(response.status_code, 200, response.text)
                result = response.json()
                self.assertEqual([warning['field'] for warning in result['warnings']], expected_fields)
                self.assertGreater(result['value'], 0)
                for warning in result['warnings']:
                    unit = {'creatinine_mg_dl': 'mg/dL', 'creatinine_umol_l': 'µmol/L', 'cystatin_mg_l': 'mg/L'}[warning['field']]
                    self.assertIn(unit, warning['message'])

    async def test_invalid_json_types_and_numeric_extremes(self):
        valid = {'age': 62, 'sex': 'F', 'method': 'creatinine', 'creatinine_mg_dl': 1.2}
        changes = [{'age': 17}, {'age': 121}, {'age': 200}, {'age': None}, {'age': True}, {'age': 62.5}, {'age': '62'},
                   {'sex': 'X'}, {'method': 'unknown'},
                   {'creatinine_mg_dl': True}, {'creatinine_mg_dl': '1.2'},
                   {'creatinine_mg_dl': 'abc'}, {'creatinine_mg_dl': 0}, {'creatinine_mg_dl': -1},
                   {'creatinine_mg_dl': float('nan')}, {'creatinine_mg_dl': float('inf')},
                   {'creatinine_mg_dl': 1e308}, {'unit': 'µmol/L'}]
        changes.extend({'creatinine_umol_l': value} for value in [88.4, 0, -1, True, '88.4', float('nan'), float('inf')])
        changes.extend({'acr_mg_g': value} for value in [-1, -1e-300, True, '80', '', [], {}, float('nan'), float('inf')])
        payloads = [{**valid, **change} for change in changes]
        for missing in ['age', 'sex', 'creatinine_mg_dl']:
            payloads.append({name: value for name, value in valid.items() if name != missing})
        for fields in [
            {'method': 'cystatin'},
            {'method': 'cystatin', 'cystatin_mg_l': 0},
            {'method': 'cystatin', 'cystatin_mg_l': 0.9, 'creatinine_mg_dl': 1.2},
            {'method': 'combined', 'cystatin_mg_l': 0.9},
            {'method': 'combined', 'creatinine_mg_dl': 1.2},
            {'method': 'combined', 'creatinine_mg_dl': 1.2, 'cystatin_mg_l': -0.9},
            {'method': 'cystatin', 'creatinine_umol_l': 88.4, 'cystatin_mg_l': 0.9},
            {'method': 'creatinine', 'creatinine_umol_l': 0},
            {'method': 'creatinine', 'creatinine_umol_l': -1},
            {'method': 'creatinine', 'creatinine_umol_l': True},
            {'method': 'creatinine', 'creatinine_umol_l': '88.4'},
            {'method': 'creatinine', 'creatinine_umol_l': 1e308},
            {'method': 'creatinine', 'creatinine_umol_l': 5e-324},
        ]:
            payloads.append({'age': 62, 'sex': 'F', **fields})
        for payload in payloads:
            with self.subTest(payload=payload):
                response = await self.client.post(EGFR_URL, content=json.dumps(payload), headers={'Content-Type': 'application/json'})
                self.assertEqual(response.status_code, 422, response.text)
                self.assertNotIn('value', response.json())
                self.assertIsInstance(response.json()['detail'], str)
        for body in ['{', '[]', 'null']:
            with self.subTest(body=body):
                response = await self.client.post(EGFR_URL, content=body, headers={'Content-Type': 'application/json'})
                self.assertEqual(response.status_code, 422, response.text)
        for age in [18, 120]:
            with self.subTest(age=age):
                response = await self.client.post(EGFR_URL, json={**valid, 'age': age})
                self.assertEqual(response.status_code, 200, response.text)

        # Errores específicos incluso si se accede a la API sin pasar por la web.
        for change, field, fragment in [
            ({'age': 121}, 'age', '18 a 120'),
            ({'sex': 'X'}, 'sex', 'sexo'),
            ({'method': 'unknown'}, 'method', 'método'),
            ({'creatinine_mg_dl': 'abc'}, 'creatinine_mg_dl', 'creatinina válida en mg/dL'),
            ({'creatinine_mg_dl': None}, 'creatinine_mg_dl', 'creatinina válida en mg/dL'),
            ({'method': 'combined', 'cystatin_mg_l': 0}, 'cystatin_mg_l', 'cistatina C válida en mg/L'),
            ({'method': 'combined'}, 'cystatin_mg_l', 'cistatina C válida en mg/L'),
            ({'cystatin_mg_l': 1}, 'cystatin_mg_l', 'método seleccionado'),
            ({'acr_mg_g': -1}, 'acr_mg_g', 'CAC válido en mg/g'),
        ]:
            with self.subTest(change=change):
                response = await self.client.post(EGFR_URL, json={**valid, **change})
                self.assertEqual(response.status_code, 422, response.text)
                self.assertIn(fragment, response.json()['errors'][field])

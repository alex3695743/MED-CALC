import unittest
from math import exp, log, prod

from calculators.cardiology.score2.coefficients import MODELS
from calculators.cardiology.score2.validation import prepare
from .fixtures import BASE, DM


def check_table(data):
    # Reconstrucción de referencia solo en pruebas. Se contrasta con la implementación de producción.
    prepared = prepare(data)[1]
    model = MODELS[prepared['candidate_model']]
    terms = prepared['predictors']
    i = ('M', 'F').index(data['sex'])
    lp = sum(pair[i] * prod(terms[x] for x in key.split('*')) for key, pair in model['beta'].items())
    raw = 1 - model['survival'][i] ** exp(lp - model['offset'][i])
    a, b = model['calibration'][prepared['region']][i]
    return 100 * (1 - exp(-exp(a + b * log(-log(1 - raw)))))


class CoefficientTests(unittest.TestCase):
    def test_memory(self):
        for data, expected in [(BASE, 4.576), (dict(BASE, smoker=True), 7.475), (DM, 7.960)]:
            with self.subTest(expected=expected):
                self.assertAlmostEqual(check_table(data), expected, places=3)

    def test_published_diabetes(self):
        # Resumen gráfico, p. 2545. La prosa cita 7,9 para la primera mujer
        # de región moderada. La tabla del suplemento reproduce el 7,6 del gráfico.
        scenarios = [
            (60, 50, 90, [(8.4, 6.1), (11., 7.6), (12.5, 11.1), (20.3, 20.6)]),
            (50, 70, 60, [(12.9, 9.8), (17.2, 12.7), (21., 20.4), (31.2, 34.)]),
        ]
        for diagnosis, hba, egfr, row in scenarios:
            for country, pair in zip(('ES', 'DE', 'PL', 'RO'), row, strict=True):
                for sex, expected in zip(('M', 'F'), pair, strict=True):
                    with self.subTest(country=country, sex=sex, expected=expected):
                        data = dict(DM, age=60, sex=sex, country=country, age_at_diagnosis=diagnosis,
                                    cholesterol_unit='mmol/L', total_cholesterol=5.5,
                                    hdl_cholesterol=1.3, hba1c=hba, egfr=egfr)
                        self.assertAlmostEqual(check_table(data), expected, places=1)

    def test_regional_order(self):
        for data in (BASE, DM, dict(BASE, age=75)):
            for sex in ('F', 'M'):
                with self.subTest(age=data['age'], diabetes=data['diabetes'], sex=sex):
                    values = [check_table(dict(data, sex=sex, country=c)) for c in ('ES','DE','PL','RO')]
                    self.assertTrue(0 < values[0] < values[1] < values[2] < values[3] < 100)

import unittest
from math import nextafter

from calculators.cardiology.score2.classification import classify


class ClassificationTests(unittest.TestCase):
    def test_exact_thresholds_and_neighbours(self):
        for age, limits in [(40, [2.5, 7.5]), (49, [2.5, 7.5]), (50, [5, 10]),
                            (69, [5, 10]), (70, [7.5, 15]), (89, [7.5, 15])]:
            model = 'SCORE2' if age < 70 else 'SCORE2-OP'
            self.check_levels(model, age, 0, limits, ['low_to_moderate', 'high', 'very_high'])
            self.check_levels(model, age, 1, [2, 10, 20], ['low', 'moderate', 'high', 'very_high'])
        self.check_levels('SCORE2-Diabetes', 55, 0, [5, 10, 20], ['low', 'moderate', 'high', 'very_high'])

    def check_levels(self, model, age, index, limits, levels):
        for i, limit in enumerate(limits):
            for risk in (nextafter(limit, 0), limit, nextafter(limit, 100)):
                with self.subTest(model=model, age=age, guide=index, risk=risk):
                    item = classify(model, age, risk)[index]
                    self.assertEqual(item['level'], levels[i + int(risk >= limit)])

import unittest
from math import inf, nextafter

import egfr
from main import Estimate, compare_estimates


class DiscrepancyTests(unittest.TestCase):
    def test_discrepancy_boundaries(self):
        # Aislar cada condición de la regla y comprobar el umbral sin redondear.
        for cr, cy, detected, category_changed in [
            (100, nextafter(125, -inf), False, False),
            (100, 125, True, False),
            (nextafter(125, inf), 100, True, False),
            (59.999, 60, True, True),
            (60, 59.999, True, True),
            (65, 65, False, False),
            (35, 90, True, True),
        ]:
            with self.subTest(creatinine=cr, cystatin=cy):
                comparison = compare_estimates(
                    Estimate(value=cr, category=egfr.gfr_category(cr), equation='cr'),
                    Estimate(value=cy, category=egfr.gfr_category(cy), equation='cy'),
                )
                self.assertEqual(comparison.detected, detected)
                self.assertEqual(comparison.different_categories, category_changed)

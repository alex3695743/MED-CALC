import unittest
import egfr


class ConversionsTests(unittest.TestCase):
    def test_creatinine_conversion(self):
        for si, conventional in [(17.68, 0.2), (61.88, 0.7), (70.72, 0.8), (79.56, 0.9),
                                 (88.4, 1), (106.08, 1.2), (1326, 15)]:
            with self.subTest(creatinine_umol_l=si):
                self.assertEqual(egfr.creatinine_to_mg_dl(si), conventional)

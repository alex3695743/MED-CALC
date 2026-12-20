import json
import re
import unittest
from pathlib import Path

from calculators.cardiology.score2.catalog import COUNTRIES
from tests.common.integrity import ROOT, digest


class IntegrityTests(unittest.TestCase):
    def test_manifest(self):
        manifest = Path(__file__).parent / 'data/sha256.json'
        for name, expected in json.loads(manifest.read_text()).items():
            self.assertEqual(digest(ROOT / name), expected)

    def test_selector_matches_catalog(self):
        path = ROOT.parent / 'frontend/src/calculators/cardiology/score2/score2Config.js'
        groups = re.findall(r': \[(.*?)\]', path.read_text(encoding='utf-8').split('export const')[0], re.S)
        for region, group in zip(('low','moderate','high','very_high'), groups, strict=True):
            names = re.findall("'([^']+)'", group)
            self.assertCountEqual(names, [v['name'] for v in COUNTRIES.values() if v['region'] == region])
        for code, region in [('ES','low'),('DE','moderate'),('PL','high'),('RO','very_high')]:
            self.assertEqual(COUNTRIES[code]['region'], region)

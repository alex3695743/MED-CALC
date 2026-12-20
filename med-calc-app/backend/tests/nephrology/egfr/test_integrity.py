import unittest
import json

from tests.common.integrity import ROOT, digest
from .fixtures import DATA, TESTS


class IntegrityTests(unittest.TestCase):
    def test_evidence_integrity(self):
        manifest = json.loads((DATA / 'sha256.json').read_text(encoding='utf-8'))
        required = {'tests/requirements.lock'}
        for path in [DATA / 'reference-cases.json', DATA / 'sources.json', TESTS / 'reference.py',
                     TESTS / 'generate_reference.py', *(TESTS / 'evidence').glob('*')]:
            required.add(path.relative_to(ROOT).as_posix())
        self.assertEqual(set(manifest), required)
        for name, expected in manifest.items():
            with self.subTest(file=name):
                self.assertEqual(digest(ROOT / name), expected)

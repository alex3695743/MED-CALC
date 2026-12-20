import hashlib
from pathlib import Path

from core.sources import backend_files

ROOT = Path(__file__).resolve().parents[2]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def tested_files():
    files = [*backend_files(ROOT), ROOT / 'tests/requirements.lock',
             *sorted((ROOT / 'tests').rglob('*.py'))]
    hashes = {path.relative_to(ROOT).as_posix(): digest(path) for path in files}
    hashes['../calculator-metadata.json'] = digest(ROOT.parent / 'calculator-metadata.json')
    return hashes

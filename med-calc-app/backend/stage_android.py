"""Empaqueta el código compartido y los metadatos de la compilación Android."""

import argparse
from pathlib import Path
from shutil import copyfile

from metadata import get_metadata


def stage(destination):
    source = Path(__file__).resolve().parent
    snapshot = get_metadata().model_dump(mode='json')
    destination.mkdir(parents=True, exist_ok=True)
    for name in ('egfr.py', 'calculation.py', 'calculation_input.py', 'android_bridge.py'):
        copyfile(source / name, destination / name)
    (destination / 'medcalc_snapshot.py').write_text(
        f'METADATA = {snapshot!r}\n', encoding='utf-8',
    )


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    stage(parser.parse_args().destination)

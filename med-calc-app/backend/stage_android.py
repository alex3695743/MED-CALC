"""Empaqueta el código compartido y los metadatos de la compilación Android."""

import argparse
from pathlib import Path
from shutil import copyfile

from calculators.nephrology.egfr.metadata import get_metadata
from calculators.cardiology.score2.catalog import COUNTRIES
from calculators.cardiology.score2.review_intervals import REVIEW_INTERVALS


def stage(destination):
    source = Path(__file__).resolve().parent
    snapshot = get_metadata().model_dump(mode='json')
    destination.mkdir(parents=True, exist_ok=True)
    copyfile(source / 'android_bridge.py', destination / 'android_bridge.py')
    for folder in ('core', 'calculators'):
        for path in (source / folder).rglob('*'):
            if path.suffix != '.py' or path.name in ('routes.py', 'sources.py', 'metadata.py', 'revision.py'):
                continue
            target = destination / path.relative_to(source)
            target.parent.mkdir(parents=True, exist_ok=True)
            copyfile(path, target)
    # Chaquopy puede importar código desde el APK sin extraer archivos JSON.
    catalog = destination / 'calculators/cardiology/score2/countries.py'
    catalog.write_text(f'COUNTRIES = {COUNTRIES!r}\n', encoding='utf-8')
    review = catalog.with_name('review_intervals.py')
    review.write_text(f'REVIEW_INTERVALS = {REVIEW_INTERVALS!r}\n', encoding='utf-8')
    (destination / 'medcalc_snapshot.py').write_text(
        f'METADATA = {snapshot!r}\n', encoding='utf-8',
    )


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    stage(parser.parse_args().destination)

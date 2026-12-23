"""Intervalos de revisión del formulario, compartidos con el paquete Android."""

import json
from pathlib import Path


REVIEW_INTERVALS = json.loads(Path(__file__).with_suffix('.json').read_text(encoding='utf-8'))

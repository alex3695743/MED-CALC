"""Identificación del módulo y de los archivos cargados al iniciar el backend."""

import hashlib
import json
import subprocess
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel, Field

APP_ROOT = Path(__file__).resolve().parent.parent


class CodeRevision(BaseModel):
    git_commit: str | None
    git_dirty: bool | None
    source_sha256: str


class ApplicationVersion(BaseModel):
    version: str
    revision: CodeRevision


class SheetVersion(BaseModel):
    version: str
    registered_on: str
    source_file: str
    sha256: str
    note: str


class EquationMetadata(BaseModel):
    id: str
    name: str
    version: str
    description: str
    reference_ids: list[str]


class Reference(BaseModel):
    id: str
    label: str
    url: str
    doi: str | None = None


class ChangeEntry(BaseModel):
    version: str
    date: str
    changes: list[str]


class CalculatorMetadata(BaseModel):
    calculator_id: str
    application: ApplicationVersion
    sheet: SheetVersion
    equations: dict[str, EquationMetadata]
    references: list[Reference]
    changelog: list[ChangeEntry]


class Conversion(BaseModel):
    field: str
    input_value: float
    input_unit: str
    output_value: float
    output_unit: str
    divisor: float


class CalculationTrace(BaseModel):
    schema_version: str = '1.0.0'
    calculated_at_utc: str
    calculator_id: str
    application: ApplicationVersion
    sheet: SheetVersion
    inputs: dict[str, int | float | str]
    input_units: dict[str, str]
    normalized_inputs: dict[str, int | float | str]
    normalized_units: dict[str, str]
    conversions: list[Conversion] = Field(default_factory=list)
    equation: EquationMetadata
    comparison_equations: dict[str, EquationMetadata] = Field(default_factory=dict)
    output_unit: str = 'mL/min/1.73 m²'
    classification_reference: str = 'KDIGO-2024'


def code_revision() -> CodeRevision:
    # Huella reproducible de los archivos del backend, sin rutas absolutas ni datos de consultas.
    names = ['calculator-metadata.json', 'backend/metadata.py', 'backend/main.py',
             'backend/egfr.py', 'backend/requirements.txt']
    digest = hashlib.sha256()
    for name in sorted(names):
        digest.update(name.encode('utf-8') + b'\0')
        digest.update((APP_ROOT / name).read_bytes().replace(b'\r\n', b'\n') + b'\0')

    def git(*args):
        return subprocess.check_output(
            ['git', '-C', str(APP_ROOT), *args], stderr=subprocess.DEVNULL,
            timeout=3, text=True, encoding='utf-8',
        ).strip()

    try:
        commit = git('rev-parse', 'HEAD')
        dirty = bool(git('status', '--porcelain', '--untracked-files=normal', '--', *names))
    except (OSError, subprocess.SubprocessError):
        commit, dirty = None, None
    return CodeRevision(git_commit=commit, git_dirty=dirty, source_sha256=digest.hexdigest())


@lru_cache(maxsize=1)
def get_metadata() -> CalculatorMetadata:
    # Conservamos la instantánea del proceso. Tras editar código o metadatos hay que reiniciarlo.
    raw = json.loads((APP_ROOT / 'calculator-metadata.json').read_text(encoding='utf-8'))
    version = raw.pop('app_version')
    return CalculatorMetadata(**raw, application=ApplicationVersion(version=version, revision=code_revision()))

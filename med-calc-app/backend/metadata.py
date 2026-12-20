"""Compatibilidad con las importaciones anteriores a la separación por especialidades."""

from core.revision import APP_ROOT, ApplicationVersion, CodeRevision, code_revision, subprocess
from calculators.nephrology.egfr.metadata import (
    CalculationTrace, CalculatorMetadata, ChangeEntry, Conversion, EquationCoefficient,
    EquationMetadata, EquationVariable, Reference, SheetVersion, expression_to_latex, get_metadata,
)

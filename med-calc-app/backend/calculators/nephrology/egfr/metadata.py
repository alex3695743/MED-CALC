"""Metadatos y trazabilidad de las ecuaciones renales."""

import ast
import json
from functools import lru_cache

from pydantic import BaseModel, Field, computed_field

from core.revision import APP_ROOT, ApplicationVersion, code_revision


class SheetVersion(BaseModel):
    version: str
    registered_on: str
    source_file: str
    sha256: str
    note: str


class EquationVariable(BaseModel):
    symbol: str
    description: str
    unit: str


class EquationCoefficient(BaseModel):
    symbol: str
    description: str
    unit: str = 'adimensional'
    values: dict[str, float]


def expression_to_latex(expression: str) -> str:
    # Solo representamos álgebra permitida; nunca ejecutamos la expresión de metadatos.
    symbols = {'Scr': r'\mathrm{Scr}', 'Scys': r'\mathrm{Scys}', 'age': r'\mathrm{edad}',
               'kappa': r'\kappa', 'alpha': r'\alpha', 'sex_factor': r'F_s'}

    def render(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return ast.get_source_segment(expression, node)
        if isinstance(node, ast.Name) and node.id in symbols:
            return symbols[node.id]
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return '-' + render(node.operand)
        if isinstance(node, ast.BinOp):
            left, right = render(node.left), render(node.right)
            if isinstance(node.op, ast.Mult):
                return left + r' \times ' + right
            if isinstance(node.op, ast.Div):
                return r'\frac{' + left + '}{' + right + '}'
            if isinstance(node.op, ast.Pow):
                return '{' + left + '}^{' + right + '}'
        if (isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
                and node.func.id in ('min', 'max') and len(node.args) == 2 and not node.keywords):
            return '\\' + node.func.id + r'\left(' + ', '.join(render(arg) for arg in node.args) + r'\right)'
        raise ValueError('La expresión contiene una operación no admitida para su representación.')

    return r'\mathrm{eGFR} = ' + render(ast.parse(expression, mode='eval').body)


class EquationMetadata(BaseModel):
    id: str
    name: str
    version: str
    description: str
    reference_ids: list[str]
    expression: str
    variables: list[EquationVariable]
    coefficients: list[EquationCoefficient]
    output_unit: str = 'mL/min/1.73 m²'
    notes: list[str]

    @computed_field
    @property
    def expression_latex(self) -> str:
        return expression_to_latex(self.expression)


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
    schema_version: str = '1.1.0'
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


@lru_cache(maxsize=1)
def get_metadata() -> CalculatorMetadata:
    # Conservamos la instantánea del proceso. Tras editar código o metadatos hay que reiniciarlo.
    raw = json.loads((APP_ROOT / 'calculator-metadata.json').read_text(encoding='utf-8'))
    version = raw.pop('app_version')
    return CalculatorMetadata(**raw, application=ApplicationVersion(version=version, revision=code_revision()))

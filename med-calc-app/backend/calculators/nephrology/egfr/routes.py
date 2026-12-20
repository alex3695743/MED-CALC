from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, ValidationInfo, field_validator

from .calculation import CalculationError, calculate_egfr as run_calculation, compare_estimates as compare_values
from .validation import BIOMARKERS, EXTRA_FIELDS, FIELD_MESSAGES, INVALID_REQUEST, check_biomarker, validation_response
from .metadata import CalculationTrace, CalculatorMetadata, get_metadata

METADATA = get_metadata()
CALCULATION_METADATA = METADATA.model_dump(mode='json')
router = APIRouter()

Biomarker = Annotated[float, Field(gt=0, allow_inf_nan=False)]


class EgfrInput(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)

    age: Annotated[int, Field(ge=18, le=120)]
    sex: Literal['F', 'M']
    method: Literal['creatinine', 'cystatin', 'combined']
    # SI precede a mg/dL para comprobar exclusión y ausencia en el validador de mg/dL.
    creatinine_umol_l: Biomarker | None = Field(default=None, validate_default=True)
    creatinine_mg_dl: Biomarker | None = Field(default=None, validate_default=True)
    cystatin_mg_l: Biomarker | None = Field(default=None, validate_default=True)
    acr_mg_g: Annotated[float, Field(ge=0, allow_inf_nan=False)] | None = None

    @field_validator(*BIOMARKERS)
    @classmethod
    def check_biomarker(cls, value: float | None, info: ValidationInfo) -> float | None:
        return check_biomarker(info.field_name, value, info.data)


class Estimate(BaseModel):
    value: float
    category: str
    equation: str


class InputWarning(BaseModel):
    field: Literal['creatinine_mg_dl', 'creatinine_umol_l', 'cystatin_mg_l']
    message: str


class Discrepancy(BaseModel):
    detected: bool
    absolute_difference: float
    threshold: float = 25
    different_categories: bool
    message: str | None = None


RiskLevel = Literal['low', 'moderate', 'high', 'very_high']


class KdigoAssessment(BaseModel):
    acr_mg_g: float
    gfr_category: str
    albuminuria_category: Literal['A1', 'A2', 'A3']
    risk_level: RiskLevel
    risk_label: str
    risk_matrix: dict[str, tuple[RiskLevel, RiskLevel, RiskLevel]]


class EgfrResult(Estimate):
    trace: CalculationTrace
    unit: Literal['mL/min/1.73 m²'] = 'mL/min/1.73 m²'
    comparisons: dict[Literal['creatinine', 'cystatin'], Estimate] = Field(default_factory=dict)
    warnings: list[InputWarning] = Field(default_factory=list)
    discrepancy: Discrepancy | None = None
    kdigo: KdigoAssessment | None = None


def compare_estimates(creatinine: Estimate, cystatin: Estimate) -> Discrepancy:
    return Discrepancy.model_validate(compare_values(creatinine.model_dump(), cystatin.model_dump()))


async def invalid_input(_request: Request, error: RequestValidationError) -> JSONResponse:
    errors = {}
    for issue in error.errors():
        field = issue['loc'][1] if len(issue['loc']) > 1 else 'request'
        if field in FIELD_MESSAGES:
            # Los ValueError de dominio contienen mensajes sin valores de entrada.
            message = (str(issue['ctx']['error']) if issue['type'] == 'value_error'
                       else FIELD_MESSAGES[field])
            errors[field] = message
        else:
            errors['request'] = EXTRA_FIELDS if issue['type'] == 'extra_forbidden' else INVALID_REQUEST
    return JSONResponse(status_code=422, content=validation_response(errors))


@router.get('/api/metadata', response_model=CalculatorMetadata)
def calculator_metadata() -> CalculatorMetadata:
    return METADATA


@router.post('/api/egfr', response_model=EgfrResult)
def calculate_egfr(data: EgfrInput) -> EgfrResult:
    try:
        result = run_calculation(data.model_dump(exclude_none=True), CALCULATION_METADATA)
    except CalculationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return EgfrResult.model_validate(result)

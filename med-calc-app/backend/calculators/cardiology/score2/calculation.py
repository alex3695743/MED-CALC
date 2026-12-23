"""Servicio común para FastAPI y Chaquopy."""

import json
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from core.validation import INVALID_REQUEST, validation_response
from .catalog import METADATA
from .classification import classify, clinical_assessment
from .equations import estimate
from .input_warnings import input_warnings
from .validation import prepare, predictors


def calculate_score2(data, application):
    status, info = prepare(data)
    if status != 200:
        return status, info
    if any(key != 'egfr_source_review' for key in info['pending']):
        return 422, {**info, 'detail': 'Completa los antecedentes antes de calcular.'}
    informational = info['eligibility'] != 'eligible'
    model = info['candidate_model']
    region = info['region']
    n = info['normalized_inputs']
    terms = info['predictors'] if not informational else predictors(n, model)
    applicability = {
        'informational_only': informational, 'eligibility': info['eligibility'],
        'exclusions': info['exclusions'], 'pending': info['pending'],
    }
    try:
        risk, steps = estimate(model, n['sex'], region, terms)
    except (OverflowError, ValueError):
        return 422, validation_response({'request': 'Revisa las magnitudes y las unidades.'})
    categories = classify(model, n['age'], risk)
    # ESC/EAS 2025 en SCORE2 y OP, ESC 2023 en diabetes. ESC 2021 sigue visible aparte.
    assessment = clinical_assessment(data, categories[-1], informational)
    display = Decimal(str(risk)).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP)
    warnings = ['Resultado en evaluación, pendiente de revisión clínica.']
    if informational:
        warnings.insert(0, 'Cálculo exclusivamente informativo. El porcentaje no es una estimación '
                        'válida del riesgo individual y no debe guiar el tratamiento.')
    if model == 'SCORE2-OP':
        warnings.append('SCORE2-OP usa la recalibración de las tablas 1 y 2 del suplemento. '
                        'Los ejemplos de la tabla 3 emplean otros factores. Pendiente de revisión.')
        steps.update(calibration_source=METADATA['op_supplement'] + '#page=12',
                     calibration_status=METADATA['op_calibration'])
    return 200, {
        'model': model, 'region': region, 'horizon_years': METADATA['horizon_years'],
        'risk_percent': risk, 'display_percent': float(display), 'categories': categories,
        'clinical_assessment': assessment, 'applicability': applicability,
        'warnings': warnings, 'input_warnings': input_warnings(data), 'clinical_signoff': METADATA['clinical_signoff'],
        'trace': {
            'schema_version': '1.1.0', 'calculator_id': METADATA['calculator_id'],
            'version': METADATA['version'], 'application': application,
            'calculated_at_utc': datetime.now(timezone.utc).isoformat(),
            'inputs': data, 'normalized_inputs': n, 'predictors': terms,
            'applicability': applicability, 'clinical_assessment': assessment,
            'model': model, 'region': region, 'references': METADATA['references'][model],
            **steps,
        },
    }


def calculate_json(body, application):
    try:
        data = json.loads(body)
    except (ValueError, RecursionError):
        return 422, validation_response({'request': INVALID_REQUEST})
    return calculate_score2(data, application)

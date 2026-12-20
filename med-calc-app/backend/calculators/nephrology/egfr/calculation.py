"""Cálculo compartido entre FastAPI y Android, con tipos JSON en la salida."""

from datetime import datetime, timezone
from math import isfinite

from core.conversions import creatinine_to_mg_dl
from .classification import KDIGO_RISK_MATRIX, albuminuria_category, gfr_category, kdigo_risk_level
from .equations import combined_2021, creatinine_2021, cystatin_2012

OUTPUT_UNIT = 'mL/min/1.73 m²'
MAGNITUDE_ERROR = 'Revisa la magnitud y las unidades de los datos.'
COMPARISON_THRESHOLD = 25
INPUT_UNITS = {'age': 'años', 'creatinine_umol_l': 'µmol/L', 'creatinine_mg_dl': 'mg/dL',
               'cystatin_mg_l': 'mg/L', 'acr_mg_g': 'mg/g'}


class CalculationError(ValueError):
    """Las magnitudes de la entrada no permiten obtener una estimación válida."""


def assess_kdigo(gfr, acr_mg_g):
    albuminuria = albuminuria_category(acr_mg_g)
    risk = kdigo_risk_level(gfr, albuminuria)
    labels = {'low': 'Riesgo bajo', 'moderate': 'Riesgo moderado',
              'high': 'Riesgo alto', 'very_high': 'Riesgo muy alto'}
    return {
        'acr_mg_g': acr_mg_g, 'gfr_category': gfr, 'albuminuria_category': albuminuria,
        'risk_level': risk, 'risk_label': labels[risk], 'risk_matrix': KDIGO_RISK_MATRIX,
    }


def compare_estimates(creatinine, cystatin):
    # Regla operativa de Tomeu: comparar valores y categorías sin redondear.
    difference = abs(creatinine['value'] - cystatin['value'])
    different_categories = creatinine['category'] != cystatin['category']
    detected = difference >= COMPARISON_THRESHOLD or different_categories
    return {
        'detected': detected,
        'absolute_difference': difference,
        'threshold': COMPARISON_THRESHOLD,
        'different_categories': different_categories,
        'message': ('Existen diferencias relevantes entre las estimaciones; revise calidad analítica, '
                    'contexto clínico y factores no relacionados con la TFG.') if detected else None,
    }


def input_warnings(inputs, creatinine):
    si = 'creatinine_umol_l' in inputs
    limits = [
        ('creatinine_umol_l' if si else 'creatinine_mg_dl', creatinine, 0.2, 15, 'Creatinina',
         '17,68-1326 µmol/L' if si else '0,2-15 mg/dL'),
        ('cystatin_mg_l', inputs.get('cystatin_mg_l'), 0.3, 8, 'Cistatina C', '0,3-8 mg/L'),
    ]
    return [
        {'field': field, 'message': f'{label} fuera del intervalo de revisión de {interval}. Comprueba el dato y la unidad.'}
        for field, value, lower, upper, label, interval in limits
        if value is not None and (value < lower or value > upper)
    ]


def estimate(value, equation):
    if not isfinite(value) or value <= 0:
        raise CalculationError(MAGNITUDE_ERROR)
    return {'value': value, 'category': gfr_category(value), 'equation': equation}


def calculate_egfr(inputs, metadata):
    """Calcula a partir de entradas ya validadas, omitiendo los campos nulos."""
    age, female = inputs['age'], inputs['sex'] == 'F'
    method = inputs['method']
    creatinine_si = inputs.get('creatinine_umol_l')
    creatinine = creatinine_to_mg_dl(creatinine_si) if creatinine_si is not None else inputs.get('creatinine_mg_dl')
    cystatin = inputs.get('cystatin_mg_l')
    equations = metadata['equations']
    comparisons = {}
    try:
        if method == 'combined':
            primary = estimate(combined_2021(age, female, creatinine, cystatin), equations[method]['name'])
            comparisons = {
                'creatinine': estimate(creatinine_2021(age, female, creatinine), equations['creatinine']['name']),
                'cystatin': estimate(cystatin_2012(age, female, cystatin), equations['cystatin']['name']),
            }
        elif method == 'creatinine':
            primary = estimate(creatinine_2021(age, female, creatinine), equations[method]['name'])
        else:
            primary = estimate(cystatin_2012(age, female, cystatin), equations[method]['name'])
    except (OverflowError, ZeroDivisionError) as error:
        raise CalculationError(MAGNITUDE_ERROR) from error

    discrepancy = compare_estimates(comparisons['creatinine'], comparisons['cystatin']) if comparisons else None
    normalized = {key: value for key, value in inputs.items() if key != 'creatinine_umol_l'}
    conversions = []
    if creatinine_si is not None:
        normalized['creatinine_mg_dl'] = creatinine
        conversions.append({'field': 'creatinine', 'input_value': creatinine_si, 'input_unit': 'µmol/L',
                            'output_value': creatinine, 'output_unit': 'mg/dL', 'divisor': 88.4})
    trace = {
        'schema_version': '1.1.0',
        'calculated_at_utc': datetime.now(timezone.utc).isoformat(),
        'calculator_id': metadata['calculator_id'],
        'application': metadata['application'],
        'sheet': metadata['sheet'],
        'inputs': inputs,
        'input_units': {key: INPUT_UNITS[key] for key in inputs if key in INPUT_UNITS},
        'normalized_inputs': normalized,
        'normalized_units': {key: INPUT_UNITS[key] for key in normalized if key in INPUT_UNITS},
        'conversions': conversions,
        'equation': equations[method],
        'comparison_equations': {key: equations[key] for key in comparisons},
        'output_unit': OUTPUT_UNIT,
        'classification_reference': 'KDIGO-2024',
    }
    return {
        **primary, 'unit': OUTPUT_UNIT, 'comparisons': comparisons, 'trace': trace,
        'warnings': input_warnings(inputs, creatinine), 'discrepancy': discrepancy,
        'kdigo': assess_kdigo(primary['category'], inputs['acr_mg_g']) if 'acr_mg_g' in inputs else None,
    }

"""Reglas de los datos de entrada comunes a los dos transportes."""

from math import isfinite

BIOMARKERS = ('creatinine_umol_l', 'creatinine_mg_dl', 'cystatin_mg_l')
FIELD_MESSAGES = {
    'age': 'Introduce una edad entera de 18 a 120 años.',
    'sex': 'Selecciona el sexo utilizado por la ecuación: F o M.',
    'method': 'Selecciona un método válido: creatinina, cistatina C o combinada.',
    'creatinine_mg_dl': 'Introduce una creatinina válida en mg/dL, mayor que cero y finita.',
    'creatinine_umol_l': 'Introduce una creatinina válida en µmol/L, mayor que cero y finita.',
    'cystatin_mg_l': 'Introduce una cistatina C válida en mg/L, mayor que cero y finita.',
    'acr_mg_g': 'Introduce un CAC válido en mg/g, mayor o igual que cero y finito.',
}
INVALID_REQUEST = 'Envía un objeto JSON válido con los datos para el cálculo.'
EXTRA_FIELDS = 'La solicitud contiene campos no admitidos.'


def check_biomarker(field, value, validated):
    method = validated.get('method')
    if method is None:
        return value

    creatinine = field != 'cystatin_mg_l'
    required = method in ('creatinine' if creatinine else 'cystatin', 'combined')
    label = 'creatinina' if creatinine else 'cistatina C'
    unit = 'µmol/L' if field == 'creatinine_umol_l' else 'mg/dL' if creatinine else 'mg/L'
    if field == 'creatinine_mg_dl' and validated.get('creatinine_umol_l') is not None:
        if value is not None:
            raise ValueError('Introduce la creatinina en una sola unidad: mg/dL o µmol/L.')
        return value
    if field == 'creatinine_umol_l' and value is None:
        return value
    if required and value is None:
        units = 'mg/dL o µmol/L' if creatinine else unit
        raise ValueError(f'Introduce una {label} válida en {units}, mayor que cero.')
    if not required and value is not None:
        raise ValueError(f'La {label} en {unit} no corresponde al método seleccionado.')
    return value


def validation_response(errors):
    return {'detail': ' '.join(errors.values()), 'errors': errors}


def validate_json_input(payload):
    """Valida el objeto recibido por el puente Android con el contrato de la API."""
    if not isinstance(payload, dict):
        return {}, {'request': INVALID_REQUEST}

    validated = {}
    errors = {}
    age = payload.get('age')
    if type(age) is int and 18 <= age <= 120:
        validated['age'] = age
    else:
        errors['age'] = FIELD_MESSAGES['age']
    for field, choices in [('sex', ('F', 'M')), ('method', ('creatinine', 'cystatin', 'combined'))]:
        value = payload.get(field)
        if value in choices:
            validated[field] = value
        else:
            errors[field] = FIELD_MESSAGES[field]
    for field in (*BIOMARKERS, 'acr_mg_g'):
        value = payload.get(field)
        if value is not None:
            try:
                number = float(value) if type(value) in (float, int) else float('nan')
            except OverflowError:
                number = float('inf')
            if not isfinite(number) or number < 0 or (number == 0 and field in BIOMARKERS):
                errors[field] = FIELD_MESSAGES[field]
                continue
            value = number
        if field in BIOMARKERS:
            try:
                value = check_biomarker(field, value, validated)
            except ValueError as error:
                errors[field] = str(error)
                continue
        if value is not None:
            validated[field] = value
    if payload.keys() - FIELD_MESSAGES.keys():
        errors['request'] = EXTRA_FIELDS
    return validated, errors

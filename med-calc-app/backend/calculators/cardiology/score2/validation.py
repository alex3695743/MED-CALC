"""Validación compartida por FastAPI y el motor local de Android."""

import json
from sys import float_info
from math import isfinite, log

from core.conversions import cholesterol_to_mmol_l, hba1c_to_mmol_mol
from core.validation import EXTRA_FIELDS, INVALID_REQUEST, validation_response
from .catalog import AGES, COUNTRIES

BASE = {'age', 'sex', 'country', 'smoker', 'diabetes', 'sbp_mmhg',
        'total_cholesterol', 'hdl_cholesterol', 'cholesterol_unit'}
DM = {'age_at_diagnosis', 'hba1c', 'hba1c_unit', 'egfr', 'egfr_source'}
COMMON = ('ascvd', 'familial_hypercholesterolemia')
GENERAL = ('chronic_kidney_disease', 'lipid_lowering_therapy')
DIABETIC = ('severe_target_organ_damage',)
FLAGS = COMMON + GENERAL + DIABETIC


def positive(value):
    return type(value) in (int, float) and 0 < value <= float_info.max


def normalize(data):
    if not isinstance(data, dict):
        return None, {'request': INVALID_REQUEST}
    errors = {}
    if data.keys() - BASE - DM - set(FLAGS):
        errors['request'] = EXTRA_FIELDS
    age = data.get('age')
    diabetic = data.get('diabetes') == 'type2'
    if type(age) is not int or not 40 <= age <= AGES['SCORE2-Diabetes' if diabetic else 'SCORE2-OP'][1]:
        errors['age'] = ('Con diabetes tipo 2 se requieren de 40 a 69 años.' if diabetic
                         else 'Introduce una edad entera de 40 a 89 años.')
    choices = {'sex': ('M', 'F'), 'diabetes': ('none', 'type2'),
               'country': COUNTRIES, 'cholesterol_unit': ('mg/dL', 'mmol/L')}
    numeric = ['sbp_mmhg', 'total_cholesterol', 'hdl_cholesterol']
    if diabetic:
        choices.update(hba1c_unit=('%', 'mmol/mol'),
                       egfr_source=('CKD-EPI 2009', 'CKD-EPI 2021', 'other', 'unknown'))
        numeric.extend(['egfr', 'hba1c'])
        diagnosis = data.get('age_at_diagnosis')
        if type(diagnosis) is not int or type(age) is not int or not 0 <= diagnosis <= age:
            errors['age_at_diagnosis'] = 'Revisa la edad al diagnóstico respecto a la edad actual.'
    elif DM.intersection(data):
        errors['diabetes'] = 'Hay datos específicos de diabetes tipo 2 sin ese diagnóstico.'
    for key, values in choices.items():
        if not isinstance(data.get(key), str) or data[key] not in values:
            errors[key] = 'Selecciona una opción admitida.'
    for key in numeric:
        if not positive(data.get(key)):
            errors[key] = 'Introduce un número positivo y finito.'
    for key in ('smoker', *FLAGS):
        if (key == 'smoker' or key in data) and type(data.get(key)) is not bool:
            errors[key] = 'Indica sí o no.'
    if errors:
        return None, errors

    normalized = data.copy()
    if data['cholesterol_unit'] == 'mg/dL':
        for key in ('total_cholesterol', 'hdl_cholesterol'):
            normalized[key] = cholesterol_to_mmol_l(data[key])
        normalized['cholesterol_unit'] = 'mmol/L'
    total, hdl = normalized['total_cholesterol'], normalized['hdl_cholesterol']
    if not 0 < hdl < total:
        errors['hdl_cholesterol'] = 'El HDL debe ser positivo e inferior al colesterol total.'
    if diabetic and data['hba1c_unit'] == '%':
        normalized['hba1c'] = hba1c_to_mmol_mol(data['hba1c'])
        normalized['hba1c_unit'] = 'mmol/mol'
        if not positive(normalized['hba1c']) or data['hba1c'] > 100:
            errors['hba1c'] = 'Revisa el porcentaje de HbA1c.'
    if errors:
        return None, errors
    normalized['non_hdl_mmol_l'] = total - hdl
    return normalized, {}


def predictors(n, model):
    age, sbp = n['age'], n['sbp_mmhg']
    total, hdl = n['total_cholesterol'], n['hdl_cholesterol']
    if model == 'SCORE2-OP':
        return dict(age=age-73, sbp=sbp-150, total=total-6, hdl=hdl-1.4,
                    smoker=int(n['smoker']), diabetes=0)
    terms = dict(age=(age-60)/5, sbp=(sbp-120)/20, total=total-6,
                 hdl=(hdl-1.3)/.5, smoker=int(n['smoker']))
    if model == 'SCORE2-Diabetes':
        terms.update(diabetes=1, diagnosis=(n['age_at_diagnosis']-50)/5,
                     hba1c=(n['hba1c']-31)/9.34, g=(log(n['egfr'])-4.5)/.15)
    return terms


def prepare(data):
    n, errors = normalize(data)
    if errors:
        return 422, validation_response(errors)
    diabetic = n['diabetes'] == 'type2'
    model = 'SCORE2-Diabetes' if diabetic else ('SCORE2-OP' if n['age'] >= AGES['SCORE2-OP'][0] else 'SCORE2')
    checks = COMMON + (DIABETIC if diabetic else GENERAL)
    exclusions = [key for key in checks if n.get(key)]
    pending = [key for key in checks if key not in n]
    if diabetic:
        if n['egfr'] < 45:
            exclusions.append('egfr_below_45')
        if n['egfr_source'] != 'CKD-EPI 2009':
            pending.append('egfr_source_review')
    terms = predictors(n, model)
    if not all(isfinite(x) and isfinite(x * terms['age']) for x in terms.values()):
        return 422, validation_response({'request': 'Revisa las magnitudes y las unidades.'})
    return 200, {
        'candidate_model': model, 'region': COUNTRIES[n['country']]['region'],
        'eligibility': 'excluded' if exclusions else ('pending' if pending else 'eligible'),
        'exclusions': exclusions, 'pending': pending, 'normalized_inputs': n,
        'predictors': terms if not (exclusions or pending) else None,
    }


def validate_json(body):
    try:
        data = json.loads(body)
    except (ValueError, UnicodeError, RecursionError):
        return 422, validation_response({'request': INVALID_REQUEST})
    return prepare(data)

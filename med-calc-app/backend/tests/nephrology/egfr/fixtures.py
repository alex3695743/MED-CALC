import json
from pathlib import Path

import egfr

TESTS = Path(__file__).resolve().parent
DATA = TESTS / 'data'
EGFR_URL = '/api/egfr'
SOURCES = json.loads((DATA / 'sources.json').read_text(encoding='utf-8'))
CASES = json.loads((DATA / 'reference-cases.json').read_text(encoding='utf-8'))


def actual_value(case):
    args = [case['age'], case['sex'] == 'F']
    if case['creatinine_mg_dl'] is not None:
        args.append(float(case['creatinine_mg_dl']))
    if case['cystatin_mg_l'] is not None:
        args.append(float(case['cystatin_mg_l']))
    function_name = {'creatinine': 'creatinine_2021', 'cystatin': 'cystatin_2012', 'combined': 'combined_2021'}[case['method']]
    return getattr(egfr, function_name)(*args)


def tolerance(expected):
    policy = SOURCES['acceptance']
    return policy['raw_absolute_tolerance'] + policy['raw_relative_tolerance'] * abs(expected)

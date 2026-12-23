"""Avisos de revisión independientes de la validación y la clasificación."""

from .review_intervals import REVIEW_INTERVALS


def input_warnings(data):
    units = {
        'sbp_mmhg': 'mmHg',
        'total_cholesterol': data['cholesterol_unit'],
        'hdl_cholesterol': data['cholesterol_unit'],
    }
    if data['diabetes'] == 'type2':
        units.update(hba1c=data['hba1c_unit'], egfr='mL/min/1,73 m²')
    warnings = []
    for field, unit in units.items():
        lower, upper = REVIEW_INTERVALS[field][unit]
        if not lower <= data[field] <= upper:
            warnings.append(dict(field=field, unit=unit, lower=lower, upper=upper))
    return warnings

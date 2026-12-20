"""Cálculo continuo del riesgo a diez años en escala logarítmica."""

from math import exp, expm1, fsum, isfinite, log, prod

from .coefficients import MODELS


def percent(log_hazard):
    # -expm1 evita perder precisión al restar a uno un valor cercano a uno.
    value = -100 * expm1(-exp(log_hazard))
    if not isfinite(value) or not 0 < value < 100:
        raise ValueError('Resultado fuera del intervalo numérico representable.')
    return value


def estimate(model, sex, region, predictors):
    table = MODELS[model]
    index = ('M', 'F').index(sex)
    terms = {}
    for name, pair in table['beta'].items():
        value = prod(predictors[key] for key in name.split('*'))
        beta = pair[index]
        terms[name] = dict(value=value, coefficient=beta, contribution=value * beta)
    lp = fsum(term['contribution'] for term in terms.values())
    baseline = table['survival'][index]
    offset = table['offset'][index]
    log_hazard = log(-log(baseline)) + lp - offset
    intercept, slope = table['calibration'][region][index]
    risk = percent(intercept + slope * log_hazard)
    return risk, {
        'terms': terms, 'linear_predictor': lp, 'offset': offset,
        'baseline_survival': baseline, 'uncalibrated_percent': percent(log_hazard),
        'scale1': intercept, 'scale2': slope, 'calibrated_percent': risk,
    }

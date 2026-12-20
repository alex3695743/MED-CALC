"""Puntos de corte en porcentaje. La igualdad entra en la categoría superior."""

from bisect import bisect_right

LABELS = {'low': 'Bajo', 'low_to_moderate': 'Bajo a moderado',
          'moderate': 'Moderado', 'high': 'Alto', 'very_high': 'Muy alto'}
FOUR = ('low', 'moderate', 'high', 'very_high')
THREE = ('low_to_moderate', 'high', 'very_high')


def category(guide, doi, risk, limits, levels):
    level = levels[bisect_right(limits, risk)]
    return dict(guide=guide, doi=doi, thresholds_percent=limits, level=level, label=LABELS[level])


def classify(model, age, risk):
    if model == 'SCORE2-Diabetes':
        return [category('ESC 2023 · Diabetes', '10.1093/eurheartj.ehad192',
                         risk, [5, 10, 20], FOUR)]
    limits = [2.5, 7.5] if age < 50 else ([5, 10] if age < 70 else [7.5, 15])
    return [
        category('ESC 2021 · Prevención', '10.1093/eurheartj.ehab484', risk, limits, THREE),
        category('ESC/EAS 2025 · Dislipidemias', '10.1093/eurheartj.ehaf190',
                 risk, [2, 10, 20], FOUR),
    ]


def clinical_assessment(inputs, category, informational=False):
    """Criterios adicionales. El porcentaje y las escalas originales se conservan."""
    reasons = []
    diabetic = inputs['diabetes'] == 'type2'
    lipid_guide = '10.1093/eurheartj.ehaf190'
    diabetes_guide = '10.1093/eurheartj.ehad192'

    def add(code, text, minimum='high', doi=lipid_guide):
        reasons.append(dict(code=code, message=text, minimum=minimum, doi=doi))

    if inputs.get('ascvd'):
        add('ascvd', 'Enfermedad cardiovascular aterosclerótica establecida. '
            'El modelo estima primeros eventos.', 'very_high')
    if inputs.get('familial_hypercholesterolemia'):
        add('familial_hypercholesterolemia', 'Hipercolesterolemia familiar. '
            'Valora otros factores mayores para precisar la categoría.')
    if not diabetic and inputs.get('chronic_kidney_disease'):
        add('chronic_kidney_disease', 'Enfermedad renal crónica. Se necesitan datos de función '
            'renal y albuminuria para valorar su gravedad.', None)
    if not diabetic and inputs.get('lipid_lowering_therapy'):
        add('lipid_lowering_therapy', 'Tratamiento hipolipemiante actual. No utilices los lípidos '
            'durante el tratamiento para reevaluar el riesgo con esta ecuación.', None)
    if diabetic and inputs['egfr_source'] != 'CKD-EPI 2009':
        add('egfr_source_review', 'La procedencia de la TFGe no confirma el uso de CKD-EPI 2009, '
            'la ecuación del estudio original.', None, '10.1093/eurheartj.ehad260')
    if inputs['sbp_mmhg'] >= 180:
        add('sbp', 'Presión arterial sistólica de 180 mmHg o más.')
    # Respetar los cortes publicados en cada unidad sin redondear las entradas.
    unit = inputs['cholesterol_unit']
    limit = 310 if unit == 'mg/dL' else 8
    if inputs['total_cholesterol'] > limit:
        add('total_cholesterol', f'Colesterol total superior a {limit} {unit}.')
    if diabetic:
        if inputs['egfr'] < 45:
            add('egfr_below_45', 'TFGe inferior a 45 mL/min/1,73 m² en diabetes tipo 2.',
                'very_high', diabetes_guide)
        if inputs.get('severe_target_organ_damage'):
            add('severe_target_organ_damage', 'Daño grave de órgano diana en diabetes tipo 2.',
                'very_high', diabetes_guide)
        elif 45 <= inputs['egfr'] < 60:
            add('egfr_45_59', 'TFGe de 45 a menos de 60 mL/min/1,73 m² en diabetes tipo 2. '
                'Comprueba la persistencia del descenso y la albuminuria.')
    base = category['level']
    # Un porcentaje fuera de indicación no determina la categoría clínica.
    levels = [reason['minimum'] for reason in reasons if reason['minimum']]
    if not informational:
        levels.append(base)
    final = max(levels, key=FOUR.index, default=None)
    return dict(level=final, label=LABELS.get(final), reasons=reasons,
                model_level=base, model_label=category['label'], guide=category['guide'],
                minimum_only=informational and final == 'high',
                reclassified=bool(final and base != final))

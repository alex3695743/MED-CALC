"""Riesgo a diez años. Cada par sigue el orden varón, mujer.
Los términos con * son productos de predictores ya transformados.
La calibración regional contiene (intercepto, pendiente) por sexo.
"""

STANDARD = {
    'age': (.3742, .4648), 'smoker': (.6012, .7744), 'sbp': (.2777, .3131),
    'total': (.1458, .1002), 'hdl': (-.2698, -.2606),
    'age*smoker': (-.0755, -.1088), 'age*sbp': (-.0255, -.0277),
    'age*total': (-.0281, -.0226), 'age*hdl': (.0426, .0613),
}
DIABETES = {
    'age': (.5368, .6624), 'smoker': (.4774, .6139), 'sbp': (.1322, .1421),
    'total': (.1102, .1127), 'hdl': (-.1087, -.1568),
    'age*smoker': (-.0672, -.1122), 'age*sbp': (-.0268, -.0167),
    'age*total': (-.0181, -.0200), 'age*hdl': (.0095, .0186),
    'diabetes': (.6457, .8096), 'age*diabetes': (-.0983, -.1272),
    'diagnosis': (-.0998, -.1180), 'hba1c': (.0955, .1173),
    'g': (-.0591, -.0640), 'g*g': (.0058, .0062),
    'age*hba1c': (-.0134, -.0196), 'age*g': (.0115, .0169),
}
# Suplemento de ehab312 (Cambridge), tabla 3. Calibración según tablas 1 y 2.
OLDER = {
    'age': (.0634, .0789), 'smoker': (.3524, .4921), 'sbp': (.0094, .0102),
    'total': (.0850, .0605), 'hdl': (-.3564, -.3040),
    'age*smoker': (-.0247, -.0255), 'age*sbp': (-.0005, -.0004),
    'age*total': (.0073, -.0009), 'age*hdl': (.0091, .0154),
    'diabetes': (.4245, .6010), 'age*diabetes': (-.0174, -.0107),
}
REGIONAL = {
    'low': ((-.5699, .7476), (-.7380, .7019)),
    'moderate': ((-.1565, .8009), (-.3143, .7701)),
    'high': ((.3207, .9360), (.5710, .9369)),
    'very_high': ((.5836, .8294), (.9412, .8329)),
}
OP_REGIONAL = {
    'low': ((-.34, 1.19), (-.52, 1.01)),
    'moderate': ((.01, 1.25), (-.10, 1.10)),
    'high': ((.08, 1.15), (.38, 1.09)),
    'very_high': ((.05, .70), (.38, .69)),
}
# SCORE2-Diabetes usa S0 de la tabla de cálculo, no la mediana de las cohortes.
BASELINE = (.9605, .9776)
MODELS = {
    'SCORE2': dict(beta=STANDARD, survival=BASELINE, offset=(0, 0), calibration=REGIONAL),
    'SCORE2-Diabetes': dict(beta=DIABETES, survival=BASELINE, offset=(0, 0), calibration=REGIONAL),
    'SCORE2-OP': dict(beta=OLDER, survival=(.7576, .8082), offset=(.0929, .2290),
                      calibration=OP_REGIONAL),
}

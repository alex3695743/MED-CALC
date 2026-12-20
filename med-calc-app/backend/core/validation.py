INVALID_REQUEST = 'Envía un objeto JSON válido con los datos para el cálculo.'
EXTRA_FIELDS = 'La solicitud contiene campos no admitidos.'


def validation_response(errors):
    return {'detail': ' '.join(errors.values()), 'errors': errors}

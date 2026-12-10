"""Adaptador JSON llamado por el plugin nativo de Capacitor."""

import json

from calculation import CalculationError, calculate_egfr
from calculation_input import INVALID_REQUEST, validate_json_input, validation_response


def calculate(payload_json, metadata):
    try:
        payload = json.loads(payload_json)
    except json.JSONDecodeError:
        return encode(422, validation_response({'request': INVALID_REQUEST}))
    inputs, errors = validate_json_input(payload)
    if errors:
        return encode(422, validation_response(errors))
    try:
        return encode(200, calculate_egfr(inputs, metadata))
    except CalculationError as error:
        return encode(422, {'detail': str(error)})


def encode(status, data):
    return json.dumps({'status': status, 'data': data}, allow_nan=False)

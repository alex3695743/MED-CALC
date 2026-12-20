import unittest
import ast
import sys

import egfr
from metadata import get_metadata
from tests.common.reporting import OBSERVATIONS
from .fixtures import CASES, actual_value, tolerance


def metadata_expression_value(equation, case):
    """Contraste numérico de la expresión documental, sin eval ni ejecución de código."""
    values = {'age': case['age']}
    for field, symbol in [('creatinine_mg_dl', 'Scr'), ('cystatin_mg_l', 'Scys')]:
        if case[field] is not None:
            values[symbol] = float(case[field])
    values.update({item.symbol: item.values[case['sex']] for item in equation.coefficients})

    def value(node):
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value
        if isinstance(node, ast.Name):
            return values[node.id]
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -value(node.operand)
        if isinstance(node, ast.BinOp):
            a, b = value(node.left), value(node.right)
            if isinstance(node.op, ast.Mult): return a * b
            if isinstance(node.op, ast.Div): return a / b
            if isinstance(node.op, ast.Pow): return a ** b
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and not node.keywords:
            return {'min': min, 'max': max}[node.func.id](*(value(arg) for arg in node.args))
        raise ValueError('Operación no admitida en la expresión de prueba.')

    return value(ast.parse(equation.expression, mode='eval').body)


class EquationsTests(unittest.TestCase):
    def test_raw_values_against_frozen_reference(self):
        # Se exige al menos el formato binario de doble precisión para las ecuaciones.
        self.assertGreaterEqual(sys.float_info.mant_dig, 53)
        self.assertGreaterEqual(sys.float_info.max_exp, 1024)
        self.assertEqual(len(CASES), 126)
        self.assertEqual(len({case['id'] for case in CASES}), len(CASES))
        for case in CASES:
            expected = float(case['expected_value'])
            actual = actual_value(case)
            allowed = tolerance(expected)
            OBSERVATIONS.append({'kind': 'raw', 'id': case['id'], 'method': case['method'],
                                 'inputs': {name: case[name] for name in ['age', 'sex', 'creatinine_mg_dl', 'cystatin_mg_l']},
                                 'expected': case['expected_value'], 'actual': actual,
                                 'difference': abs(actual - expected), 'tolerance': allowed,
                                 'source_ids': case['source_ids']})
            with self.subTest(case=case['id']):
                self.assertLessEqual(abs(actual - expected), allowed, f'{case}: obtenido={actual}')
                self.assertEqual(egfr.gfr_category(actual), case['expected_category'])
                equation = get_metadata().equations[case['method']]
                documented = metadata_expression_value(equation, case)
                self.assertLessEqual(abs(documented - expected), allowed, f'Expresión documental de {case["id"]}')
                self.assertEqual(egfr.gfr_category(documented), case['expected_category'])

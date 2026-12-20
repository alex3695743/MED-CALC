"""Ejecuta las pruebas locales por especialidad, calculadora o grupo."""

import argparse
import sys
import unittest
from pathlib import Path

from .common.reporting import OBSERVATIONS, ReportResult, build_report, save_report

TESTS = Path(__file__).resolve().parent
REPORTS = TESTS / 'reports'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--strict', action='store_true', help='Falla también por discrepancias conocidas o pruebas omitidas.')
    parser.add_argument('--specialty', help='Especialidad, por ejemplo nephrology')
    parser.add_argument('--calculator', help='Calculadora, por ejemplo egfr')
    parser.add_argument('--group', help='Nombre del grupo sin el prefijo test_')
    args = parser.parse_args()
    selected = {}
    for path in sorted(TESTS.glob('*/*/test_*.py')):
        specialty, calculator = path.parent.relative_to(TESTS).parts
        if args.specialty and specialty != args.specialty:
            continue
        if args.calculator and calculator != args.calculator:
            continue
        if args.group and path.stem != 'test_' + args.group:
            continue
        selected.setdefault(path.parent, []).append(path.stem)
    if not selected:
        parser.error('No hay pruebas para los filtros indicados.')

    summaries = {}
    for directory, groups in selected.items():
        relative = directory.relative_to(TESTS)
        package = '.'.join(('tests', *relative.parts))
        suite = unittest.defaultTestLoader.loadTestsFromNames(
            [f'{package}.{name}' for name in groups])
        if not suite.countTestCases():
            parser.error(f'No se encontraron métodos de prueba en {package}.')
        OBSERVATIONS.clear()
        result = unittest.TextTestRunner(verbosity=2, resultclass=ReportResult).run(suite)
        report = build_report(result, directory, args.strict)
        report['groups'] = [name.removeprefix('test_') for name in groups]
        report['calculator'] = directory.name
        report['specialty'] = directory.parent.name
        summaries[relative.as_posix()] = report
        destination = REPORTS / relative
        if args.group:
            destination = destination / 'groups' / args.group
        save_report(destination, report)

    exit_code = max(report['exit_code'] for report in summaries.values())
    if not (args.group or args.specialty or args.calculator):
        # Conservar el formato histórico mientras exista una única calculadora.
        if len(summaries) == 1:
            save_report(REPORTS, next(iter(summaries.values())))
        else:
            statuses = {item['status'] for item in summaries.values()}
            status = 'FAILED' if 'FAILED' in statuses else (
                'PASSED' if statuses == {'PASSED'} else 'WITH_KNOWN_DISCREPANCY')
            save_report(REPORTS, {'status': status, 'exit_code': exit_code, 'calculators': summaries})
    return exit_code


if __name__ == '__main__':
    sys.exit(main())

import json
import platform
import unittest
from collections import Counter
from datetime import datetime, timezone

from .integrity import digest, tested_files

OBSERVATIONS = []


class ReportResult(unittest.TextTestResult):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.events = []

    def addSubTest(self, test, subtest, error):
        super().addSubTest(test, subtest, error)
        self.events.append({'id': str(subtest), 'status': 'passed' if error is None else 'failed',
                            'detail': '' if error is None else self._exc_info_to_string(error, test)})

    def addSuccess(self, test):
        super().addSuccess(test)
        self.events.append({'id': test.id(), 'status': 'passed'})

    def addFailure(self, test, error):
        super().addFailure(test, error)
        self.events.append({'id': test.id(), 'status': 'failed', 'detail': self._exc_info_to_string(error, test)})

    def addError(self, test, error):
        super().addError(test, error)
        self.events.append({'id': test.id(), 'status': 'error', 'detail': self._exc_info_to_string(error, test)})

    def addExpectedFailure(self, test, error):
        super().addExpectedFailure(test, error)
        self.events.append({'id': test.id(), 'status': 'known_discrepancy', 'detail': self._exc_info_to_string(error, test)})

    def addUnexpectedSuccess(self, test):
        super().addUnexpectedSuccess(test)
        self.events.append({'id': test.id(), 'status': 'unexpected_success', 'detail': 'Revisar la marca expectedFailure.'})

    def addSkip(self, test, reason):
        super().addSkip(test, reason)
        self.events.append({'id': test.id(), 'status': 'skipped', 'detail': reason})


def build_report(result, directory, strict):
    sources = json.loads((directory / 'data/sources.json').read_text(encoding='utf-8'))
    observations = OBSERVATIONS.copy()
    counts = Counter(row['kind'] for row in observations)
    raw = [row for row in observations if row['kind'] == 'raw']
    status = 'FAILED'
    if result.wasSuccessful():
        status = 'WITH_KNOWN_DISCREPANCY' if result.expectedFailures or result.skipped else 'PASSED'
    exit_code = int(not result.wasSuccessful() or (strict and bool(result.expectedFailures or result.skipped)))
    report = {
        'generated_at_utc': datetime.now(timezone.utc).isoformat(),
        'status': status,
        'strict_mode': strict,
        'exit_code': exit_code,
        'python': platform.python_version(), 'platform': platform.platform(),
        'reference_set_version': sources['reference_set_version'],
        'clinical_signoff': sources['review']['clinical_signoff'],
        'test_methods': result.testsRun,
        'observations_by_kind': dict(counts),
        'events_by_status': dict(Counter(event['status'] for event in result.events)),
        'maximum_raw_absolute_error': max((row['difference'] for row in raw), default=None),
        'events': result.events, 'observations': observations,
        'tested_files_sha256': tested_files(),
        'evidence_manifest_sha256': digest(directory / 'data/sha256.json'),
    }
    for key in ('pending_criteria', 'input_validation', 'discrepancy_rule',
                'units_and_precision', 'albuminuria_assessment'):
        if key in sources:
            report[key] = sources[key]
    return report


def save_report(directory, report):
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / 'latest-report.json'
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'Informe: {path}')

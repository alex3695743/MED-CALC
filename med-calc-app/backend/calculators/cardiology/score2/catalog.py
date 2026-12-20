from .countries import COUNTRIES

AGES = {'SCORE2': (40, 69), 'SCORE2-OP': (70, 89), 'SCORE2-Diabetes': (40, 69)}
METADATA = {
    'calculator_id': 'score2', 'version': '0.4.0', 'horizon_years': 10,
    'stage': 'calculation_preview', 'clinical_signoff': 'pending',
    'age_ranges': AGES, 'countries': COUNTRIES,
    'references': {
        'SCORE2': ['10.1093/eurheartj.ehab309', '10.1093/eurheartj.ehab761'],
        'SCORE2-OP': ['10.1093/eurheartj.ehab312'],
        'SCORE2-Diabetes': ['10.1093/eurheartj.ehad260'],
        'regions': '10.1093/eurheartj.ehab484',
        'eligibility': ['10.1093/eurheartj.ehaf190', '10.1093/eurheartj.ehad192'],
        'hba1c': 'https://ngsp.org/ifccngsp.asp',
    },
    'op_precision': 'verified_cambridge_table_3',
    'op_supplement': 'https://api.repository.cam.ac.uk/server/api/core/bitstreams/9b6ae3ce-c7a3-4cdc-90e2-4222adf48505/content',
    'op_calibration': 'tables_1_and_2_conflict_with_examples_in_table_3',
    'op_secondary_source': 'https://rdrr.io/cran/RiskScorescvd/src/R/11_SCORE2_func.R',
}

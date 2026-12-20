BASE = dict(age=55, sex='M', country='ES', smoker=False, diabetes='none', sbp_mmhg=140,
            total_cholesterol=220, hdl_cholesterol=50, cholesterol_unit='mg/dL',
            ascvd=False, familial_hypercholesterolemia=False, chronic_kidney_disease=False,
            lipid_lowering_therapy=False)
DM = dict(BASE, diabetes='type2', age_at_diagnosis=50, hba1c=53, hba1c_unit='mmol/mol',
          egfr=80, egfr_source='CKD-EPI 2009', severe_target_organ_damage=False)

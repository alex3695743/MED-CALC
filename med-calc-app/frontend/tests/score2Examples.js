import { empty } from '../src/calculators/cardiology/score2/score2Config.js'

// Solo datos de entrada. Los resultados siempre proceden del motor de cálculo.
const base = {
  ...empty, age: '55', sex: 'Hombre', country: 'España', smoking: 'No',
  diabetes: 'No', pressure: '140', total: '220', hdl: '50',
  ascvd: 'No', familial_hypercholesterolemia: 'No',
  chronic_kidney_disease: 'No', lipid_lowering_therapy: 'No',
}
const older = {
  ...base, age: '75', smoking: 'Sí', unit: 'mmol/L', total: '5.5', hdl: '1.3',
}

export const examples = [
  base, { ...base, smoking: 'Sí' }, older, { ...older, sex: 'Mujer' },
  { ...base, diabetes: 'Sí', diagnosis: '50', hba1c: '53', filtration: '80',
    source: 'CKD-EPI 2009', severe_target_organ_damage: 'No' },
]

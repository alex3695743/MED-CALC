import { useCalculation } from '../../../components/calculator/useCalculation.js'
import { calculateEgfr } from '../../../api/egfr.js'

const fieldNames = {
  age: 'age', sex: 'sex', creatinine_mg_dl: 'creatinine', creatinine_umol_l: 'creatinine',
  cystatin_mg_l: 'cystatin', acr_mg_g: 'acr',
}

export function useEgfrCalculation() {
  return useCalculation(calculateEgfr, fieldNames)
}

import intervals from '../../../../../backend/calculators/cardiology/score2/review_intervals.json' with { type: 'json' }
import { parseBiomarker } from '../../../components/calculator/parseBiomarker.js'
import { fieldNames } from './score2Config.js'

export const reviewLabels = {
  sbp_mmhg: 'Presión arterial sistólica',
  total_cholesterol: 'Colesterol total',
  hdl_cholesterol: 'Colesterol HDL',
  hba1c: 'HbA1c',
  egfr: 'Filtrado glomerular estimado',
}

const backendFields = Object.fromEntries(Object.entries(fieldNames).map(([field, input]) => [input, field]))

export function reviewMessage({ lower, upper, unit }) {
  return `Valor fuera del intervalo de revisión de ${lower.toLocaleString('es-ES')}–${upper.toLocaleString('es-ES')} ${unit}. Comprueba el dato y la unidad.`
}

export function score2ReviewWarning(name, value, unit) {
  const limits = intervals[backendFields[name]]?.[unit]
  const number = parseBiomarker(value)
  if (limits && Number.isFinite(number) && number > 0) {
    const [lower, upper] = limits
    if (number < lower || number > upper) return reviewMessage({ lower, upper, unit })
  }
}

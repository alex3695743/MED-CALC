export const methods = [
  { id: 'creatinine', label: 'Creatinina', equation: 'CKD-EPI 2021', markers: ['creatinine'] },
  { id: 'cystatin', label: 'Cistatina C', equation: 'CKD-EPI 2012', markers: ['cystatin'] },
  { id: 'combined', label: 'Combinada', equation: 'CKD-EPI 2021', markers: ['creatinine', 'cystatin'] },
]

export function parseBiomarker(value) {
  const normalized = value.trim().replace(',', '.')
  return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized) ? Number(normalized) : NaN
}

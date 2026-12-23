export function parseBiomarker(value) {
  const normalized = value.trim().replace(',', '.')
  return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized) ? Number(normalized) : NaN
}

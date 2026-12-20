import { Capacitor } from '@capacitor/core'
import { requestAndroid } from './android.js'
import { ApiError, requestJson } from './client.js'

export async function calculateScore2(input, { signal } = {}) {
  const result = Capacitor.getPlatform() === 'android'
    ? await requestAndroid('calculateScore2', { payload: JSON.stringify(input) }, signal)
    : await requestJson('/score2', { method: 'POST', body: input, signal })
  if (result?.trace?.calculator_id !== 'score2' || !Number.isFinite(result.display_percent)
      || typeof result.applicability?.informational_only !== 'boolean'
      || !Array.isArray(result.applicability.exclusions) || !Array.isArray(result.warnings)
      || !Array.isArray(result.clinical_assessment?.reasons)
      || (result.applicability.informational_only && (!result.warnings.length || !result.clinical_assessment.reasons.length))
      || !Array.isArray(result.categories) || !result.categories.length || !result.trace.terms) {
    throw new ApiError('El motor devolvió un resultado incompleto. Vuelve a calcular.', { kind: 'response' })
  }
  return result
}

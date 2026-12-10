import { Capacitor, registerPlugin } from '@capacitor/core'
import { ApiError, requestJson } from './client.js'

const medCalc = registerPlugin('MedCalc')
const localError = 'El motor de cálculo local no está disponible. Inténtalo de nuevo.'

async function requestAndroid(operation, options, signal) {
  signal?.throwIfAborted()
  let response
  try {
    const result = await medCalc[operation](options)
    response = JSON.parse(result.json)
  } catch (cause) {
    signal?.throwIfAborted()
    throw new ApiError(localError, { kind: 'response', cause })
  }
  signal?.throwIfAborted()
  if (response.status !== 200) {
    throw new ApiError(localError, { kind: 'response', status: response.status, data: response.data })
  }
  return response.data
}

export function getCalculatorMetadata({ signal } = {}) {
  if (Capacitor.getPlatform() === 'android') {
    return requestAndroid('getMetadata', {}, signal)
  }
  return requestJson('/metadata', { signal })
}

/** Recibe el payload validado y convertido a números por el formulario. */
export function calculateEgfr(input, { signal } = {}) {
  if (Capacitor.getPlatform() === 'android') {
    return requestAndroid('calculate', { payload: JSON.stringify(input) }, signal)
  }
  return requestJson('/egfr', { method: 'POST', body: input, signal })
}

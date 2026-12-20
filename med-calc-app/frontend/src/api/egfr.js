import { Capacitor } from '@capacitor/core'
import { requestAndroid } from './android.js'
import { requestJson } from './client.js'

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

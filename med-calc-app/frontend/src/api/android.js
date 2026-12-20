import { registerPlugin } from '@capacitor/core'
import { ApiError } from './client.js'

const medCalc = registerPlugin('MedCalc')
const localError = 'El motor de cálculo local no está disponible. Inténtalo de nuevo.'

export async function requestAndroid(operation, options, signal) {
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

import assert from 'node:assert/strict'
import test from 'node:test'

const calls = []
let nativeResponse
globalThis.androidBridge = {}
globalThis.Capacitor = {
  PluginHeaders: [{
    name: 'MedCalc',
    methods: ['calculate', 'getMetadata'].map(name => ({ name, rtype: 'promise' })),
  }],
  async nativePromise(plugin, method, options) {
    calls.push({ plugin, method, options })
    return { json: JSON.stringify(await nativeResponse) }
  },
}
globalThis.fetch = () => assert.fail('Android no debe recurrir al transporte HTTP')

const { calculateEgfr, getCalculatorMetadata } = await import('../src/api/egfr.js')

test('Android obtiene metadatos y envía el cálculo por el plugin local', async () => {
  const metadata = { calculator_id: 'N1-eGFR-CKD-EPI' }
  nativeResponse = { status: 200, data: metadata }
  assert.deepEqual(await getCalculatorMetadata(), metadata)

  const input = { age: 62, sex: 'F', method: 'creatinine', creatinine_umol_l: 106.08 }
  const result = { category: 'G3a' }
  nativeResponse = { status: 200, data: result }
  assert.deepEqual(await calculateEgfr(input), result)
  assert.deepEqual(calls.splice(0), [
    { plugin: 'MedCalc', method: 'getMetadata', options: {} },
    { plugin: 'MedCalc', method: 'calculate', options: { payload: JSON.stringify(input) } },
  ])
})

test('Android conserva los errores por campo y descarta respuestas canceladas', async () => {
  const failure = { errors: { age: 'Edad fuera del intervalo.' } }
  nativeResponse = { status: 422, data: failure }
  await assert.rejects(() => calculateEgfr({}), { name: 'ApiError', status: 422, data: failure })

  const controller = new AbortController()
  const { promise, resolve } = Promise.withResolvers()
  nativeResponse = promise
  const pending = calculateEgfr({}, { signal: controller.signal })
  controller.abort()
  resolve({ status: 200, data: {} })
  await assert.rejects(pending, { name: 'AbortError' })
})

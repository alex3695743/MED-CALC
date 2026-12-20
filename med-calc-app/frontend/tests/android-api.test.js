import assert from 'node:assert/strict'
import test from 'node:test'

const calls = []
let nativeResponse
globalThis.androidBridge = {}
globalThis.Capacitor = {
  PluginHeaders: [{
    name: 'MedCalc',
    methods: ['calculate', 'getMetadata', 'calculateScore2'].map(name => ({ name, rtype: 'promise' })),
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


test('SCORE2 utiliza el plugin sin HTTP y conserva las exclusiones', async () => {
  const { calculateScore2 } = await import('../src/api/score2.js')
  const input = { age: 75, country: 'ES' }
  const data = { display_percent: 18.6, applicability: { informational_only: false, exclusions: [] },
    clinical_assessment: { reasons: [] }, warnings: [], categories: [{}], trace: { calculator_id: 'score2', terms: {} } }
  nativeResponse = { status: 200, data }
  assert.deepEqual(await calculateScore2(input), data)
  assert.deepEqual(calls.at(-1), {
    plugin: 'MedCalc', method: 'calculateScore2', options: { payload: JSON.stringify(input) },
  })
  const informational = { ...data, applicability: { informational_only: true, exclusions: ['ascvd'] },
    clinical_assessment: { level: 'very_high', reasons: [{ code: 'ascvd' }] }, warnings: ['Solo informativo'] }
  nativeResponse = { status: 200, data: informational }
  assert.deepEqual(await calculateScore2(input), informational)
  const failure = { pending: ['ascvd'] }
  nativeResponse = { status: 422, data: failure }
  await assert.rejects(() => calculateScore2(input), { status: 422, data: failure })
})

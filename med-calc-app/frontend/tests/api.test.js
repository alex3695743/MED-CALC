import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError, createApiClient } from '../src/api/client.js'
import { calculateEgfr, getCalculatorMetadata } from '../src/api/egfr.js'

const json = (data, status = 200) => Response.json(data, { status })

function waitForAbort(signal) {
  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
}

test('resuelve las rutas locales y remotas sin duplicar barras ni perder el prefijo', async () => {
  for (const [baseUrl, expected] of [
    [undefined, '/api/metadata'],
    ['  ', '/api/metadata'],
    ['/api/', '/api/metadata'],
    ['https://backend.example/med-calc/api///', 'https://backend.example/med-calc/api/metadata'],
  ]) {
    const request = createApiClient({ baseUrl, fetchImpl: async (url, options) => {
      assert.equal(url, expected)
      assert.equal(options.method, 'GET')
      assert.equal(options.headers.Accept, 'application/json')
      assert.equal(options.headers['Content-Type'], undefined)
      assert.equal(options.body, undefined)
      return json({ calculator_id: 'N1-eGFR-CKD-EPI' })
    } })
    assert.deepEqual(await request('/metadata'), { calculator_id: 'N1-eGFR-CKD-EPI' })
  }
})

test('las operaciones públicas envían los datos sin alterar valores, unidades o metadatos', async (t) => {
  const payloads = [
    { age: 62, sex: 'F', method: 'creatinine', creatinine_mg_dl: 1.2 },
    { age: 45, sex: 'M', method: 'cystatin', cystatin_mg_l: 0.9 },
    { age: 45, sex: 'M', method: 'combined', creatinine_umol_l: 88.4, cystatin_mg_l: 0.9, acr_mg_g: 0 },
  ]
  const metadata = { application: { version: 'test' }, equations: {} }
  const result = { value: 51.234, category: 'G3a', trace: { inputs: payloads[0] } }
  let call = 0
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === '/api/metadata') {
      assert.equal(options.method, 'GET')
      return json(metadata)
    }
    assert.equal(url, '/api/egfr')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers['Content-Type'], 'application/json')
    assert.deepEqual(JSON.parse(options.body), payloads[call++])
    return json(result)
  })
  assert.deepEqual(await getCalculatorMetadata(), metadata)
  for (const payload of payloads) assert.deepEqual(await calculateEgfr(payload), result)
  assert.equal(call, 3)
})

test('conserva los errores 422 por campo y el detalle general de FastAPI', async () => {
  for (const failure of [
    { detail: 'Revisa la creatinina.', errors: { creatinine_umol_l: 'Introduce un valor positivo.' } },
    { detail: 'Revisa la magnitud y las unidades de los datos.' },
  ]) {
    const request = createApiClient({ fetchImpl: async () => json(failure, 422) })
    await assert.rejects(request('/egfr', { method: 'POST', body: {} }), (error) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.kind, 'http')
      assert.equal(error.status, 422)
      assert.deepEqual(error.data, failure)
      return true
    })
  }
})

test('un error HTTP conserva el estado sin mostrar detalles internos del servidor', async () => {
  const request = createApiClient({ fetchImpl: async () => json({ detail: 'Internal traceback' }, 500) })
  await assert.rejects(request('/egfr'), (error) => {
    assert.equal(error.status, 500)
    assert.equal(error.kind, 'http')
    assert.doesNotMatch(error.message, /traceback/)
    return true
  })
})

test('gestiona las respuestas HTML de proxies y el JSON inválido', async () => {
  for (const [body, status, kind] of [
    ['<html>Bad gateway</html>', 502, 'http'],
    ['<html>Invalid request</html>', 422, 'http'],
    ['{invalid json', 200, 'response'],
  ]) {
    const request = createApiClient({ fetchImpl: async () => new Response(body, { status }) })
    await assert.rejects(request('/egfr'), (error) => {
      assert.equal(error.status, status)
      assert.equal(error.kind, kind)
      assert.equal(error.data, undefined)
      assert.doesNotMatch(error.message, /html|gateway|invalid json/)
      return true
    })
  }
})

test('distingue la falta de conexión de un error HTTP', async () => {
  const request = createApiClient({ fetchImpl: async () => { throw new TypeError('Failed to fetch') } })
  await assert.rejects(request('/metadata'), (error) => {
    assert.equal(error.kind, 'network')
    assert.equal(error.status, undefined)
    return true
  })
})

test('no envía una consulta que ya estaba cancelada', async () => {
  const controller = new AbortController()
  controller.abort()
  const request = createApiClient({ fetchImpl: () => assert.fail('No debe enviar la petición') })
  await assert.rejects(request('/egfr', { signal: controller.signal }), { name: 'AbortError' })
})

test('propaga la cancelación del usuario sin convertirla en un error de servicio', async () => {
  const controller = new AbortController()
  let transportSignal
  const request = createApiClient({ fetchImpl: (url, { signal }) => {
    transportSignal = signal
    return waitForAbort(signal)
  } })
  const rejected = assert.rejects(request('/egfr', { signal: controller.signal }), { name: 'AbortError' })
  controller.abort()
  await rejected
  assert.equal(transportSignal.aborted, true)
})

test('descarta una respuesta que termina de leerse después de cancelar la consulta', async () => {
  const controller = new AbortController()
  let finishBody
  let bodyStarted
  const started = new Promise((resolve) => { bodyStarted = resolve })
  const request = createApiClient({ fetchImpl: async () => ({
    ok: true, status: 200,
    json: () => { bodyStarted(); return new Promise((resolve) => { finishBody = resolve }) },
  }) })
  const rejected = assert.rejects(request('/egfr', { signal: controller.signal }), { name: 'AbortError' })
  await started
  controller.abort()
  finishBody({ value: 90 })
  await rejected
})

test('limita la espera a 15 segundos sin marcar como cancelada la señal de la pantalla', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const controller = new AbortController()
  let transportSignal
  const request = createApiClient({ fetchImpl: (url, { signal }) => {
    transportSignal = signal
    return waitForAbort(signal)
  } })
  const rejected = assert.rejects(request('/egfr', { signal: controller.signal }), (error) => {
    assert.equal(error.kind, 'timeout')
    assert.match(error.message, /tardado demasiado/)
    return true
  })
  t.mock.timers.tick(14_999)
  assert.equal(transportSignal.aborted, false)
  t.mock.timers.tick(1)
  await rejected
  assert.equal(controller.signal.aborted, false)
})

test('el tiempo máximo incluye la lectura del cuerpo, no solo recibir las cabeceras', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let bodyStarted
  const started = new Promise((resolve) => { bodyStarted = resolve })
  const request = createApiClient({ fetchImpl: async (url, { signal }) => ({
    ok: true, status: 200,
    json: () => { bodyStarted(); return waitForAbort(signal) },
  }) })
  const rejected = assert.rejects(request('/egfr'), (error) => error.kind === 'timeout')
  await started
  t.mock.timers.tick(15_000)
  await rejected
})

test('libera el temporizador y el listener tras el éxito o un error HTTP', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const status of [200, 500]) {
    const controller = new AbortController()
    let transportSignal
    const request = createApiClient({ fetchImpl: async (url, { signal }) => {
      transportSignal = signal
      return json({}, status)
    } })
    if (status === 200) await request('/egfr', { signal: controller.signal })
    else await assert.rejects(request('/egfr', { signal: controller.signal }), ApiError)
    controller.abort()
    t.mock.timers.tick(15_000)
    assert.equal(transportSignal.aborted, false)
  }
})

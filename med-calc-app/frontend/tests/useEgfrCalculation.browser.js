import { act, createElement, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { useEgfrCalculation } from '../src/calculators/nephrology/egfr/useEgfrCalculation.js'

// Estas pruebas montan React en un DOM real. Ejecutar mediante pnpm test:hooks.
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const tests = []
const test = (name, run) => tests.push({ name, run })
function assert(condition, message = 'No se cumple la condición esperada') {
  if (!condition) throw new Error(message)
}
function equal(actual, expected) {
  assert(JSON.stringify(actual) === JSON.stringify(expected),
    `Esperado ${JSON.stringify(expected)}, recibido ${JSON.stringify(actual)}`)
}
const input = { age: 62, sex: 'F', method: 'creatinine', creatinine_mg_dl: 1.2 }

async function mount() {
  const originalFetch = globalThis.fetch
  const originalRaf = globalThis.requestAnimationFrame
  const originalCancelRaf = globalThis.cancelAnimationFrame
  const container = document.createElement('div')
  document.querySelector('#fixture').append(container)
  const root = createRoot(container)
  const requests = []
  const fieldErrors = []
  const frames = new Map()
  let nextFrame = 0
  let hook
  let mounted = true
  globalThis.requestAnimationFrame = (callback) => {
    const id = ++nextFrame
    frames.set(id, callback)
    return id
  }
  globalThis.cancelAnimationFrame = (id) => frames.delete(id)
  // El transporte simulado puede responder después de abortar: probamos ese caso.
  globalThis.fetch = (url, options) => new Promise((resolve, reject) => {
    requests.push({ url, options, resolve, reject })
  })

  function Harness() {
    hook = useEgfrCalculation()
    return createElement('div', null,
      createElement('button', { id: 'outside' }, 'Fuera del resultado'),
      createElement('div', { id: 'panel', ref: hook.panelRef, tabIndex: -1 },
        JSON.stringify(hook.calculation)),
    )
  }
  await act(async () => root.render(createElement(StrictMode, null, createElement(Harness))))
  const panel = container.querySelector('#panel')
  const outside = container.querySelector('#outside')
  outside.focus()
  const unmount = async () => {
    if (mounted) {
      await act(async () => root.unmount())
      mounted = false
    }
  }
  return {
    get current() { return hook },
    requests, fieldErrors, frames, panel, outside,
    async start(payload = input) {
      let done
      await act(async () => { done = hook.calculate(payload, (errors) => fieldErrors.push(errors)) })
      return { request: requests.at(-1), done }
    },
    async respond(job, data, status = 200) {
      await act(async () => {
        job.request.resolve(Response.json(data, { status }))
        await job.done
      })
    },
    async fail(job) {
      await act(async () => {
        job.request.reject(new TypeError('Failed to fetch'))
        await job.done
      })
    },
    async clear() { await act(async () => hook.clearResult()) },
    async flushFocus() {
      const callbacks = [...frames.values()]
      frames.clear()
      await act(async () => callbacks.forEach((callback) => callback(performance.now())))
    },
    unmount,
    async dispose() {
      try { await unmount() } finally {
        globalThis.fetch = originalFetch
        globalThis.requestAnimationFrame = originalRaf
        globalThis.cancelAnimationFrame = originalCancelRaf
        container.remove()
      }
    },
  }
}

test('Estado inicial, carga, resultado y foco con StrictMode', async (h) => {
  equal(h.current.calculation, {})
  const job = await h.start()
  equal(h.current.calculation, { pending: true })
  equal(JSON.parse(job.request.options.body), input)
  const result = { value: 51.234, category: 'G3a', trace: { inputs: input } }
  await h.respond(job, result)
  equal(h.current.calculation, { result })
  assert(document.activeElement === h.outside)
  await h.flushFocus()
  assert(document.activeElement === h.panel, 'El foco debe pasar al panel al terminar')
})

test('Errores 422 asociados a los campos del formulario', async (h) => {
  for (const creatinineField of ['creatinine_mg_dl', 'creatinine_umol_l']) {
    const job = await h.start()
    await h.respond(job, {
      detail: 'Revisa los datos.',
      errors: { age: 'Edad incorrecta.', sex: 'Sexo incorrecto.',
        [creatinineField]: 'Creatinina incorrecta.', cystatin_mg_l: 'Cistatina incorrecta.',
        acr_mg_g: 'CAC incorrecto.', unknown: 'No mostrar.', request: 'No es un campo.', method: 42 },
    }, 422)
    equal(h.fieldErrors.at(-1), { age: 'Edad incorrecta.', sex: 'Sexo incorrecto.',
      creatinine: 'Creatinina incorrecta.', cystatin: 'Cistatina incorrecta.', acr: 'CAC incorrecto.' })
    equal(h.current.calculation, { error: 'Revisa los datos.' })
    await h.flushFocus()
    assert(document.activeElement === h.panel)
  }
})

test('Errores 422 generales y detalle no textual', async (h) => {
  const first = await h.start()
  await h.respond(first, { detail: 'Revisa la magnitud.' }, 422)
  equal(h.fieldErrors.at(-1), {})
  equal(h.current.calculation, { error: 'Revisa la magnitud.' })
  const second = await h.start()
  await h.respond(second, { detail: [{ msg: 'Validation error' }] }, 422)
  equal(h.current.calculation, { error: 'Revisa las entradas indicadas y sus unidades.' })
})

test('Un fallo de red termina la carga y permite volver a calcular', async (h) => {
  const failed = await h.start()
  await h.fail(failed)
  equal(h.current.calculation, { error: 'El servicio de cálculo no está disponible. Inténtalo de nuevo.' })
  equal(h.fieldErrors, [])
  const retry = await h.start()
  equal(h.current.calculation, { pending: true })
  await h.respond(retry, { value: 90 })
  equal(h.current.calculation, { result: { value: 90 } })
})

test('Limpiar cancela y descarta un resultado tardío', async (h) => {
  const job = await h.start()
  await h.clear()
  assert(job.request.options.signal.aborted)
  equal(h.current.calculation, {})
  await h.respond(job, { value: 10 })
  equal(h.current.calculation, {})
  equal(h.frames.size, 0)
  equal(h.fieldErrors, [])
})

test('Una consulta nueva conserva su resultado aunque la anterior termine después', async (h) => {
  const first = await h.start()
  const second = await h.start({ ...input, age: 45 })
  assert(first.request.options.signal.aborted)
  assert(!second.request.options.signal.aborted)
  await h.respond(second, { value: 95 })
  await h.respond(first, { value: 15 })
  equal(h.current.calculation, { result: { value: 95 } })
  equal(h.frames.size, 1)
})

test('Un error 422 de la consulta anterior no modifica los campos ni la nueva carga', async (h) => {
  const first = await h.start()
  const second = await h.start()
  await h.respond(first, { detail: 'Error antiguo.', errors: { age: 'Edad incorrecta.' } }, 422)
  equal(h.current.calculation, { pending: true })
  equal(h.fieldErrors, [])
  equal(h.frames.size, 0)
  await h.respond(second, { value: 95 })
  equal(h.current.calculation, { result: { value: 95 } })
})

test('Limpiar también elimina un resultado terminado y su foco pendiente', async (h) => {
  const job = await h.start()
  await h.respond(job, { value: 90 })
  equal(h.frames.size, 1)
  await h.clear()
  equal(h.current.calculation, {})
  equal(h.frames.size, 0)
  await h.flushFocus()
  assert(document.activeElement === h.outside)
})

test('Una consulta nueva cancela el foco pendiente de la anterior', async (h) => {
  const first = await h.start()
  await h.respond(first, { value: 90 })
  equal(h.frames.size, 1)
  const second = await h.start()
  equal(h.frames.size, 0)
  await h.flushFocus()
  assert(document.activeElement === h.outside)
  await h.respond(second, { value: 95 })
  await h.flushFocus()
  assert(document.activeElement === h.panel)
})

test('Desmontar cancela la petición e ignora errores tardíos', async (h) => {
  const job = await h.start()
  await h.unmount()
  assert(job.request.options.signal.aborted)
  await h.respond(job, { detail: 'Error antiguo.', errors: { age: 'Edad incorrecta.' } }, 422)
  equal(h.fieldErrors, [])
  equal(h.frames.size, 0)
})

test('Desmontar elimina el foco que aún no se ha ejecutado', async (h) => {
  const job = await h.start()
  await h.respond(job, { value: 90 })
  equal(h.frames.size, 1)
  await h.unmount()
  equal(h.frames.size, 0)
})

async function runTests() {
  let failures = 0
  for (const { name, run } of tests) {
    const row = document.createElement('li')
    document.querySelector('#results').append(row)
    let harness
    try {
      harness = await mount()
      await run(harness)
      row.textContent = `OK: ${name}`
    } catch (error) {
      failures++
      row.textContent = `ERROR: ${name} — ${error.message}`
      console.error(name, error)
    } finally {
      await harness?.dispose()
    }
  }
  const status = document.querySelector('#status')
  status.textContent = `${tests.length - failures}/${tests.length} pruebas superadas; ${failures} fallos.`
  status.dataset.result = failures ? 'failed' : 'passed'
}
runTests().catch((error) => {
  const status = document.querySelector('#status')
  status.textContent = `Error al ejecutar las pruebas: ${error.message}`
  status.dataset.result = 'failed'
  console.error(error)
})

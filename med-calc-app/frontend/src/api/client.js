const DEFAULT_TIMEOUT_MS = 15_000
const SERVICE_ERROR = 'El servicio de cálculo no está disponible. Inténtalo de nuevo.'

/** Conserva el estado HTTP y el JSON de error sin exponer respuestas HTML al usuario. */
export class ApiError extends Error {
  constructor(message, { kind, status, data, cause } = {}) {
    super(message, { cause })
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.data = data
  }
}

/** La base incluye el prefijo de la API: /api o https://servidor.example/api. */
export function createApiClient({
  baseUrl = import.meta.env?.VITE_API_BASE_URL || '/api',
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = (...args) => fetch(...args),
} = {}) {
  const base = (baseUrl.trim() || '/api').replace(/\/+$/, '')

  return async function requestJson(path, { method = 'GET', body, signal } = {}) {
    // Una consulta cancelada antes de empezar no debe llegar al servidor.
    signal?.throwIfAborted()
    const request = new AbortController()
    const cancel = () => request.abort(signal.reason)
    signal?.addEventListener('abort', cancel, { once: true })
    const timer = setTimeout(() => request.abort(new ApiError(
      'El servicio de cálculo ha tardado demasiado en responder. Inténtalo de nuevo.',
      { kind: 'timeout' },
    )), timeoutMs)

    try {
      const response = await fetchImpl(`${base}/${path.replace(/^\/+/, '')}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        signal: request.signal,
      })
      let data
      try {
        data = await response.json()
      } catch (cause) {
        // Un proxy puede devolver HTML incluso cuando la API espera JSON.
        throw new ApiError(SERVICE_ERROR, {
          kind: response.ok ? 'response' : 'http', status: response.status, cause,
        })
      }
      request.signal.throwIfAborted()
      if (!response.ok) {
        throw new ApiError(SERVICE_ERROR, { kind: 'http', status: response.status, data })
      }
      return data
    } catch (error) {
      // La cancelación del usuario tiene prioridad y la pantalla la ignora.
      signal?.throwIfAborted()
      request.signal.throwIfAborted()
      if (error instanceof ApiError) throw error
      throw new ApiError(SERVICE_ERROR, { kind: 'network', cause: error })
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
    }
  }
}

export const requestJson = createApiClient()

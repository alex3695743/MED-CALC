import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/client.js'
/** Gestiona una sola consulta vigente. El formulario entrega el payload ya convertido. */
export function useCalculation(send, fieldNames, explain) {
  const [calculation, setCalculation] = useState({})
  const requestRef = useRef(null)
  const focusFrameRef = useRef(null)
  const panelRef = useRef(null)

  const cancelPending = useCallback(() => {
    requestRef.current?.abort()
    requestRef.current = null
    if (focusFrameRef.current !== null) {
      cancelAnimationFrame(focusFrameRef.current)
      focusFrameRef.current = null
    }
  }, [])

  useEffect(() => cancelPending, [cancelPending])

  const clearResult = useCallback(() => {
    cancelPending()
    setCalculation({})
  }, [cancelPending])

  const calculate = useCallback(async (input, setFieldErrors) => {
    cancelPending()
    const request = new AbortController()
    requestRef.current = request
    // Además de abortar el transporte, comprobamos qué consulta sigue vigente.
    const isCurrent = () => requestRef.current === request && !request.signal.aborted
    setCalculation({ pending: true })

    try {
      const result = await send(input, { signal: request.signal })
      if (isCurrent()) setCalculation({ result })
    } catch (error) {
      if (!isCurrent()) return

      if (error instanceof ApiError && error.status === 422 && error.data) {
        const failure = error.data
        const fieldErrors = Object.fromEntries(Object.entries(failure.errors || {})
          .filter(([name, message]) => Object.hasOwn(fieldNames, name) && typeof message === 'string')
          .map(([name, message]) => [fieldNames[name], message]))
        setFieldErrors(fieldErrors)
        setCalculation({ error: explain?.(failure) || (typeof failure.detail === 'string'
          ? failure.detail : 'Revisa las entradas indicadas y sus unidades.') })
      } else {
        setCalculation({ error: error instanceof ApiError
          ? error.message : 'El servicio de cálculo no está disponible. Inténtalo de nuevo.' })
      }
    }

    if (isCurrent()) {
      // Esperamos al siguiente frame para que el panel muestre el nuevo estado.
      focusFrameRef.current = requestAnimationFrame(() => {
        focusFrameRef.current = null
        if (isCurrent()) panelRef.current?.focus()
      })
    }
  }, [cancelPending, send, fieldNames, explain])

  return { calculation, calculate, clearResult, panelRef }
}

import { useEffect, useState } from 'react'
import 'katex/dist/katex.min.css'
import Icon from '../common/Icon.jsx'

const symbolLabels = { age: 'edad', Scr: 'Scr', Scys: 'Scys', kappa: 'κ', alpha: 'α', sex_factor: 'Fₛ' }
const coefficientFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 6 })
const unitLabel = (unit) => unit.replace('1.73', '1,73')

function Formula({ expression }) {
  const [representation, setRepresentation] = useState({})
  useEffect(() => {
    let cancelled = false
    setRepresentation({})
    import('katex').then(({ default: katex }) => {
      const html = katex.renderToString(expression, {
        displayMode: false, output: 'htmlAndMathml', throwOnError: true,
        trust: false, strict: 'error', maxExpand: 1000,
      })
      if (!cancelled) setRepresentation({ html })
    }).catch(() => {
      if (!cancelled) setRepresentation({ error: true })
    })
    return () => { cancelled = true }
  }, [expression])

  if (representation.error) return <p role="status">No se ha podido representar la fórmula. Puedes consultar la ficha técnica y las referencias.</p>
  if (!representation.html) return <p role="status">Cargando ecuación…</p>
  // KaTeX genera este HTML desde la expresión de la API, con comandos externos deshabilitados.
  return <div className="rounded-xl bg-white px-3 py-4 leading-loose text-navy [&_.katex]:text-base"
    dangerouslySetInnerHTML={{ __html: representation.html }} />
}

export default function EquationDetails({ equation }) {
  const [open, setOpen] = useState(false)
  if (!equation?.expression_latex) return null

  return (
    <details className="group mt-3 border-b border-white/15" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 py-2 text-sm font-semibold text-[#aeeae3]">
        Ver ecuación <Icon name="chevron" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      {open && (
        <div className="space-y-4 pb-4 text-sm leading-relaxed text-slate-200">
          <p className="font-semibold text-white">{equation.description}</p>
          <Formula expression={equation.expression_latex} />
          <p>Resultado: <strong>{unitLabel(equation.output_unit)}</strong>.</p>
          <div>
            <h3 className="font-semibold text-white">Variables de la ecuación</h3>
            <dl className="mt-2 space-y-2">
              {equation.variables.map((variable) => (
                <div key={variable.symbol}>
                  <dt className="font-semibold text-white">{symbolLabels[variable.symbol] || variable.symbol} · {variable.unit}</dt>
                  <dd>{variable.description}</dd>
                </div>
              ))}
            </dl>
          </div>
          <table className="w-full table-fixed border-collapse text-left text-xs">
            <caption className="mb-2 text-left text-sm font-semibold text-white">Coeficientes según el sexo de la ecuación</caption>
            <thead>
              <tr className="border-b border-white/25">
                <th scope="col" className="w-1/2 py-2 pr-2">Coeficiente</th>
                <th scope="col" className="px-1 py-2">F · Mujer</th>
                <th scope="col" className="px-1 py-2">M · Hombre</th>
              </tr>
            </thead>
            <tbody>
              {equation.coefficients.map((coefficient) => (
                <tr key={coefficient.symbol} className="border-b border-white/15">
                  <th scope="row" className="py-2 pr-2 font-normal">
                    <span className="block font-semibold text-white">{symbolLabels[coefficient.symbol] || coefficient.symbol}</span>
                    {coefficient.description}<span className="block">{coefficient.unit}</span>
                  </th>
                  <td className="px-1 py-2 align-top tabular-nums">{coefficientFormat.format(coefficient.values.F)}</td>
                  <td className="px-1 py-2 align-top tabular-nums">{coefficientFormat.format(coefficient.values.M)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {equation.notes.map((note) => <p key={note} className="text-xs">{note}</p>)}
          <p className="text-xs">Referencias: {equation.reference_ids.join(', ')}. Enlaces en Información y referencias de la ficha.</p>
        </div>
      )}
    </details>
  )
}

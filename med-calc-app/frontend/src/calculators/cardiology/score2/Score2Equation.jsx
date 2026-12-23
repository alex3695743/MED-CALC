import { useState } from 'react'
import { Formula } from '../../../components/calculator/EquationDetails.jsx'
import Icon from '../../../components/common/Icon.jsx'

const names = {
  age: 'Edad', sbp: 'PAS', smoker: 'Tabaco', diabetes: 'DM2', total: 'Colesterol total',
  hdl: 'HDL', g: 'ln(TFGe)', diagnosis: 'Edad al diagnóstico', hba1c: 'HbA1c',
}
const format = value => value.toLocaleString('es-ES', { maximumFractionDigits: 6 })

const formulaSteps = [
  [String.raw`LP = \sum_i \beta_i x_i`, 'Cada término combina un coeficiente con una variable transformada o una interacción.'],
  [String.raw`\ell = \ln(-\ln S_0) + LP - \mu`, 'S₀ es la supervivencia basal a 10 años y μ es el valor de centrado del predictor.'],
  [String.raw`R_0 = 100[1 - \exp(-\exp(\ell))]`, 'R₀ es el porcentaje de riesgo antes de la recalibración.'],
  [String.raw`\ell_{\mathrm{reg}} = a + b\,\ell`, 'a y b son el intercepto y la pendiente de la recalibración regional.'],
  [String.raw`R = 100[1 - \exp(-\exp(\ell_{\mathrm{reg}}))]`, 'R es el porcentaje de riesgo a 10 años tras la recalibración.'],
]

export default function Score2Equation({ model }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="group mt-3 border-b border-white/15" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 py-2 text-sm font-semibold text-[#aeeae3]">
        Ver ecuación <Icon name="chevron" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      {open && <div className="space-y-4 pb-4 text-sm leading-relaxed text-slate-200">
        <p className="font-semibold text-white">{model} · Riesgo cardiovascular a 10 años</p>
        <p>La estructura de la ecuación es común. Los términos, la supervivencia basal, el centrado y los coeficientes del caso se muestran en el desglose.</p>
        {formulaSteps.map(([expression, description]) => (
          <div key={expression} className="space-y-1">
            <div className="overflow-x-auto rounded-xl"><Formula expression={expression} /></div>
            <p>{description}</p>
          </div>
        ))}
      </div>}
    </details>
  )
}

export function Score2Breakdown({ trace }) {
  const n = trace.normalized_inputs
  return (
    <details className="group mt-5 border-t border-white/20 pt-4 text-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-semibold">
        Desglose del cálculo{trace.applicability?.informational_only && ' · Solo informativo'} <Icon name="chevron" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <div className="mt-4 space-y-3 leading-relaxed text-slate-200">
        <p>Colesterol total de {format(n.total_cholesterol)} mmol/L y HDL de {format(n.hdl_cholesterol)} mmol/L.
          El colesterol no HDL es de {format(n.non_hdl_mmol_l)} mmol/L.</p>
        {n.egfr_source && <p>HbA1c de {format(n.hba1c)} mmol/mol y TFGe de {format(n.egfr)} mL/min/1,73 m² ({n.egfr_source}).</p>}
        <p>Para cada término se multiplica el valor transformado por su coeficiente. La suma de los aportes da el predictor lineal. Los valores de este desglose se redondean para mostrarlos.</p>
        <table className="w-full table-fixed text-right text-[11px] sm:text-xs tabular-nums">
          <thead><tr><th scope="col" className="w-[36%] text-left">Término</th><th scope="col">Valor</th><th scope="col">Coef.</th><th scope="col">Aporte</th></tr></thead>
          <tbody>{Object.entries(trace.terms).map(([term, row]) => (
            <tr key={term} className="border-t border-white/15 wrap-anywhere">
              <th scope="row" className="py-2 text-left font-normal">{term.split('*').map(key => names[key] ?? key).join(' × ')}</th>
              {[row.value, row.coefficient, row.contribution].map((value, i) => <td key={i}>{value.toLocaleString('es-ES', { maximumFractionDigits: 4 })}</td>)}
            </tr>
          ))}</tbody>
        </table>
        <dl className="space-y-2">
          {[
            ['Predictor lineal', format(trace.linear_predictor)],
            ['Supervivencia basal', format(trace.baseline_survival)],
            ['Media del predictor restada', format(trace.offset)],
            ['Riesgo sin recalibrar', format(trace.uncalibrated_percent) + ' %'],
            ['Intercepto regional (a)', format(trace.scale1)],
            ['Pendiente regional (b)', format(trace.scale2)],
            ['Riesgo recalibrado', format(trace.calibrated_percent) + ' %'],
          ].map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-1">
            <dt>{label}</dt><dd className="font-semibold text-white">{value}</dd>
          </div>)}
        </dl>
        <p className="text-xs wrap-anywhere">Motor {trace.version} · {new Date(trace.calculated_at_utc).toLocaleString('es-ES')}
          <br />SHA-256 · {trace.application.revision.source_sha256}</p>
      </div>
    </details>
  )
}

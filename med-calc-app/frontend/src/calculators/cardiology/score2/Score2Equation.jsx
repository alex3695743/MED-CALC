import Icon from '../../../components/common/Icon.jsx'

const names = {
  age: 'Edad', sbp: 'PAS', smoker: 'Tabaco', diabetes: 'DM2', total: 'Colesterol total',
  hdl: 'HDL', g: 'ln(TFGe)', diagnosis: 'Edad al diagnóstico', hba1c: 'HbA1c',
}
const format = value => value.toLocaleString('es-ES', { maximumFractionDigits: 6 })

export default function Score2Equation({ trace }) {
  const n = trace.normalized_inputs
  return (
    <details className="group mt-5 border-t border-white/20 pt-4 text-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">
        Desglose del cálculo{trace.applicability?.informational_only && ' · Solo informativo'} <Icon name="chevron" className="size-4 group-open:rotate-180" />
      </summary>
      <div className="mt-4 space-y-3 leading-relaxed text-slate-200">
        <p>Colesterol total de {format(n.total_cholesterol)} mmol/L y HDL de {format(n.hdl_cholesterol)} mmol/L.
          El colesterol no HDL es de {format(n.non_hdl_mmol_l)} mmol/L.</p>
        {n.egfr_source && <p>HbA1c de {format(n.hba1c)} mmol/mol y TFGe de {format(n.egfr)} mL/min/1,73 m² ({n.egfr_source}).</p>}
        <p>El predictor lineal suma las aportaciones de las variables transformadas y sus interacciones.</p>
        <table className="w-full table-fixed text-right text-[11px] sm:text-xs tabular-nums">
          <thead><tr><th className="w-[36%] text-left">Término</th><th>Valor</th><th>Coef.</th><th>Aporte</th></tr></thead>
          <tbody>{Object.entries(trace.terms).map(([term, row]) => (
            <tr key={term} className="border-t border-white/15 wrap-anywhere">
              <td className="py-2 text-left">{term.split('*').map(key => names[key]).join(' × ')}</td>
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
            ['Factores regionales', format(trace.scale1) + ' y ' + format(trace.scale2)],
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

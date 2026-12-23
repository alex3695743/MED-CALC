import { regionByCountry } from './score2Config.js'
import Icon from '../../../components/common/Icon.jsx'
import Score2RiskScale from './Score2RiskScale.jsx'
import { reviewLabels, reviewMessage } from './score2Review.js'
import Score2Classifications from './Score2Classifications.jsx'
import Score2Equation, { Score2Breakdown } from './Score2Equation.jsx'

const regions = { low: 'Bajo', moderate: 'Moderado', high: 'Alto', very_high: 'Muy alto' }

function ClinicalAssessment({ assessment, informational, excluded, warning }) {
  if (!assessment?.reasons?.length) return null
  const { model_label, guide, reclassified, reasons, label } = assessment
  return (
    <div role="status" className="mt-5 rounded-xl border border-amber-200/50 bg-amber-50 p-4 text-sm text-amber-950">
      <h3 className="flex items-center gap-2 font-bold">
        <Icon name="info" className="size-5 shrink-0" />
        {informational ? (excluded ? 'Modelo no aplicable' : 'TFGe pendiente de verificación')
          : reclassified ? 'Reclasificación clínica' : 'Aviso clínico'}
      </h3>
      {warning && <p className="mt-2 leading-relaxed">{warning}</p>}
      {!informational && model_label && <p className="mt-2">Categoría por porcentaje según {guide} · Riesgo {model_label.toLowerCase()}</p>}
      <p className="mt-2 text-base font-bold">
        {label ? <>Categoría clínica · Riesgo {label.toLowerCase()}{assessment.minimum_only && ' como mínimo'}</>
          : 'Datos insuficientes para asignar una categoría clínica'}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-4">
        {reasons.map(reason => (
          <li key={reason.code}>{reason.message}{' '}
            <a className="underline underline-offset-2" href={'https://doi.org/' + reason.doi}
              target="_blank" rel="noreferrer">Guía</a>
          </li>
        ))}
      </ul>
      {!informational && <p className="mt-2 text-xs leading-relaxed">
        {reclassified ? 'El ajuste cambia la categoría clínica y conserva el porcentaje del modelo.'
          : 'El riesgo del modelo ya alcanza o supera el mínimo indicado por estos factores.'}
      </p>}
    </div>
  )
}

export default function Score2Results({ result, panel, model, country, pending, error }) {
  const informational = result?.applicability?.informational_only
  const assessment = result && <ClinicalAssessment assessment={result.clinical_assessment}
    informational={informational} excluded={result.applicability.exclusions.length > 0}
    warning={informational ? result.warnings[0] : null} />
  const scales = result?.categories.map(category => <Score2RiskScale key={category.doi} category={category} />)
  return (
    <section onFocus={event => {
      if (event.target === event.currentTarget && window.matchMedia('(max-width: 63.99rem)').matches) {
        event.currentTarget.scrollIntoView({ block: 'start' })
      }
    }} ref={panel} tabIndex={-1} aria-live="polite" aria-busy={Boolean(pending)} aria-labelledby="result-title"
      className="relative isolate min-w-0 scroll-mt-4 focus:outline-none overflow-hidden rounded-2xl bg-navy p-5 text-white shadow-card sm:p-6">
      <div aria-hidden="true" className="absolute -top-21 -right-13 -z-10 size-60 rounded-full border border-white/10 shadow-[0_0_0_28px_rgba(255,255,255,.035),0_0_0_56px_rgba(255,255,255,.025)]" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="result-title" className="flex items-center gap-2 text-lg font-bold">
          <Icon name="pulse" className="size-5 shrink-0 text-[#9ee6de]" />{informational ? 'Cálculo informativo' : 'Resultado estimado'}
        </h2>
        <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs">{pending ? 'Calculando…' : error ? 'Revisar datos' : informational ? 'Sin uso clínico' : result ? 'Cálculo completado' : 'Pendiente de cálculo'}</span>
      </div>
      {informational && assessment}
      <div className="mt-6 rounded-xl border border-white/15 bg-white/8 p-4">
        <p className="text-sm font-bold text-[#b4e7e3]">{result?.model || model || 'Modelo pendiente'}</p>
        <p className="mt-1 text-sm text-slate-200">{informational ? 'Resultado matemático a 10 años · Solo informativo' : 'Riesgo cardiovascular a 10 años'}</p>
        <p className="mt-3 text-5xl font-semibold tabular-nums">{result ? result.display_percent.toFixed(1).replace('.', ',') + ' %' : '—'}</p>
      </div>
      {country && (
        <p className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
          Región de riesgo <strong>{country} · {result ? regions[result.region] : regionByCountry[country]}</strong>
        </p>
      )}
      {!informational && assessment}
      {error && <p role="alert" className="mt-5 rounded-xl bg-white/10 p-4 text-sm text-amber-100">{error}</p>}
      {result ? (
        <>
          {informational ? (
            <details className="mt-5 border-t border-white/20 pt-4 text-sm">
              <summary className="cursor-pointer font-semibold">Escalas del porcentaje · Solo informativas</summary>
              <p className="mt-2 text-slate-200">Estas escalas describen la fórmula. La categoría clínica se valora por separado.</p>
              {scales}
            </details>
          ) : (
            <>
              {scales}
              <p className="mt-4 text-xs text-slate-200">La clasificación utiliza el riesgo sin redondear.</p>
            </>
          )}
          {Boolean(result.input_warnings?.length) && (
            <div className="mt-4 rounded-xl border border-amber-200/50 bg-amber-50 p-4 text-sm text-amber-950">
              <h3 className="flex items-center gap-2 font-bold">
                <Icon name="info" className="size-4 shrink-0" /> Datos para revisar
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                {result.input_warnings.map(warning => (
                  <li key={warning.field}><strong>{reviewLabels[warning.field]}.</strong> {reviewMessage(warning)}</li>
                ))}
              </ul>
            </div>
          )}
          <Score2Classifications categories={result.categories} informational={informational} />
          <Score2Equation model={result.model} />
          <Score2Breakdown trace={result.trace} />
          {result.warnings.slice(informational ? 1 : 0).map(message => (
            <p key={message} className="mt-4 flex gap-2 text-sm leading-relaxed text-slate-200">
              <Icon name="info" className="mt-0.5 size-4 shrink-0" />{message}
            </p>
          ))}
        </>
      ) : !error && !pending && (
        <p className="mt-5 text-sm leading-relaxed text-slate-200">
          Completa los datos y pulsa «Calcular riesgo» para ver el porcentaje, su categoría y el desglose del cálculo.
        </p>
      )}
    </section>
  )
}

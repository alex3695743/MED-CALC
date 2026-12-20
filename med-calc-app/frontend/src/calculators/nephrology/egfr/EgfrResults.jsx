import { useRef } from 'react'
import { methods } from './egfrConfig.js'
import KdigoAssessment from './KdigoAssessment.jsx'
import EquationDetails from '../../../components/calculator/EquationDetails.jsx'
import { CalculationDetails } from '../../../components/calculator/CalculatorMetadata.jsx'
import { egfrFormat } from './egfrDisplay.js'
import Icon from '../../../components/common/Icon.jsx'
// Tramos de filtrado de la tabla 2 de KDIGO 2024.
const categories = [
  { code: 'G1', range: '≥90', label: 'Filtrado normal o elevado' },
  { code: 'G2', range: '60–<90', label: 'Filtrado levemente disminuido' },
  { code: 'G3a', range: '45–<60', label: 'Filtrado de leve a moderadamente disminuido' },
  { code: 'G3b', range: '30–<45', label: 'Filtrado de moderada a gravemente disminuido' },
  { code: 'G4', range: '15–<30', label: 'Filtrado gravemente disminuido' },
  { code: 'G5', range: '<15', label: 'Filtrado en rango de fallo renal' },
]

function CategoryScale({ category, hasResult }) {
  const guideRef = useRef(null)

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 id="egfr-scale-title" className="text-sm font-semibold text-slate-200">Categoría de filtrado G</h3>
        <button type="button" aria-haspopup="dialog" aria-controls="egfr-kdigo-guide"
          onClick={() => guideRef.current.showModal()}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-[#aeeae3] underline underline-offset-4 hover:text-white focus-visible:outline-[#9ee6de]">
          <Icon name="info" className="size-4" /> Sobre KDIGO
        </button>
      </div>
      <dialog id="egfr-kdigo-guide" ref={guideRef} aria-labelledby="egfr-kdigo-title"
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-line bg-white p-5 text-ink shadow-xl backdrop:bg-navy/50 sm:p-6">
        <h3 id="egfr-kdigo-title" className="text-lg font-bold text-navy">¿Qué significa la categoría KDIGO?</h3>
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
          <p>La escala agrupa el filtrado glomerular estimado en tramos de <strong>G1 a G5</strong>. Por ejemplo, <strong>G3a</strong> corresponde a un filtrado de 45 a menos de 60 mL/min/1,73 m².</p>
          <p>Para clasificar la enfermedad renal crónica, KDIGO combina la <strong>causa</strong>, la <strong>categoría de filtrado</strong> y la <strong>categoría de albuminuria</strong>. Para establecer que una alteración es crónica se requiere evidencia de al menos 3 meses de duración.</p>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a href="https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=22"
            className="text-sm font-semibold text-teal underline underline-offset-4">Guía KDIGO 2024</a>
          <form method="dialog">
            <button className="min-h-11 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:bg-[#0c293e]">Cerrar</button>
          </form>
        </div>
      </dialog>
      <ul role="list" aria-labelledby="egfr-scale-title" className="mt-2 grid grid-cols-6 gap-1 text-center">
        {categories.map(({ code, range }) => (
          <li key={code} aria-current={category?.code === code ? 'true' : undefined}
            className="group">
            <span className="block rounded-md bg-[#365872] py-1.5 text-xs font-semibold text-white group-aria-[current=true]:bg-[#aeeae3] group-aria-[current=true]:font-bold group-aria-[current=true]:text-navy">
              {code}
            </span>
            <span className="mt-1 block text-[11px] text-slate-200">{range}</span>
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="mt-3 text-sm">
        {category && (
          <>
            <p className="font-semibold text-[#aeeae3]">{category.code} · {category.label}</p>
            <p className="mt-1 text-xs text-slate-200">Categoría asignada con el valor sin redondear.</p>
          </>
        )}
        {hasResult && !category && <p className="text-slate-200">Categoría de filtrado no disponible.</p>}
      </div>
    </div>
  )
}

export default function EgfrResults({ method, pending, error, panelRef, result, equation }) {
  const combined = method.id === 'combined'
  const hasResult = Number.isFinite(result?.value) && result.value >= 0
  const category = hasResult ? categories.find(({ code }) => code === result.category) : undefined
  const value = hasResult ? egfrFormat.format(result.value) : '—'
  const status = pending ? 'Calculando…' : 'Pendiente de cálculo'

  return (
    <section aria-labelledby="result-title" className="self-start overflow-hidden rounded-2xl border border-navy bg-navy text-white shadow-card">
      <div className="relative isolate p-5 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -top-21 -right-13 -z-10 size-60 rounded-full border border-white/10 shadow-[0_0_0_28px_rgba(255,255,255,.035),0_0_0_56px_rgba(255,255,255,.025)]" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="result-title" className="flex items-center gap-2.5 text-lg font-bold">
            <Icon name="pulse" className="size-5 text-[#9ee6de]" /> Resultado estimado
          </h2>
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs text-slate-100">
            {hasResult ? 'Cálculo completado' : status}
          </span>
        </div>
        <div className="mt-6 rounded-xl border border-white/15 bg-white/8 px-4 py-4">
          <p className="text-xs font-semibold tracking-wide text-[#b4e7e3]">{method.equation} · {method.label}</p>
          <p className="mt-1 text-sm text-slate-200">Tasa de filtrado glomerular estimada (eGFR)</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-4xl leading-none font-semibold tabular-nums" aria-label={hasResult ? undefined : 'Sin valor'}>{value}</span>
            <span className="text-sm text-slate-200">mL/min/1,73 m²</span>
          </div>
          {combined && <p className="mt-3 text-xs font-medium text-[#b4e7e3]">Estimación preferente cuando se dispone de ambos marcadores.</p>}
        </div>
        <EquationDetails key={equation?.id} equation={equation} />
        {combined && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {methods.slice(0, 2).map((option) => {
              const comparison = result?.comparisons?.[option.id]
              return (
                <div key={option.id} className="rounded-lg border border-white/15 px-3 py-2.5">
                  <p className="text-xs font-medium text-slate-200">{option.label} · {option.equation}</p>
                  <p className="mt-1 text-sm font-semibold">
                    {comparison ? egfrFormat.format(comparison.value) : '—'}{' '}
                    <span className="text-xs font-normal text-slate-200">mL/min/1,73 m²</span>
                  </p>
                  {comparison && <p className="mt-1 text-xs text-slate-200">Categoría {comparison.category}</p>}
                </div>
              )
            })}
          </div>
        )}
        {hasResult && result.discrepancy?.detected && (
          <div role="status" className="mt-4 rounded-xl border border-[#aeeae3]/40 bg-[#e5f3f1] p-3 text-sm leading-relaxed text-navy">
            <p className="flex items-center gap-2 font-bold"><Icon name="info" className="size-4 shrink-0" /> Diferencias entre estimaciones</p>
            <p className="mt-2">{result.discrepancy.message}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {result.discrepancy.absolute_difference >= result.discrepancy.threshold && (
                <li>Diferencia absoluta: {egfrFormat.format(result.discrepancy.absolute_difference)} mL/min/1,73 m²; umbral: ≥{result.discrepancy.threshold} mL/min/1,73 m².</li>
              )}
              {result.discrepancy.different_categories && (
                <li>Categorías de filtrado distintas: creatinina {result.comparisons.creatinine.category} y cistatina C {result.comparisons.cystatin.category}.</li>
              )}
            </ul>
            <p className="mt-2 text-xs">La comparación utiliza los valores sin redondear. Este aviso no establece un diagnóstico.</p>
          </div>
        )}
        {hasResult && method.id === 'combined' && (
          <p className="mt-3 text-xs leading-relaxed text-slate-200">Se avisa si la diferencia absoluta entre las estimaciones individuales es ≥25 mL/min/1,73 m² o si sus categorías de filtrado KDIGO son distintas.</p>
        )}
        {hasResult && result.warnings?.length > 0 && (
          <div role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
            <p className="flex items-center gap-2 font-bold"><Icon name="info" className="size-4 shrink-0" /> Revisa las entradas</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {result.warnings.map((warning) => <li key={warning.field}>{warning.message}</li>)}
            </ul>
          </div>
        )}
        <CategoryScale category={category} hasResult={hasResult} />
        {hasResult && (result.kdigo ? (
          <KdigoAssessment assessment={result.kdigo} />
        ) : (
          <p className="mt-4 text-xs leading-relaxed text-slate-200">Añade el CAC en el apartado de albuminuria para completar la valoración G×A. Sin ese dato no se asigna categoría de albuminuria.</p>
        ))}
        {hasResult && <CalculationDetails result={result} />}
      </div>
      <div ref={panelRef} tabIndex={-1} className="flex scroll-mt-4 items-start gap-2.5 border-t border-white/15 bg-[#0d2a40] px-5 py-4 text-sm text-slate-200 outline-offset-[-4px] focus-visible:outline-[#9ee6de] sm:px-6">
        <Icon name="info" className="mt-0.5 size-4 shrink-0 text-[#9ee6de]" />
        {hasResult ? (
          <p>Para valorar enfermedad renal crónica se necesita evidencia de alteraciones durante al menos 3 meses. También se tienen en cuenta hallazgos como la albuminuria.{' '}
            <a href="https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=22"
              className="font-semibold text-[#aeeae3] underline underline-offset-2">Guía KDIGO 2024</a>
          </p>
        ) : <p role={error ? 'alert' : 'status'}>{error || (pending ? 'Calculando el filtrado estimado…' : 'Introduce los datos y pulsa Calcular eGFR.')}</p>}
      </div>
    </section>
  )
}

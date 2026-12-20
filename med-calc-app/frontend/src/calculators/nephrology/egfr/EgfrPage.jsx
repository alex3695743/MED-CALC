import { useEffect, useState } from 'react'
import { methods, parseBiomarker } from './egfrConfig.js'
import { useEgfrCalculation } from './useEgfrCalculation.js'
import { getCalculatorMetadata } from '../../../api/egfr.js'
import { CalculatorInformation } from '../../../components/calculator/CalculatorMetadata.jsx'
import EgfrForm from './EgfrForm.jsx'
import EgfrResults from './EgfrResults.jsx'
import Icon from '../../../components/common/Icon.jsx'
function AboutCalculator({ metadata, metadataError, onMetadataRetry }) {
  return (
    <section id="ficha" aria-labelledby="about-title" className="mt-8 scroll-mt-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h2 id="about-title" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-navy">
        <Icon name="book" className="size-5 text-teal" /> Ficha de la calculadora
      </h2>
      <div className="mt-3 divide-y divide-line">
        <CalculatorInformation metadata={metadata} error={metadataError} onRetry={onMetadataRetry} />
        <details className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold text-navy">
            Población y alcance <Icon name="chevron" className="size-4 shrink-0 text-teal group-open:rotate-180" />
          </summary>
          <p className="pb-4 text-sm leading-relaxed text-slate-700">La ficha recoge tres ecuaciones CKD-EPI para personas adultas de 18 años o más. Estas ecuaciones no deben utilizarse en población pediátrica. Cada ecuación utiliza la edad, el sexo y el marcador o los marcadores correspondientes.</p>
        </details>
        <details className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold text-navy">
            Unidades y limitaciones <Icon name="chevron" className="size-4 shrink-0 text-teal group-open:rotate-180" />
          </summary>
          <div className="space-y-2 pb-4 text-sm leading-relaxed text-slate-700">
            <p>Introduce creatinina sérica estandarizada en mg/dL o µmol/L y cistatina C estandarizada en mg/L. Para calcular, la creatinina en µmol/L se divide entre 88,4. La eGFR se expresa en mL/min/1,73 m². Un valor aislado es insuficiente para diagnosticar enfermedad renal crónica.</p>
            <p>La eGFR está ajustada a una superficie corporal estándar de <strong>1,73 m²</strong>. No representa directamente el filtrado absoluto de esa persona en mL/min. El filtrado glomerular y el flujo plasmático renal son magnitudes diferentes: quitar el ajuste por superficie corporal no convierte uno en el otro.</p>
            <p>Estas estimaciones requieren interpretar los resultados en su contexto. Pueden ser poco fiables en lesión renal aguda o ante cambios rápidos de la función renal.</p>
            <p>La calculadora muestra la estimación numérica con un decimal, también por encima de 90 y 120. El redondeo se aplica solo al mostrar el resultado; las categorías y los avisos utilizan el valor sin redondear. Las estimaciones son menos precisas cuando el filtrado es alto.</p>
            <p>Esta presentación a un decimal sigue el criterio del proyecto. Para informes de laboratorio, KDIGO 2024 recomienda redondear la eGFR al entero más próximo.</p>
            <p><a href="https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults" className="font-semibold text-teal underline underline-offset-4">NIDDK · Ecuaciones y conversión de unidades</a>{' · '}<a href="https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=69" className="font-semibold text-teal underline underline-offset-4">KDIGO 2024 · Presentación en laboratorio</a></p>
            <p><a href="https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/ckd-drug-dosing-providers" className="font-semibold text-teal underline underline-offset-4">NIDDK · Ajuste por superficie corporal</a></p>
          </div>
        </details>
        <details className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold text-navy">
            ¿Cuándo puede ayudar la cistatina C? <Icon name="chevron" className="size-4 shrink-0 text-teal group-open:rotate-180" />
          </summary>
          <div className="space-y-2 pb-4 text-sm leading-relaxed text-slate-700">
            <p>La <strong>creatinina</strong> puede variar por la masa muscular, la nutrición, la dieta y otras circunstancias, además de la función renal. Por eso, una estimación basada solo en creatinina puede ser menos fiable, por ejemplo, en personas con muy poca o mucha masa muscular.</p>
            <p>La <strong>cistatina C</strong> puede aportar información adicional en estas situaciones, pero también tiene limitaciones: las alteraciones tiroideas no tratadas, los corticoides y la inflamación pueden modificar sus niveles. Su interpretación requiere tener en cuenta el contexto clínico.</p>
            <p><a href="https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/factors-affecting-egfr-accuracy/clinical-measurements" className="font-semibold text-teal underline underline-offset-4">NIDDK · Factores que afectan a la estimación del filtrado</a>{' · '}<a href="https://www.kidney.org/kidney-topics/cystatin-c" className="font-semibold text-teal underline underline-offset-4">NKF · Cistatina C</a></p>
          </div>
        </details>
        <details className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold text-navy">
            ¿Qué es la albuminuria? <Icon name="chevron" className="size-4 shrink-0 text-teal group-open:rotate-180" />
          </summary>
          <div className="space-y-2 pb-4 text-sm leading-relaxed text-slate-700">
            <p>La <strong>albúmina</strong> es una proteína de la sangre. Cuando aparece en exceso en la orina se habla de <strong>albuminuria</strong>. Se suele evaluar con el <strong>cociente albúmina/creatinina en orina (CAC o ACR)</strong>.</p>
            <p>La eGFR estima cuánto filtran los riñones. El CAC aporta información sobre posibles signos de daño renal, incluso si el filtrado está conservado. Según KDIGO, un CAC de <strong>30 mg/g o más</strong> que persiste durante al menos 3 meses es un criterio de enfermedad renal crónica.</p>
            <p><a href="https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=22" className="font-semibold text-teal underline underline-offset-4">Criterios de la guía KDIGO 2024</a></p>
          </div>
        </details>
        <details className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold text-navy">
            Publicaciones originales <Icon name="chevron" className="size-4 shrink-0 text-teal group-open:rotate-180" />
          </summary>
          <ul className="space-y-2 pb-4 text-sm">
            <li><a href="https://pubmed.ncbi.nlm.nih.gov/34554658/" className="inline-flex items-center gap-1.5 font-semibold text-teal underline underline-offset-4">Inker et al. (2021) · Creatinina y ecuación combinada <Icon name="external" className="size-4 shrink-0" /></a></li>
            <li><a href="https://pubmed.ncbi.nlm.nih.gov/22762315/" className="inline-flex items-center gap-1.5 font-semibold text-teal underline underline-offset-4">Inker et al. (2012) · Cistatina C <Icon name="external" className="size-4 shrink-0" /></a></li>
          </ul>
        </details>
      </div>
    </section>
  )
}

export default function EgfrPage() {
  const [method, setMethod] = useState(methods[0])
  const { calculation, calculate: requestCalculation, clearResult, panelRef } = useEgfrCalculation()
  const [metadataState, setMetadataState] = useState({})
  const [metadataAttempt, setMetadataAttempt] = useState(0)

  useEffect(() => {
    const request = new AbortController()
    setMetadataState({})
    async function loadMetadata() {
      try {
        const metadata = await getCalculatorMetadata({ signal: request.signal })
        if (!request.signal.aborted) setMetadataState({ metadata })
      } catch {
        if (!request.signal.aborted) setMetadataState({ error: true })
      }
    }
    loadMetadata()
    return () => request.abort()
  }, [metadataAttempt])

  function changeMethod(option) {
    setMethod(option)
    clearResult()
  }

  function calculate(values, setFieldErrors) {
    const body = { age: Number(values.age), sex: values.sex, method: method.id }
    if (method.markers.includes('creatinine')) {
      const field = values.creatinineUnit === 'µmol/L' ? 'creatinine_umol_l' : 'creatinine_mg_dl'
      body[field] = parseBiomarker(values.creatinine)
    }
    if (method.markers.includes('cystatin')) body.cystatin_mg_l = parseBiomarker(values.cystatin)
    if (values.acr.trim() !== '') body.acr_mg_g = parseBiomarker(values.acr)

    return requestCalculation(body, setFieldErrors)
  }

  return (
    <>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <EgfrForm method={method} pending={calculation.pending} onMethodChange={changeMethod}
            onClear={clearResult} onCalculate={calculate} />
          <EgfrResults method={method} panelRef={panelRef} {...calculation}
            equation={calculation.result?.trace?.equation ?? metadataState.metadata?.equations?.[method.id]} />
      </div>
        <AboutCalculator metadata={metadataState.metadata} metadataError={metadataState.error}
          onMetadataRetry={() => setMetadataAttempt((attempt) => attempt + 1)} />
    </>
  )
}

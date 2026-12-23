import { useRef } from 'react'
import Icon from '../../../components/common/Icon.jsx'

const descriptions = {
  '10.1093/eurheartj.ehab484': 'La guía de prevención cardiovascular aplica puntos de corte que dependen del grupo de edad.',
  '10.1093/eurheartj.ehaf190': 'La actualización de dislipidemias utiliza sus propios umbrales para clasificar el riesgo en el contexto del manejo lipídico.',
  '10.1093/eurheartj.ehad192': 'La guía de diabetes usa puntos de corte específicos para el riesgo estimado con SCORE2-Diabetes.',
}

export default function Score2Classifications({ categories, informational }) {
  const guideRef = useRef(null)

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-controls="score2-guide"
        onClick={() => guideRef.current.showModal()}
        className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg text-left text-sm font-semibold text-[#aeeae3] underline underline-offset-4 hover:text-white focus-visible:outline-[#9ee6de]">
        <Icon name="info" className="size-4 shrink-0" /> Sobre las clasificaciones
      </button>
      <dialog id="score2-guide" ref={guideRef} aria-labelledby="score2-guide-title"
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl border border-line bg-white p-5 text-ink shadow-xl backdrop:bg-navy/50 sm:p-6">
        <h3 id="score2-guide-title" className="text-lg font-bold text-navy">¿Cómo se clasifica el riesgo?</h3>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-700">
          <p>Las guías aplican sus puntos de corte al porcentaje sin redondear. {categories.length > 1 && 'Por eso el mismo porcentaje puede aparecer en categorías distintas.'}</p>
          {categories.map(category => (
            <section key={category.doi} className="border-t border-line pt-3">
              <h4 className="font-bold text-navy">{category.guide}</h4>
              <p>{descriptions[category.doi]}</p>
              <p className="mt-1">Puntos de corte para este cálculo · {category.thresholds_percent.map(value => value.toLocaleString('es-ES') + ' %').join(' · ')}</p>
              <a href={'https://doi.org/' + category.doi} target="_blank" rel="noreferrer"
                className="inline-flex min-h-11 items-center font-semibold text-teal underline underline-offset-4">Consultar la guía</a>
            </section>
          ))}
          {informational && <p className="font-semibold text-amber-900">Las escalas de este cálculo son solo informativas. Consulta el aviso del resultado para conocer la valoración clínica.</p>}
        </div>
        <form method="dialog" className="mt-3 text-right">
          <button className="min-h-11 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:bg-[#0c293e]">Cerrar</button>
        </form>
      </dialog>
    </>
  )
}

import Icon from '../../../components/common/Icon.jsx'

const topics = [
  ['¿Qué estima SCORE2?', 'La probabilidad de sufrir un primer evento cardiovascular mortal o no mortal en los próximos diez años.'],
  ['Población y limitaciones', 'Para prevención primaria. Si el modelo no es aplicable, se muestran el motivo, el cálculo matemático y el desglose. El porcentaje es solo informativo. La categoría clínica se asigna únicamente cuando existen criterios independientes suficientes.'],
  ['Diferencias entre modelos', 'Se utiliza SCORE2 para edades de 40 a 69 años, SCORE2-OP de 70 a 89 y SCORE2-Diabetes para personas de 40 a 69 con diabetes tipo 2. Este último incluye edad al diagnóstico, HbA1c y filtrado glomerular.'],
  ['Interpretación y modificadores del riesgo', 'Cada guía se aplica al porcentaje sin redondear. Por eso las categorías de prevención y de dislipidemias pueden diferir. Los antecedentes familiares y otros modificadores requieren valoración clínica independiente.'],
  ['¿Cuándo cambia la categoría clínica?', 'Con una presión sistólica de 180 mmHg o más o un colesterol total superior a 310 mg/dL u 8 mmol/L, el riesgo es como mínimo alto. En diabetes tipo 2 también aplicamos ese mínimo con TFGe de 45 a menos de 60. Hay que comprobar la persistencia del descenso y la albuminuria. Con TFGe inferior a 45 o daño grave de órgano diana, se indica riesgo muy alto independientemente del porcentaje. La comparación usa ESC/EAS 2025 o ESC 2023 en diabetes. La escala de prevención ESC 2021 se muestra por separado.'],
  ['Filtrado glomerular en diabetes', 'Introduce la TFGe calculada con CKD-EPI 2009. La ecuación de creatinina de la calculadora renal de MED-CALC es de 2021. Con otra ecuación o procedencia desconocida, el cálculo es solo informativo.'],
  ['Recalibración de SCORE2-OP', 'Seguimos los factores de la tabla 1 del suplemento, tal como indica la tabla 2. Los ejemplos de la tabla 3 usan otros factores. Para España, hemos contrastado ambos casos con Mediately y con las fórmulas de CardioTeca y MDCalc.'],
  ['Preguntas frecuentes', '¿Por qué desaparece el porcentaje al editar los datos? Al editar un dato se borra el resultado anterior. Pulsa «Calcular riesgo» para actualizarlo. Si cambias de unidad, vuelve a introducir los valores afectados.'],
]
const references = [
  ['ESC 2021 · Regiones de riesgo', 'ehab484'], ['SCORE2', 'ehab309'], ['SCORE2-OP', 'ehab312'], ['SCORE2-Diabetes', 'ehad260'],
  ['ESC 2023 · Diabetes', 'ehad192'], ['ESC/EAS 2025 · Dislipidemias', 'ehaf190'],
]

export default function Score2Information() {
  return (
    <section id="ficha" className="mt-8 scroll-mt-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-navy">
        <Icon name="book" className="size-5 text-teal" />Ficha de la calculadora
      </h2>
      <div className="divide-y divide-line">
        {[...topics, ['Evidencia científica y bibliografía', (
          <ul className="space-y-2">
            {references.map(([name, doi]) => (
              <li key={doi}><a className="text-teal underline" href={'https://doi.org/10.1093/eurheartj/' + doi}
                target="_blank" rel="noreferrer">{name}</a></li>
            ))}
          </ul>
        )]].map(([title, body]) => (
          <details key={title} className="group">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 py-3 text-sm font-bold text-navy">
              {title}<Icon name="chevron" className="size-4 shrink-0 text-teal group-open:rotate-180" />
            </summary>
            <div className="max-w-3xl pb-4 text-sm leading-relaxed text-slate-700">{body}</div>
          </details>
        ))}
      </div>
    </section>
  )
}

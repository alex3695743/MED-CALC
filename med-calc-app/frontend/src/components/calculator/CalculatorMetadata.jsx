import Icon from '../common/Icon.jsx'

// Se fija al iniciar Vite o al compilar, sin consultar Git desde el navegador.
const frontendBuild = __FRONTEND_BUILD__
const labels = {
  age: 'Edad', sex: 'Sexo de la ecuación', method: 'Método',
  creatinine_mg_dl: 'Creatinina sérica', creatinine_umol_l: 'Creatinina sérica',
  cystatin_mg_l: 'Cistatina C sérica', acr_mg_g: 'CAC urinario',
}
const methods = { creatinine: 'Creatinina', cystatin: 'Cistatina C', combined: 'Combinada' }
const unitLabel = (unit) => unit?.replace('1.73', '1,73')

function RevisionDetails({ application, name }) {
  const { revision } = application
  return (
    <div className="space-y-1">
      <p className="font-semibold">{name} · Versión {application.version}</p>
      <p className="break-all">Commit: {revision.git_commit || 'No disponible'}</p>
      <p>{revision.git_dirty === true ? 'Con cambios locales sin confirmar en Git.'
        : revision.git_dirty === false ? 'Archivos del componente sin cambios locales en Git.'
          : 'Estado de Git no disponible.'}</p>
      <p className="break-all">SHA-256 del componente: <span className="font-mono text-xs">{revision.source_sha256}</span></p>
    </div>
  )
}

export function CalculatorInformation({ metadata, error, onRetry }) {
  return (
    <details className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold text-navy">
        Información y referencias <Icon name="chevron" className="size-4 shrink-0 text-teal group-open:rotate-180" />
      </summary>
      <div className="space-y-4 pb-4 text-sm leading-relaxed text-slate-700">
        {!metadata && (error ? (
          <p role="status">No se ha podido consultar la información del backend.{' '}
            <button type="button" onClick={onRetry} className="min-h-11 font-semibold text-teal underline underline-offset-4">Reintentar</button>
          </p>
        ) : <p role="status">Cargando información del backend…</p>)}
        {metadata && (
          <>
            <div className="space-y-1">
              <p><strong>Identificador:</strong> {metadata.calculator_id}</p>
              <p><strong>Ficha:</strong> versión {metadata.sheet.version} · Registrada el {metadata.sheet.registered_on}</p>
              <p>{metadata.sheet.note}</p>
              <p className="break-all">Archivo de la ficha: {metadata.sheet.source_file}</p>
              <p className="break-all">SHA-256 de la ficha: <span className="font-mono text-xs">{metadata.sheet.sha256}</span></p>
            </div>
            <ul className="list-disc space-y-1 pl-5">
              {Object.values(metadata.equations).map((equation) => <li key={equation.id}>{equation.description}</li>)}
            </ul>
            <RevisionDetails application={metadata.application} name="Backend" />
            {metadata.application.version !== frontendBuild.version && (
              <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-950">El frontend y el backend tienen versiones distintas. Los detalles de cada resultado identifican la versión del backend que lo calculó.</p>
            )}
            <div>
              <h3 className="font-bold text-navy">Referencias</h3>
              <ul className="mt-2 space-y-2">
                {metadata.references.map((reference) => (
                  <li key={reference.id} className="break-words">
                    <a href={reference.url} className="font-semibold text-teal underline underline-offset-4">{reference.label}</a>
                    {reference.doi && <span className="block">DOI: <a href={`https://doi.org/${reference.doi}`} className="text-teal underline underline-offset-4">{reference.doi}</a></span>}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-navy">Registro de cambios</h3>
              {metadata.changelog.map((entry) => (
                <div key={entry.version} className="mt-2">
                  <p className="font-semibold">{entry.version} · {entry.date}</p>
                  <ul className="list-disc space-y-1 pl-5">{entry.changes.map((change) => <li key={change}>{change}</li>)}</ul>
                </div>
              ))}
            </div>
          </>
        )}
        <RevisionDetails application={frontendBuild} name="Frontend" />
        <p className="text-xs">Las huellas identifican los archivos de cada componente al arrancar o compilar. La versión de la ficha, el año de las ecuaciones y la versión de la aplicación son independientes.</p>
      </div>
    </details>
  )
}

function InputList({ values, units }) {
  return (
    <dl className="mt-2 space-y-2">
      {Object.entries(values).map(([key, value]) => (
        <div key={key} className="flex flex-wrap justify-between gap-x-3 gap-y-1">
          <dt>{labels[key] || key}</dt>
          <dd className="break-all font-semibold">{key === 'method' ? methods[value] || value : String(value)}{units[key] ? ` ${unitLabel(units[key])}` : ''}</dd>
        </div>
      ))}
    </dl>
  )
}

export function CalculationDetails({ result }) {
  const trace = result.trace
  return (
    <details className="group mt-5 border-t border-white/20 pt-2">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold text-[#aeeae3]">
        Detalles del cálculo <Icon name="chevron" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      {!trace ? <p className="pb-3 text-sm text-slate-200">Este resultado procede de una versión del backend que no incluye trazabilidad.</p> : (
        <div className="space-y-4 pb-3 text-sm leading-relaxed text-slate-200">
          <div className="space-y-1">
            <p className="break-words font-semibold text-white">{trace.calculator_id}</p>
            <p>Fecha y hora UTC: {trace.calculated_at_utc}</p>
            <p>Ficha {trace.sheet.version} · Registro {trace.sheet.registered_on}</p>
            <p className="break-all">SHA-256 de la ficha: {trace.sheet.sha256}</p>
          </div>
          <div>
            <h3 className="font-semibold text-white">Entradas recibidas</h3>
            <InputList values={trace.inputs} units={trace.input_units} />
            <p className="mt-2 text-xs">Se muestran las entradas numéricas aceptadas por la API. La coma o el punto se normalizan antes del envío.</p>
          </div>
          <div>
            <h3 className="font-semibold text-white">Entradas normalizadas para el cálculo</h3>
            <InputList values={trace.normalized_inputs} units={trace.normalized_units} />
            {trace.conversions.map((conversion) => (
              <p key={conversion.field} className="mt-2 break-words">Conversión: {String(conversion.input_value)} {conversion.input_unit} ÷ {conversion.divisor} = {String(conversion.output_value)} {conversion.output_unit}.</p>
            ))}
            {!trace.conversions.length && <p className="mt-2 text-xs">No se ha aplicado conversión de unidades.</p>}
            {'acr_mg_g' in trace.normalized_inputs && <p className="mt-2 text-xs">El CAC se utiliza en la valoración G×A y no modifica la eGFR.</p>}
          </div>
          <div className="space-y-1">
            <h3 className="font-semibold text-white">Ecuación y resultado</h3>
            <p>{trace.equation.description}</p>
            <p className="break-all">Identificador: {trace.equation.id} · Versión {trace.equation.version}</p>
            <p className="break-words">Valor sin redondeo de presentación: {String(result.value)} {unitLabel(trace.output_unit)} · {result.category}</p>
            {Object.entries(trace.comparison_equations).map(([key, equation]) => (
              <p key={key} className="break-words">Comparación: {equation.name} ({equation.id}) · {String(result.comparisons[key].value)} {unitLabel(trace.output_unit)} · {result.comparisons[key].category}</p>
            ))}
            <p>Clasificación: {trace.classification_reference}{result.kdigo ? ` · CAC ${result.kdigo.acr_mg_g} mg/g · ${result.kdigo.gfr_category} ${result.kdigo.albuminuria_category} · ${result.kdigo.risk_label}` : ' · Sin CAC, no se completa G×A.'}</p>
            <p className="text-xs">Referencias de la ecuación: {trace.equation.reference_ids.join(', ')}. Enlaces disponibles en Información y referencias.</p>
          </div>
          <RevisionDetails application={trace.application} name="Backend que calculó el resultado" />
          <p className="text-xs">Estos detalles acompañan a la respuesta. No se guarda un historial de consultas en el servidor.</p>
        </div>
      )}
    </details>
  )
}

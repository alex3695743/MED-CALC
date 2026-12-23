import { useState } from 'react'
import Icon from '../../../components/common/Icon.jsx'
import InputField, { inputClasses } from '../../../components/common/InputField.jsx'
import OptionSelector from '../../../components/common/OptionSelector.jsx'
import SelectField from '../../../components/common/SelectField.jsx'
import { score2ReviewWarning } from './score2Review.js'
import { countries, flags, regionByCountry, relevantFlags, sourceCodes } from './score2Config.js'

export default function Score2Form({ values, model, update, onSubmit, clear, pending, errors }) {
  const [showHelp, setShowHelp] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [needsReview, setNeedsReview] = useState(false)
  const keys = relevantFlags(values.diabetes === 'Sí')
  const complete = keys.every(key => values[key] === 'No' || values[key] === 'Sí')
  const positives = keys.filter(key => values[key] === 'Sí')
  const region = regionByCountry[values.country]
  let modelHint = 'Introduce una edad de 40 a 89 años'
  if (values.diabetes === 'Sí' && Number(values.age) >= 70) {
    modelHint = 'SCORE2-Diabetes se aplica de 40 a 69 años.'
  }

  function change(name, value) {
    const next = { ...values, [name]: value }
    if (name === 'hbaUnit') next.hba1c = ''
    if (name === 'diabetes') {
      setNeedsReview(false)
      next.severe_target_organ_damage = next.chronic_kidney_disease = next.lipid_lowering_therapy = ''
      next.source = ''
      next.diagnosis = next.hba1c = next.filtration = ''
    }
    if (name === 'unit') {
      next.total = next.hdl = ''
    }
    update(next)
  }

  function confirmNone() {
    update({ ...values, ...Object.fromEntries(keys.map(key => [key, 'No'])) })
    setExpanded(false)
    setNeedsReview(false)
  }

  function submit(event) {
    if (complete) return onSubmit(event)
    event.preventDefault()
    setNeedsReview(true)
    setExpanded(true)
    event.currentTarget.querySelector('#history-toggle').focus()
  }

  function reset() {
    setExpanded(false)
    setNeedsReview(false)
    clear()
  }

  function number(name, label, unit, example, integer = false) {
    const warning = score2ReviewWarning(name, values[name], unit)
    const message = errors[name] ? name + '-error' : warning && name + '-warning'
    return (
      <InputField name={name} label={label} unit={unit} error={errors[name]} warning={warning}>
        <input id={name} required type="text" placeholder={`Ej. ${example}`} pattern={integer ? '[0-9]+' : '[0-9]+([.,][0-9]+)?'}
          title={integer ? 'Introduce un número entero' : 'Introduce un número positivo'}
          inputMode={integer ? 'numeric' : 'decimal'}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={[name + '-unit', message].filter(Boolean).join(' ')} value={values[name]} className={inputClasses + (name === 'filtration' ? ' pr-36' : ' pr-24')}
          onChange={event => change(name, event.target.value)} />
      </InputField>
    )
  }

  function choices(name, label, options = ['No', 'Sí']) {
    return <OptionSelector name={name} label={label} options={options} value={values[name]}
      onChange={value => change(name, value)} />
  }

  return (
    <form onSubmit={submit} className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-bold tracking-tight text-navy">Datos del paciente</h2>
        <button type="button" aria-label="Cómo cambia el modelo" aria-expanded={showHelp}
          aria-controls="model-help" onClick={() => setShowHelp(!showHelp)}
          className="grid size-9 place-items-center rounded-full text-teal hover:bg-aqua">
          <span aria-hidden="true" className="grid size-5 place-items-center rounded-full border-[1.5px] text-sm font-bold leading-none">!</span>
        </button>
      </div>
      <div id="model-help" hidden={!showHelp} className="mt-2 space-y-2 text-sm leading-relaxed text-slate-600">
        <p>Sin diabetes, el formulario usa SCORE2 de 40 a 69 años y cambia a SCORE2-OP al cumplir 70, hasta los 89 años.</p>
        <p>Con diabetes tipo 2, de 40 a 69 años se activa SCORE2-Diabetes y se solicitan datos adicionales. La diabetes tipo 1 queda fuera de estos modelos.</p>
        <p>El país determina la región de riesgo. El resto de los valores no cambia el modelo.</p>
      </div>
      {values.age && values.diabetes && !model && <p role="status" className="mt-2 text-sm text-amber-900">{modelHint}</p>}
      <aside aria-labelledby="score2-use-title" className="mt-3 rounded-xl border border-line bg-mist p-3.5 text-sm text-slate-600">
        <p id="score2-use-title" className="flex items-center gap-2 font-bold text-navy">
          <Icon name="info" className="size-4 shrink-0 text-teal" /> Uso y limitaciones
        </p>
        <p className="mt-1 leading-relaxed">Para prevención primaria. La diabetes tipo 1 queda fuera de estos modelos. Los antecedentes y el tratamiento pueden limitar el uso clínico del resultado.</p>
      </aside>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {number('age', 'Edad', 'años', '55', true)}
        {choices('sex', 'Sexo', ['Hombre', 'Mujer'])}
        <div className="min-w-0">
          <SelectField name="country" label="País" options={countries}
            value={values.country} onChange={value => change('country', value)} />
          <p role="status" className="mt-1.5 text-xs text-slate-600">
            {region && <>Riesgo regional · <strong className="text-teal">{region}</strong></>}
          </p>
        </div>
        {number('pressure', 'Presión arterial sistólica', 'mmHg', '140')}
        {choices('smoking', 'Tabaquismo activo')}
        {choices('diabetes', 'Diabetes tipo 2')}
      </div>
      <p role="status" className="text-sm text-slate-600">
        {model && <span className="mt-3 block">Modelo seleccionado · <strong className="text-teal">{model}</strong></span>}
      </p>
      <div className="mt-6 flex items-center justify-between border-t border-line pt-5">
        <h3 className="font-bold text-navy">Perfil lipídico</h3>
        <select aria-label="Unidad del colesterol" aria-describedby="lipid-unit-note" className="min-h-11 rounded-lg border border-line px-2 text-sm text-teal"
          value={values.unit} onChange={event => change('unit', event.target.value)}>
          <option>mg/dL</option><option>mmol/L</option>
        </select>
      </div>
      <p id="lipid-unit-note" className="mt-2 text-xs leading-relaxed text-slate-600">
        Al cambiar la unidad, se vacían los dos campos de colesterol.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {number('total', 'Colesterol total', values.unit, values.unit === 'mg/dL' ? '220' : '5,7')}
        {number('hdl', 'Colesterol HDL', values.unit, values.unit === 'mg/dL' ? '50' : '1,3')}
      </div>
      {model === 'SCORE2-Diabetes' && (
        <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          {number('diagnosis', 'Edad al diagnóstico', 'años', '48', true)}
          <SelectField name="hbaUnit" label="Unidad de HbA1c" options={['mmol/mol', '%']}
            value={values.hbaUnit} onChange={value => change('hbaUnit', value)} />
          {number('hba1c', 'HbA1c', values.hbaUnit, values.hbaUnit === '%' ? '7,0' : '53')}
          <SelectField name="source" label="Ecuación de la TFGe" options={Object.keys(sourceCodes)}
            value={values.source} onChange={value => change('source', value)} />
          <div className="sm:col-span-2">{number('filtration', 'Filtrado glomerular estimado', 'mL/min/1,73 m²', '75')}</div>
        </div>
      )}
      <div className="mt-5 rounded-xl border border-line bg-mist p-3.5">
        <button id="history-toggle" type="button" aria-expanded={expanded} aria-controls="history-input"
          onClick={() => setExpanded(open => !open)}
          className="flex min-h-10 w-full items-center justify-between gap-3 text-left text-sm font-bold text-navy">
          Antecedentes y tratamiento
          <Icon name="chevron" className={'size-4 shrink-0 text-teal ' + (expanded ? 'rotate-180' : '')} />
        </button>
        {!expanded && <p className="text-xs text-slate-600">
          {complete ? (positives.length ? positives.map(key => flags[key]).join(' · ') : 'Sin antecedentes ni tratamientos de la lista')
            : 'Pendiente de confirmación'}
        </p>}
        <div id="history-input" hidden={!expanded}>
          <p className="mb-2 text-xs leading-relaxed text-slate-600">
            Revisa las condiciones que afectan al uso del modelo. Si ninguna se cumple, puedes confirmarlo en un solo paso.
          </p>
          {needsReview && !complete && <p role="alert" className="mb-2 text-sm text-amber-900">
            Confirma los antecedentes para continuar.
          </p>}
          <div className="divide-y divide-line">
            {keys.map(key => (
              <div key={key} role="group" aria-labelledby={key + '-label'}
                className="flex items-center justify-between gap-2 py-2">
                <span id={key + '-label'} className="text-sm font-medium text-navy">{flags[key]}</span>
                <div className="flex shrink-0 gap-1.5">
                  {['No', 'Sí'].map(option => (
                    <label key={option} className="cursor-pointer">
                      <input type="radio" className="peer sr-only" name={key} value={option}
                        checked={values[key] === option} onChange={() => change(key, option)} />
                      <span className="grid h-11 w-12 place-items-center rounded-lg border border-line bg-white text-sm font-semibold text-navy peer-checked:border-teal peer-checked:bg-aqua peer-checked:text-teal peer-focus-visible:outline-2">{option}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {!positives.length && <button type="button" onClick={confirmNone}
            className="mt-2 min-h-11 w-full rounded-xl border border-teal bg-aqua px-3 text-sm font-bold text-teal hover:bg-white">
            Confirmo que no se da ninguna de estas condiciones
          </button>}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <button type="submit" disabled={pending} className="disabled:opacity-60 hover:bg-[#0c293e] inline-flex min-h-12 items-center gap-3 rounded-xl bg-navy px-5 text-sm font-bold text-white">
          {pending ? 'Calculando…' : 'Calcular riesgo'} <Icon name="arrow" className="size-4" />
        </button>
        <button type="button" onClick={reset} className="min-h-12 px-4 text-sm font-bold text-navy">Limpiar</button>

      </div>
    </form>
  )
}

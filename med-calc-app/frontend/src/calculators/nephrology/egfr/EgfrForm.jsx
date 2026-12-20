import { useState } from 'react'
import Field, { inputClasses } from '../../../components/common/InputField.jsx'
import { methods, parseBiomarker } from './egfrConfig.js'
import Icon from '../../../components/common/Icon.jsx'
const markers = {
  creatinine: { label: 'Creatinina sérica', unit: 'mg/dL', placeholder: 'Ej. 1,2', lower: 0.2, upper: 15, interval: '0,2–15 mg/dL' },
  cystatin: { label: 'Cistatina C sérica', unit: 'mg/L', placeholder: 'Ej. 0,9', lower: 0.3, upper: 8, interval: '0,3–8 mg/L' },
}
const initialValues = { age: '', sex: '', creatinine: '', cystatin: '', creatinineUnit: 'mg/dL', acr: '' }
function markerSettings(name, unit) {
  return name === 'creatinine' && unit === 'µmol/L'
    ? { ...markers.creatinine, unit, placeholder: 'Ej. 106,08', lower: 17.68, upper: 1326, interval: '17,68–1326 µmol/L' }
    : markers[name]
}

function plausibilityWarning(name, value, unit) {
  const number = parseBiomarker(value)
  const { lower, upper, interval } = markerSettings(name, unit)
  if (Number.isFinite(number) && number > 0 && (number < lower || number > upper)) {
    return `Valor fuera del intervalo de revisión de ${interval}. Comprueba el dato y la unidad.`
  }
  return undefined
}

function validate(values, method, includeAlbuminuria) {
  const errors = {}
  const age = values.age.trim()

  if (!/^\d+$/.test(age) || !Number.isSafeInteger(Number(age))) {
    errors.age = 'Introduce la edad en años cumplidos.'
  } else if (Number(age) < 18) {
    errors.age = 'Esta calculadora es para personas de 18 años o más.'
  } else if (Number(age) > 120) {
    errors.age = 'Introduce una edad de 18 a 120 años.'
  }

  if (!['F', 'M'].includes(values.sex)) {
    errors.sex = 'Selecciona el sexo utilizado por la ecuación.'
  }

  for (const marker of method.markers) {
    const number = parseBiomarker(values[marker])
    if (!Number.isFinite(number) || number <= 0) {
      const label = marker === 'creatinine' ? 'creatinina' : 'cistatina C'
      errors[marker] = `Introduce una ${label} válida en ${markerSettings(marker, values.creatinineUnit).unit}, mayor que cero.`
    }
  }

  if (includeAlbuminuria && values.acr.trim() !== '') {
    const acr = parseBiomarker(values.acr)
    if (!Number.isFinite(acr) || acr < 0) errors.acr = 'Introduce un CAC válido en mg/g, mayor o igual que cero.'
  }
  return errors
}

export default function EgfrForm({ method, pending, onMethodChange, onClear, onCalculate }) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [includeAlbuminuria, setIncludeAlbuminuria] = useState(false)
  const warnings = Object.fromEntries(method.markers.map((name) => [name, plausibilityWarning(name, values[name], values.creatinineUnit)]))

  function changeValue(event) {
    const { name, value } = event.target
    setValues((previous) => ({ ...previous, [name]: value, ...(name === 'creatinineUnit' ? { creatinine: '' } : {}) }))
    setErrors((previous) => ({ ...previous, [name]: undefined, ...(name === 'creatinineUnit' ? { creatinine: undefined } : {}) }))
    onClear()
  }

  function changeMethod(option) {
    setErrors(({ age, sex, acr }) => ({ age, sex, acr }))
    onMethodChange(option)
  }

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const nextErrors = validate(values, method, includeAlbuminuria)
    setErrors(nextErrors)

    const [firstInvalid] = Object.keys(nextErrors)
    if (firstInvalid) {
      onClear()
      requestAnimationFrame(() => form.elements.namedItem(firstInvalid)?.focus())
      return
    }

    onCalculate({ ...values, acr: includeAlbuminuria ? values.acr : '' }, setErrors)
  }

  function reset(event) {
    event.preventDefault()
    setValues(initialValues)
    setErrors({})
    setIncludeAlbuminuria(false)
    onClear()
    event.currentTarget.elements.namedItem('age')?.focus()
  }

  function fieldProps(name, unit) {
    const descriptions = [unit && `${name}-unit`, errors[name] ? `${name}-error` : warnings[name] && `${name}-warning`].filter(Boolean)
    return {
      id: name,
      name,
      value: values[name],
      onChange: changeValue,
      required: name !== 'acr',
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': descriptions.join(' ') || undefined,
    }
  }

  return (
    <form noValidate onSubmit={submit} onReset={reset} aria-labelledby="form-title"
      className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h2 id="form-title" className="text-xl font-bold tracking-tight text-navy">Datos para el cálculo</h2>
      <p className="mt-1 text-sm text-slate-600">Selecciona los marcadores disponibles e introduce sus valores.</p>

      <aside aria-labelledby="clinical-notice-title" className="mt-5 rounded-xl border border-teal/20 bg-mist p-3.5 text-sm leading-relaxed text-slate-700">
        <p id="clinical-notice-title" className="flex items-center gap-2 font-bold text-navy"><Icon name="info" className="size-4 shrink-0 text-teal" /> Uso y limitaciones</p>
        <p className="mt-1.5">Herramienta de apoyo para personas adultas. No sustituye el juicio clínico ni la valoración del laboratorio. La estimación puede ser poco fiable en lesión renal aguda o cuando la función renal cambia rápidamente.</p>
      </aside>

      <fieldset className="mt-6">
        <legend className="mb-2.5 text-sm font-bold text-navy">Método de estimación</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {methods.map((option) => (
            <label key={option.id} className="relative cursor-pointer">
              <input type="radio" name="method" value={option.id} checked={option.id === method.id}
                onChange={() => changeMethod(option)} className="peer sr-only" />
              <span className="flex min-h-13 items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 transition hover:border-teal peer-checked:border-teal peer-checked:bg-aqua peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal sm:flex-col sm:items-start sm:gap-1">
                <span className="text-sm font-bold text-navy">{option.label}</span>
                <span className="text-xs text-slate-600">{option.equation}</span>
              </span>
              {option.id === method.id && <Icon name="check" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-teal sm:top-3 sm:translate-y-0" />}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-x-4 gap-y-4 sm:grid-cols-2">
        <Field name="age" label="Edad" unit="años" error={errors.age}>
          <input {...fieldProps('age', 'años')} inputMode="numeric" placeholder="Ej. 62" className={`${inputClasses} pr-17`} />
        </Field>
        <Field name="sex" label="Sexo según la ecuación" error={errors.sex}>
          <select {...fieldProps('sex')} className={`${inputClasses} appearance-none pr-10`}>
            <option value="" disabled>Selecciona una opción</option>
            <option value="F">Mujer</option>
            <option value="M">Hombre</option>
          </select>
          <Icon name="chevron" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-slate-600" />
        </Field>
        {method.markers.map((name) => {
          const { label, unit, placeholder } = markerSettings(name, values.creatinineUnit)
          return (
            <div key={name} className="min-w-0">
              <Field name={name} label={label} unit={unit} error={errors[name]} warning={warnings[name]}>
                <input {...fieldProps(name, unit)} inputMode="decimal" placeholder={placeholder} className={`${inputClasses} pr-20`} />
              </Field>
              {name === 'creatinine' && (
                <div className="mt-2">
                  <label htmlFor="creatinineUnit" className="mr-2 text-xs text-slate-600">Unidad de creatinina</label>
                  <select id="creatinineUnit" name="creatinineUnit" value={values.creatinineUnit} onChange={changeValue}
                    aria-describedby="creatinine-unit-help" className="min-h-10 rounded-lg border border-line bg-white px-2 text-sm text-navy">
                    <option value="mg/dL">mg/dL</option>
                    <option value="µmol/L">µmol/L</option>
                  </select>
                  <p id="creatinine-unit-help" className="mt-1 text-xs text-slate-600">Al cambiar de unidad, introduce de nuevo la creatinina.</p>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-600">Edad admitida de 18 a 120 años. Los avisos de revisión de biomarcadores permiten continuar el cálculo.</p>

      <div className="mt-5 rounded-xl border border-line bg-mist p-3.5">
        <button type="button" aria-expanded={includeAlbuminuria} aria-controls="albuminuria-input"
          onClick={() => {
            setIncludeAlbuminuria((previous) => !previous)
            setValues((previous) => ({ ...previous, acr: '' }))
            setErrors((previous) => ({ ...previous, acr: undefined }))
            onClear()
          }}
          className="flex min-h-10 w-full items-center justify-between gap-3 text-left text-sm font-bold text-navy">
          {includeAlbuminuria ? 'Quitar albuminuria' : 'Añadir albuminuria'}
          <Icon name="chevron" className={`size-4 shrink-0 text-teal ${includeAlbuminuria ? 'rotate-180' : ''}`} />
        </button>
        {includeAlbuminuria && (
          <div id="albuminuria-input" className="mt-3">
            <Field name="acr" label="Cociente albúmina/creatinina en orina (CAC o ACR)" unit="mg/g" error={errors.acr}>
              <input {...fieldProps('acr', 'mg/g')} inputMode="decimal" placeholder="Ej. 80" aria-describedby={`acr-unit acr-help${errors.acr ? ' acr-error' : ''}`} className={`${inputClasses} pr-20`} />
            </Field>
            <p id="acr-help" className="mt-2 text-xs leading-relaxed text-slate-600">Introduce el cociente ya calculado de tu análisis de orina, en mg/g. No es la albúmina en sangre ni una concentración aislada en orina. Si no dispones del CAC, deja el campo vacío; la eGFR se calculará igualmente.</p>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-navy px-5 text-sm font-bold text-white transition hover:bg-[#0c293e] disabled:opacity-60">
          {pending ? 'Calculando…' : 'Calcular eGFR'} <Icon name="arrow" className="size-4" />
        </button>
        <button type="reset" className="min-h-12 rounded-xl px-4 text-sm font-bold text-navy transition hover:bg-mist">Limpiar</button>
      </div>
    </form>
  )
}

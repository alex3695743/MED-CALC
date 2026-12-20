export const inputClasses = 'min-h-12 w-full rounded-xl border border-line bg-white px-3.5 text-base text-ink placeholder:text-slate-500 focus:border-teal focus:outline-offset-2 aria-invalid:border-red-600'

export default function InputField({ name, label, unit, error, warning, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="mb-2 block text-sm font-bold text-navy">{label}</label>
      <div className="relative">
        {children}
        {unit && (
          <span id={`${name}-unit`} className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm font-medium text-slate-600">
            {unit}
          </span>
        )}
      </div>
      {error && <p id={`${name}-error`} className="mt-1.5 text-sm text-red-700">{error}</p>}
      {!error && warning && <p id={`${name}-warning`} className="mt-1.5 text-sm text-amber-900">{warning}</p>}
    </div>
  )
}

export default function OptionSelector({ label, name, value, options, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold text-navy">{label}</legend>
      <div className="flex gap-2">
        {options.map(option => (
          <label key={option} className="flex-1 cursor-pointer">
            <input type="radio" name={name} checked={value === option} value={option}
              onChange={() => onChange(option)} required className="peer sr-only" />
            <span className="flex min-h-12 items-center justify-center rounded-xl border border-line text-sm font-semibold text-navy hover:border-teal peer-checked:border-teal peer-checked:bg-aqua peer-checked:text-teal peer-focus-visible:outline-2 peer-focus-visible:outline-teal">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

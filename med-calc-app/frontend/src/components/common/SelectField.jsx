import InputField, { inputClasses } from './InputField.jsx'

export default function SelectField({ name, label, options, value, onChange }) {
  return (
    <InputField name={name} label={label}>
      <select id={name} name={name} value={value} required className={inputClasses}
        onChange={event => onChange(event.target.value)}>
        <option value="" disabled>Selecciona una opción</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
    </InputField>
  )
}

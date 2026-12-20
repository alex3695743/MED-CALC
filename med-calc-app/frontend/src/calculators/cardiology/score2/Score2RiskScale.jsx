const bands = {
  low: ['Bajo', 'bg-[#63cba9]'], low_to_moderate: ['Bajo a moderado', 'bg-[#63cba9]'],
  moderate: ['Moderado', 'bg-[#f5cf68]'], high: ['Alto', 'bg-[#f59a63]'],
  very_high: ['Muy alto', 'bg-[#ee797d]'],
}

export default function Score2RiskScale({ category }) {
  const limits = category.thresholds_percent.map(value => value.toLocaleString('es-ES'))
  const three = limits.length === 2
  const keys = three ? ['low_to_moderate', 'high', 'very_high'] : ['low', 'moderate', 'high', 'very_high']
  const range = index => {
    if (!index) return '< ' + limits[0]
    if (index === limits.length) return '≥ ' + limits[index - 1]
    return limits[index - 1] + ' a < ' + limits[index]
  }
  return (
    <div className="mt-5 border-t border-white/15 pt-4">
      <h3 className="text-sm font-medium text-slate-200">{category.guide}</h3>
      <p className="mt-1 font-bold text-[#aeeae3]">Riesgo {category.label.toLowerCase()}</p>
      <ul className={'mt-5 grid gap-1 text-center text-xs ' + (three ? 'grid-cols-3' : 'grid-cols-4')}>
        {keys.map((key, index) => (
          <li key={key} className="relative" aria-current={key === category.level || undefined}>
            {key === category.level && <span aria-hidden="true" className="absolute -top-3 left-1/2 -translate-x-1/2 border-x-[6px] border-t-[7px] border-x-transparent border-t-white" />}
            <div className={'mb-2 h-2 rounded-full ' + bands[key][1]} />
            <p className="font-semibold">{bands[key][0]}</p>
            <p className="mt-1 text-[11px] text-slate-200">{range(index)} %</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

import Icon from '../common/Icon.jsx'

export default function CalculatorHeader({ current }) {
  return (
    <div className="mb-7 sm:mb-8">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-aqua px-3 py-1 text-xs font-bold text-teal">
              <Icon name={current.icon} className="size-3.5" /> {current.specialty}
            </span>
            <span className="text-xs font-semibold text-slate-600">{current.subtitle}</span>
          </div>
          <h1 className="font-serif text-[clamp(2rem,5.2vw,3.25rem)] leading-[1.12] font-bold tracking-tight text-navy">{current.title}</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">{current.description}</p>
        </div>

  )
}

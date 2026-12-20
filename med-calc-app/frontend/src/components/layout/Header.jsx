import Icon from '../common/Icon.jsx'

export default function Header({ calculators, current }) {
  return (
    <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-7">
          <a href="#contenido" className="inline-flex items-center gap-2.5 rounded-lg">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy text-white"><Icon name="pulse" /></span>
            <span className="leading-tight">
              <span className="block font-bold tracking-tight text-navy">MED-CALC</span>
              <span className="block text-xs text-slate-600">Calculadoras clínicas</span>
            </span>
          </a>
          <nav aria-label="Calculadoras" className="order-last flex w-full gap-1 rounded-xl bg-mist p-1 sm:order-none sm:w-auto">
            {calculators.map(item => (
              <a key={item.id} href={item.path} aria-current={item.id === current.id ? 'page' : undefined}
                className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold text-navy hover:bg-white aria-[current]:bg-navy aria-[current]:text-white">
                <Icon name={item.icon} className="size-4" /> {item.label}
              </a>
            ))}
          </nav>
          <a href="#ficha"  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-navy hover:bg-mist">
            <Icon name="book" className="size-4 text-teal" /> Ficha técnica
          </a>
        </div>
      </header>
  )
}

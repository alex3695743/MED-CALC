import Icon from '../common/Icon.jsx'

export default function Footer() {
  return (
    <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-4 text-xs text-slate-600 sm:px-7">
          <span className="inline-flex items-center gap-1.5 font-bold text-navy"><Icon name="flask" className="size-4 text-teal" /> MED-CALC · Prototipo académico</span>
          <span>Uso académico. Evita introducir datos identificativos.</span>
        </div>
      </footer>
  )
}

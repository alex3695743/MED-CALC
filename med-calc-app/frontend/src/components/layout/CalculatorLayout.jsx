import Header from './Header.jsx'
import Footer from './Footer.jsx'
import CalculatorHeader from '../calculator/CalculatorHeader.jsx'

export default function CalculatorLayout({ calculators, current, children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Saltar al contenido</a>
      <Header calculators={calculators} current={current} />
      <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-10 sm:px-7 sm:pt-10">
        <CalculatorHeader current={current} />
        {children}
      </main>
      <Footer />
    </div>
  )
}

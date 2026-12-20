import CalculatorLayout from './components/layout/CalculatorLayout.jsx'
import { calculators } from './calculatorRegistry.js'

const id = new URLSearchParams(location.search).get('calculadora')
const current = calculators.find(item => item.id === id) ?? calculators[0]
document.title = current.title + ' | MED-CALC'
document.querySelector('meta[name="description"]').content = current.description

export default function App() {
  return (
    <CalculatorLayout calculators={calculators} current={current}>
      <current.Page />
    </CalculatorLayout>
  )
}

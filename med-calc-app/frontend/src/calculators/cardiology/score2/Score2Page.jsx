import { useState } from 'react'
import { calculateScore2 } from '../../../api/score2.js'
import { useCalculation } from '../../../components/calculator/useCalculation.js'
import Score2Form from './Score2Form.jsx'
import Score2Results from './Score2Results.jsx'
import Score2Information from './Score2Information.jsx'
import { empty, explainFailure, fieldNames, selectModel, toPayload } from './score2Config.js'

export default function Score2Page() {
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState({})
  const { calculation, calculate, clearResult, panelRef } = useCalculation(calculateScore2, fieldNames, explainFailure)
  const model = selectModel(values)

  function update(next) {
    clearResult()
    setErrors({})
    setValues(next)
  }

  function submit(event) {
    event.preventDefault()
    setErrors({})
    calculate(toPayload(values), setErrors)
  }

  return (
    <>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Score2Form values={values} update={update} model={model} errors={errors}
          pending={calculation.pending} onSubmit={submit} clear={() => update(empty)} />
        <Score2Results {...calculation} panel={panelRef} model={model} country={values.country} />
      </div>
      <Score2Information />
    </>
  )
}

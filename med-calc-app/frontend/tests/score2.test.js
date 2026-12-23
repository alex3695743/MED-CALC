import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { calculateScore2 } from '../src/api/score2.js'
import { examples } from './score2Examples.js'
import { score2ReviewWarning } from '../src/calculators/cardiology/score2/score2Review.js'
import { countryCodes, empty, selectModel, toPayload, explainFailure } from '../src/calculators/cardiology/score2/score2Config.js'

test('Los códigos de los países corresponden al catálogo del motor', () => {
  const catalog = JSON.parse(readFileSync(new URL('../../backend/calculators/cardiology/score2/countries.json', import.meta.url)))
  assert.deepEqual(countryCodes, Object.fromEntries(Object.entries(catalog).map(([code, value]) => [value.name, code])))
})

test('Selección por edad y diabetes, sin dar por contestadas las preguntas', () => {
  for (const [age, diabetes, model] of [[39,'No',''], [40,'No','SCORE2'], [69,'Sí','SCORE2-Diabetes'],
    [70,'Sí',''], [70,'No','SCORE2-OP'], [89,'No','SCORE2-OP'], [90,'No',''], [55,'','']]) {
    assert.equal(selectModel({ age: String(age), diabetes }), model)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(toPayload(empty))), { cholesterol_unit: 'mg/dL' })
  assert.match(explainFailure({ pending: ['ascvd'] }), /antecedentes/)
})

test('Los ejemplos solo envían los datos de su modelo y admiten coma decimal', () => {
  const op = toPayload({ ...examples[3], hdl: '1,3' })
  assert.deepEqual(op, { age: 75, sex: 'F', country: 'ES', smoker: true, diabetes: 'none',
    sbp_mmhg: 140, total_cholesterol: 5.5, hdl_cholesterol: 1.3, cholesterol_unit: 'mmol/L',
    ascvd: false, familial_hypercholesterolemia: false, chronic_kidney_disease: false,
    lipid_lowering_therapy: false })
  const dm = toPayload({ ...examples[4], hbaUnit: '%', hba1c: '7,1' })
  assert.equal(dm.hba1c, 7.1)
  assert.equal(dm.hba1c_unit, '%')
  assert.equal(dm.egfr_source, 'CKD-EPI 2009')
  assert.equal(dm.severe_target_organ_damage, false)
  assert.ok(!('chronic_kidney_disease' in dm))
})

test('La web envía el formulario al endpoint de cálculo y rechaza respuestas incompletas', async t => {
  const body = toPayload(examples[0])
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/score2')
    assert.equal(options.method, 'POST')
    assert.deepEqual(JSON.parse(options.body), body)
    return Response.json({})
  })
  await assert.rejects(() => calculateScore2(body), { kind: 'response' })
})


test('La web rechaza un cálculo informativo sin motivos ni advertencia', async t => {
  const result = {
    display_percent: 4.6, categories: [{}], trace: { calculator_id: 'score2', terms: {} },
    applicability: { informational_only: true, exclusions: ['ascvd'] },
    clinical_assessment: { reasons: [] }, warnings: [],
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json(result))
  await assert.rejects(() => calculateScore2({}), { kind: 'response' })
  result.warnings.push('Solo informativo')
  result.clinical_assessment.reasons.push({ code: 'ascvd' })
  assert.deepEqual(await calculateScore2({}), result)
})

test('Los avisos de revisión comparan con la unidad escrita e incluyen los límites', () => {
  for (const [field, unit, lower, upper] of [
    ['pressure', 'mmHg', '100', '200'], ['total', 'mg/dL', '58', '387'],
    ['total', 'mmol/L', '1,5', '10'], ['hdl', 'mg/dL', '19', '175'],
    ['hdl', 'mmol/L', '0,5', '4,5'], ['hba1c', '%', '2', '21'],
    ['hba1c', 'mmol/mol', '1', '200'], ['filtration', 'mL/min/1,73 m²', '15', '200'],
  ]) {
    for (const value of ['', '0', 'abc', lower, upper]) {
      assert.equal(score2ReviewWarning(field, value, unit), undefined)
    }
    const below = String(Number(lower.replace(',', '.')) - 0.01)
    const above = String(Number(upper.replace(',', '.')) + 0.01)
    assert.match(score2ReviewWarning(field, below, unit), /Comprueba el dato y la unidad/)
    assert.equal(score2ReviewWarning(field, above, unit), score2ReviewWarning(field, below, unit))
  }
})

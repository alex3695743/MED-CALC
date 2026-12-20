// ESC 2021, figura 4. https://doi.org/10.1093/eurheartj/ehab484
const regionGroups = {
  Bajo: [
    'Bélgica', 'Dinamarca', 'España', 'Francia', 'Israel', 'Luxemburgo',
    'Noruega', 'Países Bajos', 'Reino Unido', 'Suiza',
  ],
  Moderado: [
    'Alemania', 'Austria', 'Chipre', 'Eslovenia', 'Finlandia', 'Grecia', 'Irlanda',
    'Islandia', 'Italia', 'Malta', 'Portugal', 'San Marino', 'Suecia',
  ],
  Alto: [
    'Albania', 'Bosnia y Herzegovina', 'Croacia', 'Eslovaquia', 'Estonia',
    'Hungría', 'Kazajistán', 'Polonia', 'República Checa', 'Turquía',
  ],
  'Muy alto': [
    'Argelia', 'Armenia', 'Azerbaiyán', 'Bielorrusia', 'Bulgaria', 'Egipto',
    'Georgia', 'Kirguistán', 'Letonia', 'Líbano', 'Libia', 'Lituania',
    'Macedonia del Norte', 'Marruecos', 'Moldavia', 'Montenegro', 'Rumanía',
    'Rusia', 'Serbia', 'Siria', 'Túnez', 'Ucrania', 'Uzbekistán',
  ],
}

export const regionByCountry = Object.fromEntries(
  Object.entries(regionGroups).flatMap(([region, names]) => names.map(name => [name, region]))
)
export const countries = Object.keys(regionByCountry).sort((a, b) => a.localeCompare(b, 'es'))

export const empty = {
  source: '', hbaUnit: 'mmol/mol', ascvd: '', familial_hypercholesterolemia: '',
  chronic_kidney_disease: '', lipid_lowering_therapy: '', severe_target_organ_damage: '',
  age: '', sex: '', country: '', smoking: '', diabetes: '', pressure: '',
  total: '', hdl: '', unit: 'mg/dL', diagnosis: '', hba1c: '', filtration: '',
}

export function selectModel({ age, diabetes }) {
  if (!age || !diabetes) return ''
  const years = Number(age)
  if (!Number.isInteger(years) || years < 40 || years > 89) return ''
  if (diabetes === 'Sí') return years < 70 ? 'SCORE2-Diabetes' : ''
  return years < 70 ? 'SCORE2' : 'SCORE2-OP'
}

export const countryCodes = {
  "Bélgica": "BE",
  "Dinamarca": "DK",
  "España": "ES",
  "Francia": "FR",
  "Israel": "IL",
  "Luxemburgo": "LU",
  "Noruega": "NO",
  "Países Bajos": "NL",
  "Reino Unido": "GB",
  "Suiza": "CH",
  "Alemania": "DE",
  "Austria": "AT",
  "Chipre": "CY",
  "Eslovenia": "SI",
  "Finlandia": "FI",
  "Grecia": "GR",
  "Irlanda": "IE",
  "Islandia": "IS",
  "Italia": "IT",
  "Malta": "MT",
  "Portugal": "PT",
  "San Marino": "SM",
  "Suecia": "SE",
  "Albania": "AL",
  "Bosnia y Herzegovina": "BA",
  "Croacia": "HR",
  "Eslovaquia": "SK",
  "Estonia": "EE",
  "Hungría": "HU",
  "Kazajistán": "KZ",
  "Polonia": "PL",
  "República Checa": "CZ",
  "Turquía": "TR",
  "Argelia": "DZ",
  "Armenia": "AM",
  "Azerbaiyán": "AZ",
  "Bielorrusia": "BY",
  "Bulgaria": "BG",
  "Egipto": "EG",
  "Georgia": "GE",
  "Kirguistán": "KG",
  "Letonia": "LV",
  "Líbano": "LB",
  "Libia": "LY",
  "Lituania": "LT",
  "Macedonia del Norte": "MK",
  "Marruecos": "MA",
  "Moldavia": "MD",
  "Montenegro": "ME",
  "Rumanía": "RO",
  "Rusia": "RU",
  "Serbia": "RS",
  "Siria": "SY",
  "Túnez": "TN",
  "Ucrania": "UA",
  "Uzbekistán": "UZ"
}

export const sourceCodes = {
  'CKD-EPI 2009': 'CKD-EPI 2009', 'CKD-EPI 2021': 'CKD-EPI 2021',
  'Otra ecuación': 'other', 'Desconocida': 'unknown',
}

export const flags = {
  ascvd: 'Enfermedad cardiovascular aterosclerótica',
  familial_hypercholesterolemia: 'Hipercolesterolemia familiar',
  chronic_kidney_disease: 'Enfermedad renal crónica',
  lipid_lowering_therapy: 'Tratamiento hipolipemiante actual',
  severe_target_organ_damage: 'Daño grave de órgano diana',
}

export function relevantFlags(diabetic) {
  return ['ascvd', 'familial_hypercholesterolemia', ...(diabetic
    ? ['severe_target_organ_damage'] : ['chronic_kidney_disease', 'lipid_lowering_therapy'])]
}

const yesNo = value => ({ Sí: true, No: false })[value]
const number = value => value.trim() ? Number(value.replace(',', '.')) : undefined

export function toPayload(v) {
  const diabetic = v.diabetes === 'Sí'
  const body = {
    age: number(v.age), sex: { Hombre: 'M', Mujer: 'F' }[v.sex],
    country: countryCodes[v.country], smoker: yesNo(v.smoking),
    diabetes: { Sí: 'type2', No: 'none' }[v.diabetes], sbp_mmhg: number(v.pressure),
    total_cholesterol: number(v.total), hdl_cholesterol: number(v.hdl), cholesterol_unit: v.unit,
  }
  for (const key of relevantFlags(diabetic)) {
    if (yesNo(v[key]) !== undefined) body[key] = yesNo(v[key])
  }
  if (diabetic) Object.assign(body, {
    age_at_diagnosis: number(v.diagnosis), hba1c: number(v.hba1c), hba1c_unit: v.hbaUnit,
    egfr: number(v.filtration), egfr_source: sourceCodes[v.source],
  })
  return body
}

export const fieldNames = {
  age: 'age', sbp_mmhg: 'pressure', total_cholesterol: 'total', hdl_cholesterol: 'hdl',
  age_at_diagnosis: 'diagnosis', hba1c: 'hba1c', egfr: 'filtration',
}

export function explainFailure({ pending = [] }) {
  if (pending.length) return 'Completa los antecedentes antes de calcular.'
}

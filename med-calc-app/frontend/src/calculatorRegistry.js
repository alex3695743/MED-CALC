import EgfrPage from './calculators/nephrology/egfr/EgfrPage.jsx'
import Score2Page from './calculators/cardiology/score2/Score2Page.jsx'

export const calculators = [
  {
    id: 'egfr', label: 'eGFR', icon: 'droplet', specialty: 'Nefrología',
    title: 'Filtrado glomerular estimado', subtitle: 'CKD-EPI · Adultos',
    description: 'Calculadora de eGFR a partir de creatinina, cistatina C o ambos marcadores.',
    path: './', Page: EgfrPage,
  },
  {
    id: 'score2', label: 'SCORE2', icon: 'heart', specialty: 'Cardiología',
    title: 'Riesgo cardiovascular a 10 años', subtitle: 'ESC · Prevención primaria',
    description: 'Estimación con SCORE2, SCORE2-OP o SCORE2-Diabetes según la edad y la presencia de diabetes tipo 2.',
    path: './?calculadora=score2', Page: Score2Page,
  },
]

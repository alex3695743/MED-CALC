# SCORE2 · Preparación de datos

GET /api/score2/metadata describe el catálogo. POST /api/score2/validate comprueba los datos.
POST /api/score2 calcula el porcentaje a diez años con el mismo JSON. En Android se usan
MedCalc.validateScore2 y MedCalc.calculateScore2 con el JSON serializado en payload.
La ruta de cálculo devuelve 422 si faltan antecedentes, hay datos inválidos o no hay
modelo para la edad y la diabetes. Ante exclusiones o dudas sobre la ecuación renal,
devuelve 200 con applicability.informational_only activado y una advertencia. La respuesta incluye risk_percent sin redondear, display_percent a una
décima, categories por guía y trace con entradas, términos, constantes y revisión del motor.
Los resultados son experimentales y están pendientes de revisión clínica.

Ejemplo de entrada para España

    {
      "age": 55, "sex": "M", "country": "ES", "smoker": false, "diabetes": "none",
      "sbp_mmhg": 140, "total_cholesterol": 220, "hdl_cholesterol": 50,
      "cholesterol_unit": "mg/dL", "ascvd": false, "familial_hypercholesterolemia": false,
      "chronic_kidney_disease": false, "lipid_lowering_therapy": false
    }

El país se identifica por su código ISO de dos letras. El colesterol también admite mmol/L.
Con diabetes type2 se añaden age_at_diagnosis en años, hba1c, hba1c_unit (% o mmol/mol),
egfr en mL/min/1,73 m², egfr_source (CKD-EPI 2009, CKD-EPI 2021, other o unknown)
y severe_target_organ_damage. Este último requiere valorar también albuminuria y
complicaciones microvasculares según ESC 2023. La TFGe aislada no descarta daño grave.

Los datos mal formados o sin modelo disponible devuelven 422. Un 200 puede indicar
excluded o pending. Solo eligible contiene predictores. La procedencia de la TFGe
distinta de CKD-EPI 2009 requiere revisión. La selección de modelo es provisional.

Las fuentes están en catalog.py y tests/cardiology/score2/data/sources.json.
En SCORE2-OP se aplican los factores de la tabla 1, como indica la tabla 2 del
[suplemento de Cambridge](https://api.repository.cam.ac.uk/server/api/core/bitstreams/9b6ae3ce-c7a3-4cdc-90e2-4222adf48505/content#page=12). Con los datos de la tabla 3
se reproducen los riesgos previos al ajuste (29,7 % y 24,4 %). Tras el ajuste se obtienen
18,6 % y 15,2 % en lugar del 19,3 % y el 14,0 % de los ejemplos, que emplean otras constantes.
Las pruebas reproducen ambas variantes y el informe deja registrada la discrepancia.
Ejecutar python -m tests --strict desde backend.


## Categoría clínica y avisos

El campo clinical_assessment compara la categoría por porcentaje (ESC/EAS 2025
o ESC 2023 en diabetes) con los criterios adicionales. El porcentaje y las escalas
permanecen intactos. Se aplica como mínimo riesgo alto con PAS ≥180 mmHg,
colesterol total >310 mg/dL o >8 mmol/L según la unidad de entrada y, en diabetes,
TFGe ≥45 y <60. Este último criterio sigue la [calculadora de CardioTeca](https://www.cardioteca.com/calculadoras-prevencion-cardiovascular/7785-calculadora-score2-score2-op-y-score2-diabetes-riesgo-cardiovascular-integrado-segun-guias-esc-2021-2025.html).
Una TFGe aislada no confirma enfermedad renal crónica. Hay que revisar la
persistencia y la albuminuria. No se valoran la presión diastólica ni el LDL.

Si el cálculo es solo informativo, el porcentaje, sus escalas y el desglose se
conservan como ejercicio matemático. La categoría se deriva exclusivamente de
criterios independientes. La enfermedad aterosclerótica establecida, la diabetes
con TFGe <45 o el daño grave de órgano diana en diabetes implican riesgo muy alto.
Con hipercolesterolemia familiar el mínimo es alto. minimum_only indica un límite
inferior. Sin criterios suficientes, level y label son nulos. El tratamiento
hipolipemiante y la enfermedad renal sin estadio no fijan por sí solos la categoría.
Este contrato es idéntico en FastAPI y en el motor local de Android.

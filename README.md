# MED-CALC

Aplicación web destinada para el calculo de calculadoras clínicas.
Por el momento, posee la calculadora eGFR y sus derivados tests.

## Requisitos

Antes de empezar, instala:

- [Node.js](https://nodejs.org/) 22.12 o superior (incluye el requisito de las dependencias de KaTeX).
- [Python](https://www.python.org/downloads/) 3.11 o superior, con `pip`.

El proyecto usa `pnpm` para el frontend. Corepack se incluye con Node.js y permite usarlo sin instalarlo de forma global.

## Instalación

Clona el repositorio y sitúate en la carpeta de la aplicación:

```bat
git clone <URL_DEL_REPOSITORIO>
cd MED-CALC\med-calc-app
```

### Backend

Desde `med-calc-app`, crea el entorno virtual e instala las dependencias:

```bat
cd backend
python -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### Frontend

En otra terminal, desde `med-calc-app`, instala las dependencias del frontend:

```bat
cd frontend
corepack enable
pnpm install --frozen-lockfile
```

## Ejecutar la aplicación

Se necesitan dos terminales, una para el backend y otra para el frontend.

### 1. Iniciar el backend

Desde `med-calc-app\backend`:

```bat
.venv\Scripts\activate
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

La documentación interactiva de la API estará disponible en [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### 2. Iniciar el frontend

Desde `med-calc-app\frontend`:

```bat
pnpm dev
```

Abre la dirección que muestre Vite, normalmente [http://localhost:5173](http://localhost:5173/). El frontend se comunica con el backend local en el puerto 8000.

Para detener cualquiera de los servicios, pulsa `Ctrl+C` en su terminal.

## Ejecutar los tests

Con el backend detenido o iniciado, desde `med-calc-app\backend`:

```bat
.venv\Scripts\activate
python -m pip install -r tests\requirements.lock
python -m tests
```

Las pruebas están reunidas en `backend/tests/test_suite.py`. Al finalizar, se muestra el resultado en la terminal y se genera el informe `backend/tests/reports/latest-report.json`.

## Identificación y trazabilidad

La calculadora se identifica como **N1-eGFR-CKD-EPI**. La versión de la aplicación es **0.3.0**.
La ficha actual es la **1.2.0**, revisada el **23/11/2026**. Incluye casos de prueba, límites, reglas de discrepancia, criterios de aceptación y reproducción. La verificación de software superada se distingue de las cuestiones pendientes de revisión clínica.

Los metadatos compartidos están en [`med-calc-app/calculator-metadata.json`](med-calc-app/calculator-metadata.json).
Incluyen identificador, versión y huella SHA-256 de la ficha, ecuaciones y referencias:

- CKD-EPI 2021 sin raza, creatinina y combinada: Inker et al., DOI [10.1056/NEJMoa2102953](https://doi.org/10.1056/NEJMoa2102953).
- CKD-EPI cistatina C 2012: Inker et al., DOI [10.1056/NEJMoa1114248](https://doi.org/10.1056/NEJMoa1114248).
- Referencia operativa: [ecuaciones para adultos del NIDDK](https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults).
- Categorías G/A y matriz: [KDIGO 2024](https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf).

En **Ficha de la calculadora → Información y referencias** se consultan estos datos, las versiones del frontend y del backend y el registro de cambios.
`GET /api/metadata` devuelve la información general del backend. `POST /api/egfr` añade `trace` a la respuesta, con fecha UTC, entradas numéricas aceptadas, unidades originales, valores normalizados, conversiones y ecuaciones principal y de comparación. El resultado, la categoría y la valoración de albuminuria permanecen en la misma respuesta.
**Detalles del cálculo**, bajo el resultado, muestra esa información para poder reconstruirlo. No se almacena un historial de consultas.

Cada ecuación incluye `expression` (expresión algebraica), `variables` (símbolos, definición y unidades), `coefficients` (valores F/M y unidades), `output_unit` y `notes`. El backend genera `expression_latex` desde el árbol de la misma expresión, sin ejecutarla. Se devuelve tanto en `/api/metadata` como en la ecuación principal y las comparaciones de `trace` (esquema 1.1.0).
**Ver ecuación**, cerrado por defecto bajo el resultado, sigue el método seleccionado y permite consultar la fórmula antes de calcular. KaTeX se carga al abrirlo; las fórmulas, variables y coeficientes proceden del backend. La ejecución numérica sigue en `egfr.py`.
La batería existente contrasta las expresiones documentales con los 126 casos fijados, para ambos sexos, y verifica sus unidades y su presencia en la API.
La ficha se encuentra en [`Ficha tecnica eGFR CKD EPI.docx`](<Ficha tecnica eGFR CKD EPI.docx>); su ruta y huella están sincronizadas con los metadatos.

Las revisiones incluyen el commit de Git, si está disponible, y si hay cambios locales en los archivos del componente.
Un commit con cambios locales no identifica por sí solo el código ejecutado: se añade una huella SHA-256 del contenido de los archivos del componente, ordenados por ruta relativa, con saltos de línea LF. Cada ruta y contenido se separan con un byte nulo.
La huella del backend cubre `calculator-metadata.json`, `main.py`, `egfr.py`, `metadata.py` y `requirements.txt`.
La del frontend cubre el mismo JSON, `src/`, `index.html`, `vite.config.js`, `package.json` y `pnpm-lock.yaml`.
Estas huellas identifican archivos de código y configuración; no incluyen datos introducidos por el usuario ni certifican el entorno completo de ejecución.

El backend fija los metadatos al arrancar y el frontend al iniciar Vite o compilar. **Reinicia ambos servicios tras cambiar código o metadatos**; para una publicación vuelve a generar el frontend.
Sin Git se muestran commit y estado como no disponibles, manteniendo la huella de archivos.
Al revisar la ficha, actualiza su versión, fecha de registro y SHA-256 en el JSON. Al publicar una versión de la app, actualiza `app_version`, la versión de `frontend/package.json` y el registro de cambios.
Consulta el [registro de cambios](med-calc-app/CHANGELOG.md).

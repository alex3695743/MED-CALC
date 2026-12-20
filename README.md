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

## Configurar la conexión con la API

El frontend centraliza la comunicación HTTP en `frontend/src/api/client.js`.
`frontend/src/api/egfr.js` expone `getCalculatorMetadata()` y `calculateEgfr()`;
la pantalla conserva la conversión de entradas y delega la consulta en
`frontend/src/hooks/useEgfrCalculation.js`. Este hook mantiene los estados de carga,
resultado y error, traduce los errores 422 a los campos del formulario y gestiona
la cancelación y el foco del panel al terminar. Solo la consulta vigente puede actualizar
el resultado o los errores. Al limpiar, iniciar otro cálculo o desmontar la pantalla,
se cancelan la consulta anterior y cualquier cambio de foco pendiente.
Las peticiones tienen un límite de 15 segundos, incluida la lectura de la respuesta.
Cambiar los datos, limpiar el formulario o salir de la pantalla sigue cancelando la consulta.

Sin configuración adicional, la base es `/api`: durante el desarrollo el proxy de Vite
la reenvía al backend local. Para utilizar otro servidor, copia
`med-calc-app/frontend/.env.example` a `.env.local` en esa misma carpeta y ajusta:

```dotenv
VITE_API_BASE_URL=https://servidor.example/api
```

Sustituye el dominio de ejemplo por el servidor real. La base **incluye `/api`**;
el cliente añade `/metadata` o `/egfr` y admite una barra final en la base.
Reinicia Vite tras cambiarla; para una entrega vuelve a compilar con `pnpm build`.
Las variables `VITE_` son públicas y se incorporan a la compilación, por lo que no deben
contener contraseñas ni claves privadas ([documentación de Vite](https://vite.dev/guide/env-and-mode)).

El proxy de desarrollo no se incluye en `dist/`. En un despliegue web con `/api`,
el servidor web debe dirigir esa ruta hacia FastAPI. Para Android se utilizará una URL
HTTPS absoluta para la versión web distribuida. Cuando el frontend web y FastAPI
tengan orígenes distintos, el servidor debe autorizar el del frontend mediante CORS.

## APK de depuración Android con cálculo local

El APK incluye React y el motor de cálculo Python. Android llama al motor mediante
un plugin local de Capacitor. El navegador sigue utilizando el cliente HTTP y FastAPI.
`VITE_API_BASE_URL` configura las peticiones HTTP de la versión web.

Para compilar Android, usa Node.js 22 o superior, Android SDK Platform 36 y JDK 21
para el Gradle del proyecto. En `med-calc-app/backend`, prepara el entorno virtual
con Python 3.12 e instala `requirements.txt`. Gradle usa ese entorno para generar
una instantánea de los metadatos y empaquetar el mismo código de cálculo. Si tu
entorno está en otra ruta, configura `medCalcPython` en las propiedades de Gradle
con la ruta al ejecutable de Python 3.12.

Desde `med-calc-app/frontend`, ejecuta:

```powershell
pnpm install --frozen-lockfile
.\tools\prepare-android-debug.ps1
pnpm exec cap open android
```

El directorio `android/` contiene el plugin y la configuración nativa de MED-CALC.
La primera compilación descarga Chaquopy y el intérprete Android. Desde Android
Studio, selecciona el teléfono y pulsa **Run**. También puedes ejecutar
`.\gradlew.bat :app:assembleDebug` desde `frontend/android`. El APK estará en
`app/build/outputs/apk/debug/app-debug.apk`. Esta compilación admite teléfonos
ARM de 64 bits y emuladores x86 de 64 bits.

Para verificar el cálculo local, cierra la app tras instalarla, desconecta el USB,
activa el modo avión y vuelve a abrirla. Repite un caso de referencia con datos
ficticios. Compara el resultado, la categoría, los avisos y la traza con la versión web.

## Pruebas del cliente de API

Desde `med-calc-app/frontend`:

```bat
pnpm test
pnpm build
```

Las pruebas usan el ejecutor integrado de Node.js, sin dependencias adicionales ni acceso
a servidores externos. Comprueban las rutas locales y remotas, los payloads, los errores
422, los fallos HTTP y de red, las respuestas no JSON, el tiempo de espera y la cancelación
durante la lectura de una respuesta.

## Pruebas del hook de cálculo

Desde `med-calc-app/frontend`, ejecuta:

```bat
pnpm test:hooks
```

Se inicia Vite y se abre `/tests/useEgfrCalculation.html` en el navegador.
La página ejecuta automáticamente 11 pruebas y muestra el número de aciertos y fallos;
recarga para repetirlas y detén Vite con `Ctrl+C` al terminar. Si ya tienes Vite abierto,
puedes visitar esa ruta directamente. Estas pruebas son independientes de `pnpm test`,
que ejecuta las pruebas HTTP en Node.js.

Las pruebas montan el hook con React, React DOM y `StrictMode` en un DOM real, sin
dependencias adicionales. Simulan la red y controlan el momento de cada respuesta
para comprobar errores por campo, reintentos, cancelación, respuestas fuera de orden,
desmontaje y foco. No necesitan el backend ni envían consultas a un servidor externo.
La página de pruebas no forma parte de la compilación normal de la aplicación.

## Ejecutar los tests

Con el backend detenido o iniciado, desde `med-calc-app\backend`:

```bat
.venv\Scripts\activate
python -m pip install -r tests\requirements.lock
python -m tests
```

Las pruebas de eGFR se encuentran en `backend/tests/nephrology/egfr/`. El ejecutor admite filtros combinables y el modo estricto.

```bat
python -m tests --strict
python -m tests --calculator egfr
python -m tests --specialty nephrology
python -m tests --calculator egfr --group equations
```

El informe global se guarda en `tests/reports/latest-report.json` y el de eGFR en `tests/reports/nephrology/egfr/latest-report.json`. Los grupos individuales escriben en `groups/<grupo>/` dentro de la carpeta de informes de la calculadora. Una ejecución filtrada conserva el último informe global.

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

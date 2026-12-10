# Registro de cambios

## Sin publicar — 10/12/2026

- Separada la comunicación con la API de la pantalla eGFR mediante un cliente HTTP y operaciones de cálculo y metadatos.
- Añadida `VITE_API_BASE_URL`, con `/api` por defecto y ejemplo de configuración para un servidor externo.
- Conservados los errores de validación por campo y la cancelación de consultas; añadido un límite de espera de 15 segundos.
- Añadidas pruebas del cliente con el ejecutor integrado de Node.js. El motor Python y las ecuaciones mantienen su implementación.
- Extraída la gestión del cálculo a `useEgfrCalculation`: estado, cancelación, errores por campo y foco del panel. Una consulta reemplazada o cancelada no puede modificar la pantalla.
- Añadidas 11 pruebas en navegador con React y StrictMode, ejecutables mediante `pnpm test:hooks`, sin nuevas dependencias.

## 0.3.0 — 25/11/2026

- Añadidas las expresiones algebraicas de las tres ecuaciones a los metadatos y a la traza del cálculo, con variables, unidades, coeficientes por sexo y unidad del resultado.
- Generada la representación LaTeX desde una sola expresión registrada por ecuación, sin ejecutar expresiones en producción.
- Añadido Ver ecuación, cerrado por defecto y asociado al método seleccionado, con representación matemática mediante KaTeX.
- Contrastadas las expresiones documentales con los 126 casos de referencia en la batería existente; las funciones de cálculo conservan su implementación.
- Actualizado el esquema de la traza a 1.1.0. Sincronizadas la ruta y la huella de la ficha tras su traslado a la raíz del repositorio, conservando su versión documental 1.2.0.

## Ficha 1.2.0 — 23/11/2026

- Completados los apartados de regresión, criterios de aceptación y reproducción de la ficha técnica.
- Actualizados los límites de validación, los avisos, la discrepancia, la albuminuria y la trazabilidad conforme a la implementación existente.
- Añadidos ejemplos identificados y una matriz que relaciona requisitos, fuentes, pruebas y criterios de aceptación.
- Unificadas las versiones documentales: el registro inicial de metadatos 1.0.0 y el pie anterior del Word 1.1 se sustituyen por 1.2.0.
- Actualizada la huella SHA-256 de la ficha en los metadatos. La aplicación permanece en 0.2.0; las cuestiones clínicas pendientes quedan explícitas.

## 0.2.0 — 23/11/2026

- Añadida la identificación N1-eGFR-CKD-EPI, el registro de la ficha 1.0.0 y las referencias con DOI.
- Añadidos `GET /api/metadata` y `trace` en las respuestas de `POST /api/egfr`.
- Añadidos los desplegables Información y referencias y Detalles del cálculo.
- Identificadas las versiones del backend y del frontend con commit, estado de cambios locales y huellas SHA-256.
- Incluidas las entradas, unidades, conversiones y ecuaciones utilizadas en cada respuesta.
- Ampliadas las comprobaciones de la batería existente para la procedencia de los resultados y su repetición a partir de la traza.

El registro visible en la aplicación se mantiene en `calculator-metadata.json`, junto con el resto de metadatos.
La versión 1.0.0 de la ficha identifica la copia existente registrada el 23/11/2026; no implica una nueva validación clínica.
Las funciones matemáticas de eGFR y las reglas de albuminuria conservan su implementación.

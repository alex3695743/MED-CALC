# Registro de cambios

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

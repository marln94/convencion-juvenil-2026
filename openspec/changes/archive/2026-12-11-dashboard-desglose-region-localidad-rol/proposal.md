# Proposal

## Why

El dashboard del panel muestra conteos globales, pero no permite ver cómo se distribuyen las personas registradas por región, localidad y rol ni cuántas personas se inscribieron para asistir cada día. El equipo organizador necesita ese desglose para coordinar logística (transporte, alimentación, materiales) por zona y dimensionar la asistencia diaria sin salir del dashboard.

## Contexto

- El dashboard (`apps/panel/src/vistas/Dashboard.tsx`) ya descarga la lista completa de participantes paginando `/inscripciones` y calcula las estadísticas sobre ese arreglo en memoria.
- `ResumenParticipante` y `aResumen()` (`services/api/src/repos/participantes.ts`) descartan `region`, `localidad`, `rol` y `diasAsistencia`, aunque el `Participante` completo sí los almacena.
- `region` es un catálogo cerrado (`1`–`13`) con etiqueta legible; la lista de opciones está duplicada en `apps/registro/src/App.tsx` y `apps/panel/src/vistas/RegistroInsitu.tsx`.
- `diasAsistencia` es una selección múltiple obligatoria entre los cuatro días de la convención; el catálogo de días también está duplicado en ambos formularios.
- En teléfonos, una sección inline extensa empuja hacia abajo el buscador y la lista de recientes; el desglose necesita una presentación que no alargue el dashboard.
- La bandeja de pagos (`BandejaPagosItem`) solo expone nombre, correo, estado y comprobante; al revisar un pago el admin no ve la región, localidad, rol, días de asistencia, equipo ni check-in del participante.
- `localidad` es texto libre y solo se recorta con `trim()` al guardar. En datos reales ya existen variantes de formato de una misma localidad (mayúsculas/minúsculas, espacios, comas, guiones, acentos) y también variantes semánticas/typos que no son seguras de fusionar automáticamente.
- Escala esperada: hasta ~800 asistentes. La agregación en cliente es trivial.

## What Changes

- `ResumenParticipante` incorpora `region`, `localidad`, `rol` y `diasAsistencia`, y el repositorio los pobla en cada listado (mismo patrón que `fechaRegistro`).
- El dashboard de administración agrega un botón para mostrar/ocultar un desglose de personas registradas por región, localidad y rol, en una vista tipo tabla compatible con móvil.
- El desglose se calcula en el cliente a partir de la lista ya cargada (todas las personas registradas) y su total coincide con el total de inscritos del dashboard.
- El mismo panel de desglose muestra una estimación de asistencia por día: cuántas personas declararon asistir a cada uno de los cuatro días, con su distribución por rol.
- En teléfonos el desglose se presenta en un modal a pantalla completa con contenido desplazable y cierre explícito, para no empujar el resto del dashboard; en pantallas medianas y grandes se mantiene inline.
- La bandeja de revisión de pagos agrega un botón «Ver detalles» en cada fila, disponible en todos los estados de pago, que despliega contacto, correo, región legible, localidad, rol, días de asistencia, equipo y check-in del participante sin salir de la vista.
- `BandejaPagosItem` incorpora `contacto`, `region`, `localidad`, `rol`, `diasAsistencia`, `equipoColor` y `checkIn`, poblados por el handler de la bandeja (mismo patrón que los campos ya expuestos).
- La localidad se agrupa por una normalización de formato de solo lectura (sin fuzzy matching): recorte y colapso de espacios, mayúsculas/minúsculas, acentos/diacríticos (conservando `ñ`) y signos separadores equivalentes. No se reescriben datos guardados.
- Se centralizan los catálogos de regiones (id → etiqueta) y de días de la convención en `@convencion/shared-types` para reutilizarlos en registro, registro in situ, validación y el desglose.

## Non-goals

- No se crea un endpoint nuevo de agregación ni se cambia el contrato HTTP más allá de los campos adicionales en cada ítem del listado.
- No se modifica la forma en que se guardan `localidad`/`region`/`rol` (sin cambios de validación ni de escritura).
- No se corrigen datos históricos en la base de datos ni se aplica fuzzy matching/alias semántico automático para localidades.
- No se agrega filtrado del desglose por estado de pago/llegada, exportación ni ordenamiento configurable en esta iteración.
- No se agrega un pronóstico estadístico de asistencia ni se cruza con check-in real; la estimación usa los días declarados al inscribirse.
- No se modifica la selección de días ni se corrigen datos históricos de `diasAsistencia`.
- No se agrega edición de datos del participante desde el detalle de la bandeja de pagos.
- No se cambia el buscador por nombre ni otras vistas del panel.

## Capabilities

### New Capabilities

<!-- ninguna -->

### Modified Capabilities

- `busqueda-participantes`: cada ítem del listado incluye `region`, `localidad`, `rol` y `diasAsistencia` para que el cliente pueda agrupar la distribución de inscritos y estimar la asistencia por día.
- `panel`: el dashboard de administración ofrece un desglose por región, localidad y rol y una estimación de asistencia por día, con agrupación por normalización de formato de la localidad y presentación en modal legible en móvil.
- `revision-pagos`: cada ítem de la bandeja incluye los datos extendidos del participante y la vista permite consultarlos bajo demanda en todos los estados de pago.

## Impact

- **`packages/shared-types`**: `ResumenParticipante` en `src/dtos.ts` gana campos requeridos; `BandejaPagosItem` gana los datos extendidos del participante; nuevos catálogos compartidos de regiones (id/etiqueta) y días (valor/etiqueta/número) exportados para UI y validación.
- **`services/api`**: `aResumen()` en `src/repos/participantes.ts`; el handler de la bandeja de pagos puebla los campos nuevos; validación deriva los ids de días del catálogo; fixtures/expectativas de tests de listado, bandeja y handlers que construyen resúmenes.
- **`apps/panel`**: constructores manuales de `ResumenParticipante` (`Checkin`, `Pagos`, `RegistroInsitu`, fixture de cola), nuevo módulo de agregación + tests (región/localidad/rol y asistencia por día), `Dashboard.tsx` (botón, desglose inline en desktop, modal en móvil y visualización de asistencia) y `Pagos.tsx` (botón «Ver detalles» y panel de datos bajo la fila).
- **`apps/registro` y `apps/panel` (formulario in situ)**: consumen los catálogos compartidos de regiones y días en lugar de las constantes duplicadas.
- **Sin cambios de infraestructura ni migración de datos**. La caché PWA de `/inscripciones` (`StaleWhileRevalidate`) puede servir una respuesta vieja en el primer refresco post-deploy; el desglose debe tolerar campos faltantes hasta que llegue la respuesta fresca.

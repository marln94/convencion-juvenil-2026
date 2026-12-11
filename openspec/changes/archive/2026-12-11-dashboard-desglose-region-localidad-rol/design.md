# Design

## Context

El dashboard (`apps/panel/src/vistas/Dashboard.tsx`) ya pagina `/inscripciones` completo y calcula las estadísticas sobre `todos` en memoria. `ResumenParticipante`/`aResumen()` (`services/api/src/repos/participantes.ts`) exponen `fechaRegistro`, estado y equipo, pero descartan `region`, `localidad` y `rol`, aunque el `Participante` los guarda. La búsqueda/índice local (`buscarEnIndice`) solo usa `nombre`.

`localidad` es texto libre con solo `trim()` al persistir (registro y registro in situ). Datos reales muestran variantes de formato (`San Lorenzo, Valle` / `San lorenzo valle` / `San Lorenzo,Valle`, guiones/mayúsculas/acentos) y también variantes semánticas o typos (`Lapuente` vs `La Puente`, `San Lorenzo` vs `San Lorenzo, Valle`, `San Lorezo`). `region` es un select `1`-`13` con etiqueta legible duplicada en dos formularios. `diasAsistencia` es una selección múltiple obligatoria entre cuatro días, con el catálogo de días duplicado en los mismos formularios.

Restricciones: panel PWA con uso offline; hasta ~800 registros; la capa de UI no tiene `Dialog`; el listado de `/inscripciones` se cachea con `StaleWhileRevalidate` en el service worker.

## Goals / Non-Goals

**Goals:**
- Desglose por región, localidad y rol visible en el dashboard, mobile friendly, calculado en cliente sobre los datos ya cargados.
- Estimación de asistencia por día (incluyendo distribución por rol) calculada sobre los días declarados por cada persona registrada.
- `region`, `localidad`, `rol` y `diasAsistencia` disponibles en cada `ResumenParticipante` para agrupar y para mantener el índice local consistente.
- Agrupación de localidad por normalización de formato (solo lectura), tolerante a datos faltantes.
- Catálogos de regiones (id/etiqueta) y días compartidos para no duplicarlos una tercera vez.
- En móvil, el desglose no debe empujar el resto del dashboard: se abre como modal de pantalla completa.

**Non-Goals:**
- Endpoint de agregación, filtros del desglose, exportación, orden configurable.
- Pronóstico estadístico de asistencia o cruce con check-in real; la estimación usa los días declarados al inscribirse.
- Normalización al guardar, migración/corrección de datos históricos, fuzzy matching o alias semánticos.
- Cambiar búsqueda por nombre ni el contrato HTTP más allá de campos adicionales en el ítem.

## Decisions

### D1. Enriquecer `ResumenParticipante` y agregar en el cliente (elegido)

Agregar `region: string`, `localidad: string`, `rol: Rol` a `ResumenParticipante` y poblarlos en `aResumen()`. El dashboard deriva el desglose de `todos` con `useMemo` (misma fuente que las tarjetas), por lo que el total cierra y funciona con datos ya cargados/offline.

- **Por qué sobre un endpoint agregado**: reutiliza la carga y el caché existentes, no agrega ruta/handler, funciona offline y mantiene una sola fuente de verdad. El costo es +3 campos × ~800 registros.
- **Campos requeridos en el tipo**: igual que `fechaRegistro`, obliga a actualizar los constructores manuales en compilación. Los 4 puntos ya tienen los valores (`Checkin.aResumen` recibe `Participante` completo; `Pagos` usa `resultado.participante`; `RegistroInsitu` construye el payload con `region/localidad/rol`; fixture de `cola.test.ts`). Se actualizan `aResumen` de check-in, los `agregarAlIndice` de pagos/registro in situ y el fixture.
- **Defensa ante caché vieja**: una respuesta `StaleWhileRevalidate` previa al deploy puede no traer los campos. La agregación trata valores ausentes como faltantes (`?? ''`) y los agrupa en “Sin región/localidad/rol”; el siguiente refresco trae los campos reales. No rompe render.

Alternativa descartada: endpoint `/inscripciones/desglose` que escanea y agrupa en el servidor. Aporta poco (el cliente ya tiene los datos) y no sirve offline.

### D2. Normalización de localidad solo de lectura (capa 1)

Función pura `claveLocalidad(valor: string): string` usada únicamente para la clave de agrupación; el valor persistido nunca cambia.

Regla (determinista): `trim` → colapsar espacios internos → minúsculas → normalizar NFD y remover diacríticos **conservando `ñ`** → mapear separadores `- _ , . / ( )` y similares a espacio → remover puntuación restante → colapsar espacios.

La etiqueta visible por grupo es la **variante original más frecuente** (comparada tras trim+colapso de espacios), con desempate estable. La agrupación se hace por par `(region, claveLocalidad)` para no mezclar regiones.

Cubre el ruido de formato observado (mayúsculas, espacios, comas, guiones, acentos). **No** cubre ni intenta cubrir: concatenación/orden de palabras (`Lapuente`, `Jutiapa la Puente`), omisiones (`San Lorenzo` vs `San Lorenzo, Valle`), typos (`San Lorezo`), detalle agregado (`San Marcos`, departamento), duplicado de palabra. Esos quedan en filas separadas. No se hace fuzzy matching (riesgo de falsos positivos) ni escritura/corrección de datos.

Alternativa descartada: normalizar al guardar. El usuario pidió no cambiar nada al guardar; además no corregiría lo histórico.

### D3. Catálogo de regiones compartido

Mover el catálogo `id -> etiqueta` (las 13 regiones actuales) a `packages/shared-types` y reusarlo en `apps/registro`, `apps/panel/src/vistas/RegistroInsitu.tsx` y el desglose. La validación del API sigue validando los ids; puede derivarlos del catálogo compartido para evitar una tercera lista de ids.

Alternativa descartada: duplicar la lista en el dashboard (tercera copia).

### D4. UI: sección inline conmutada, tabla en desktop y lista compacta en móvil

- Control en `VistaHeader.acciones` junto a “Actualizar”: botón “Ver desglose”/“Ocultar desglose” con `aria-expanded` y `aria-controls`. Deshabilitado mientras `cargando`. Estado inicial colapsado.
- Sección inline debajo de las tarjetas de estadísticas y arriba del buscador/lista de recientes (sin modal, sin ruta nueva).
- Contenido derivado por módulo puro `apps/panel/src/lib/desglose.ts` (entrada: `ResumenParticipante[]`; salida: estructura agrupada + totales). Cubre normalización, buckets de faltantes, orden y totales. Tests unitarios del módulo (casos de formato reales + faltantes + totales).
- Render responsivo sin scroll horizontal:
  - `md+`: `<table>` (Región/Localidad | Joven | Encargado | Nexo | Total) con filas de grupo por región y fila de totales.
  - `<md`: tarjetas/lista por región; cada localidad muestra una línea de conteos compactos (`Joven · Enc. · Nexo · Total`). Mismos datos, distinta disposición.
- Reglas de datos: regiones por id ascendente, “Sin región” al final; localidades alfabéticas (`es`) por etiqueta visible dentro de la región; regiones sin personas no se muestran; columna “Sin rol” solo si existe algún conteo.

### D5. Índice local

`buscarEnIndice` filtra solo por nombre y el store es `put` sin migración de esquema; no requiere cambio estructural. Los resúmenes que se escriben en el índice (carga, check-in, pagos, registro in situ) pasarán a incluir los campos nuevos porque el tipo los exige. Entradas viejas del índice simplemente carecen de los campos y no se usan para el desglose (el desglose lee `todos`).

### D6. Asistencia estimada por día

`ResumenParticipante` incorpora `diasAsistencia: string[]`. El agregador `calcularAsistenciaPorDia(items)` recorre los cuatro días del catálogo compartido y cuenta una persona por cada día declarado, deduplicando valores repetidos dentro del mismo registro. Cada día expone total y conteos por rol; el orden es el del catálogo (jueves a domingo).

- **Por qué sobre una consulta aparte**: la lista ya está cargada y el cálculo es O(días × registros) con ~800 registros. Funciona offline y no agrega endpoint.
- **Semántica**: es una estimación de intención declarada al inscribirse, no una proyección estadística ni el check-in real. La UI lo aclara con un subtítulo.
- **Datos faltantes**: un registro sin `diasAsistencia` (caché vieja) no suma a ningún día; los valores desconocidos se ignoran. La sección no rompe el render.
- **Presentación**: tarjetas por día con fecha, total, porcentaje de inscritos, una barra proporcional y desglose compacto Joven/Enc./Nexo. En `md+` se muestran en una fila; en móvil se apilan dentro del modal.

### D7. Modal de pantalla completa en móvil

En viewports menores a `md` el botón del dashboard abre el desglose como un overlay fijo que cubre la pantalla (`role="dialog"`, `aria-modal="true"`, título asociado), con contenido desplazable, cierre explícito y cierre con `Escape`. El body conserva el scroll bloqueado mientras está abierto. En `md+` se mantiene la sección inline existente.

- **Por qué**: una sección inline con tabla/desglose y cuatro tarjetas de asistencia empuja demasiado el buscador y la lista; el modal conserva el dashboard y aísla la lectura.
- **Alternativa descartada**: navegación interna por pestañas; obliga a reemplazar el resumen completo y pierde el contexto de estadísticas al consultar el desglose.
- **Accesibilidad**: un solo `id` de sección para `aria-controls` (solo se renderiza una variante a la vez), foco inicial en el botón de cierre y restauración al cerrar, sin `Dialog` de la librería (no existe en la capa UI).

### D8. Detalles bajo demanda en la bandeja de pagos

`BandejaPagosItem` amplía con `contacto`, `region`, `localidad`, `rol`, `diasAsistencia`, `equipoColor` y `checkIn`. El handler ya itera el `Participante` completo, así que el detalle no agrega consultas ni endpoints.

- **Presentación**: cada fila conserva su composición compacta y agrega un botón «Ver detalles»/«Ocultar detalles» que despliega un bloque bajo la fila con un `<dl>` de una columna en móvil y dos en `sm+`. Un solo detalle abierto a la vez para no alargar la bandeja; el bloque usa fondo `paper` en lugar de borde para no sumar marcos negros.
- **Cobertura**: el control está disponible en los tres estados de pago y también sin comprobante; no altera el orden ni el estado de la bandeja.
- **Catálogos**: la región se muestra con `etiquetaRegion` y los días con `DIAS_CONVENCION`, ignorando valores desconocidos. Correo, equipo o días ausentes se muestran como valor faltante explícito.
- **Accesibilidad**: `aria-expanded` y `aria-controls` enlazan el botón con el bloque de detalle.
- **Alternativa descartada**: modal por fila; en una bandeja de revisión el detalle contextual bajo la fila evita perder el punto de la lista y el modal ya se reserva para el desglose en móvil.
- **Contrato**: el correo sigue oculto en la fila compacta y solo aparece al pedir el detalle, manteniendo la densidad de la bandeja.

## Risks / Trade-offs

- [Caché SW vieja sin los campos nuevos] → la agregación los trata como faltantes y los totales siguen cerrando; se corrige al refrescar. Mitigación: guardas `?? ''`/valor por defecto y `?? []` en los agregadores.
- [Variantes semánticas/typos de localidad quedan separadas] → desglose “best effort” en localidad. Mitigación aceptada: región (catálogo) es el eje exacto; la regla se documenta en la spec; correcciones profundas quedan a saneo de datos futuro.
- [Tipo requerido rompe constructores/fixtures] → fallo en compilación. Mitigación: es intencional y acotado (4 puntos del panel + tests de API), mismo patrón que `fechaRegistro`.
- [Doble render desktop/móvil] → pequeña duplicación de marcado. Mitigación: un solo modelo de datos (`desglose.ts`) y dos presentaciones finas; evita scroll horizontal.
- [Modal sin foco atrapado completo] → el panel no tiene `Dialog` y no se justifica una dependencia nueva; se implementa overlay con cierre por botón/Escape, foco inicial en cerrar y restauración al disparador. Mitigación aceptada para una app interna.
- [Asistencia por día sobreestima si un registro repite un día] → dentro de cada registro se deduplican los días con un `Set` antes de contar; el listado paginado no repite participantes entre páginas.
- [Respuesta vieja de la bandeja sin los campos extendidos] → el detalle muestra valores faltantes explícitos y el resto de la fila sigue operativa; se corrige al refrescar la bandeja.

## Migration Plan

Sin migración de datos ni de infraestructura. Despliegue normal (cambio aditivo en el payload del listado; clientes viejos ignoran campos extra). Rollback = revert del deploy.

## Open Questions

Ninguna. (Decidido: pivote; fuente `ResumenParticipante` en cliente; todas las registradas; normalización capa 1 solo al agrupar, sin cambios al guardar; sin fuzzy matching).
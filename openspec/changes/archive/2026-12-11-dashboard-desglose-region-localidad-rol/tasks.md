# Tasks

## 1. Tipos compartidos y catálogo de regiones

- [x] 1.1 Agregar `region: string`, `localidad: string`, `rol: Rol` a `ResumenParticipante` en `packages/shared-types/src/dtos.ts` y verificar que `pnpm --filter @convencion/shared-types typecheck` pasa.
- [x] 1.2 Extraer el catálogo de regiones (id + etiqueta, 13 entradas) a `packages/shared-types` y exportarlo; verificar que el paquete compila y exporta el catálogo.
- [x] 1.3 Reemplazar la constante `REGIONES` duplicada en `apps/registro/src/App.tsx` y `apps/panel/src/vistas/RegistroInsitu.tsx` por el catálogo compartido (y derivar ids en `services/api/src/lib/validacion.ts` si aplica), verificando que `pnpm typecheck` sigue pasando en esos paquetes.

## 2. Backend: poblar el resumen

- [x] 2.1 Incluir `region`, `localidad` y `rol` en `aResumen()` de `services/api/src/repos/participantes.ts` y verificar que los tests de listado fallan por el nuevo shape (red esperado).
- [x] 2.2 Actualizar fixtures/expectativas de `services/api/src/repos/participantes.test.ts` y los resúmenes construidos en `services/api/src/handlers/generar-equipos.test.ts` para incluir los campos nuevos, y verificar que `pnpm --filter @convencion/api test` queda en verde.
- [x] 2.3 Agregar/ajustar un caso que afirme que cada ítem listado incluye `region`, `localidad` y `rol`, y verificar que pasa.

## 3. Constructores del panel (alinear al nuevo tipo)

- [x] 3.1 Actualizar `aResumen()` en `apps/panel/src/vistas/Checkin.tsx` y los `agregarAlIndice(...)` de `apps/panel/src/vistas/Pagos.tsx` y `apps/panel/src/vistas/RegistroInsitu.tsx` para propagar `region`, `localidad` y `rol`, verificando con `pnpm --filter @convencion/panel typecheck`.
- [x] 3.2 Actualizar el fixture de `apps/panel/src/lib/cola.test.ts` con los campos nuevos y verificar que `pnpm --filter @convencion/panel test` pasa para ese archivo.

## 4. Lógica de agregación (capa 1)

- [x] 4.1 Crear `apps/panel/src/lib/desglose.ts` con `claveLocalidad` (normalización de formato: trim+colapso, minúsculas, sin acentos conservando `ñ`, separadores → espacio) y la función que agrupa por (región, claveLocalidad) y rol produciendo totales; exportar tipos de salida.
- [x] 4.2 Crear `apps/panel/src/lib/desglose.test.ts` cubriendo: unificación por mayúsculas/espacios/acentos/guiones-comas (`San Lorenzo, Valle`/`San lorenzo valle`), conservación de `ñ`, no fusión de variantes semánticas (`San Lorenzo` vs `San Lorenzo, Valle`, `Lapuente` vs `La Puente`), bucket de faltantes, orden de regiones/localidades y que el total coincide con la cantidad de entradas; verificar con `pnpm --filter @convencion/panel test`.

## 5. UI del dashboard

- [x] 5.1 En `apps/panel/src/vistas/Dashboard.tsx`, agregar el botón “Ver desglose”/“Ocultar desglose” (toggle `aria-expanded`/`aria-controls`, deshabilitado mientras carga) en las acciones del header y la sección colapsada debajo de las tarjetas.
- [x] 5.2 Renderizar el desglose con dos presentaciones responsivas sin scroll horizontal (tabla en `md+`, lista/tarjetas compactas en móvil) mostrando región (etiqueta), localidad, conteos Joven/Encargado/Nexo/(Sin rol si aplica) y Total, más fila/total general; verificar con `pnpm --filter @convencion/panel typecheck`.
- [x] 5.3 Verificación manual con `pnpm dev:panel` en `#/dashboard`: el botón abre/cierra, el total del desglose iguala “Inscritos”, variantes de formato se agrupan, y en viewport móvil no hay desplazamiento horizontal.

## 6. Verificación integral

- [x] 6.1 Ejecutar `pnpm typecheck`, `pnpm test` y `pnpm build` en la raíz y confirmar que terminan sin errores.
- [x] 6.2 Ejecutar `pnpm verify:design` y confirmar que pasa.
- [x] 6.3 Ejecutar `openspec validate dashboard-desglose-region-localidad-rol --strict` y confirmar que el cambio es válido.

## 7. Asistencia por día

- [x] 7.1 Agregar `diasAsistencia: string[]` a `ResumenParticipante`, poblarlo en `aResumen()` y propagarlo en los constructores del panel (`Checkin`, `Pagos`, `RegistroInsitu`) y fixtures/tests, verificando typecheck del API y del panel.
- [x] 7.2 Extraer el catálogo de días (valor, etiqueta, número, nombre y fecha) a `packages/shared-types`, exportarlo y reemplazar las constantes duplicadas en `apps/registro`, `apps/panel` y la validación del API.
- [x] 7.3 Agregar `calcularAsistenciaPorDia(items)` a `apps/panel/src/lib/desglose.ts` (conteo por día, por rol y total, deduplicando días repetidos e ignorando desconocidos) y tests que cubran multi-día, repetición, día desconocido y registros sin días.
- [x] 7.4 Mostrar en el desglose una tarjeta por día con total, proporción respecto de inscritos, barra y desglose por rol, con subtítulo que aclare que es intención declarada; verificar typecheck y tests del panel.

## 8. Desglose en modal móvil

- [x] 8.1 En `Dashboard.tsx`, renderizar el desglose inline solo en `md+` y como modal de pantalla completa en móvil (`role="dialog"`, `aria-modal`, scroll propio, cierre con botón y Escape, foco inicial/restaurado).
- [x] 8.2 Mantener el toggle del header con `aria-expanded`/`aria-controls` para ambas variantes y confirmar que el resto del dashboard no se desplaza en móvil.
- [x] 8.3 Verificar `pnpm typecheck`, `pnpm -r test`, `pnpm build`, `pnpm verify:design` y `openspec validate dashboard-desglose-region-localidad-rol --strict`.

## 9. Detalles en la bandeja de pagos

- [x] 9.1 Ampliar `BandejaPagosItem` con `contacto`, `region`, `localidad`, `rol`, `diasAsistencia`, `equipoColor` y `checkIn`, poblarlos en el handler de la bandeja y actualizar los tests del handler.
- [x] 9.2 Agregar el botón «Ver detalles»/«Ocultar detalles» en cada fila de la bandeja (pendiente, pagado y rechazado, con o sin comprobante) con `aria-expanded`/`aria-controls` y un solo detalle abierto a la vez.
- [x] 9.3 Mostrar los detalles bajo la fila con región legible y días desde los catálogos compartidos, valores faltantes explícitos y fondo suave sin borde; verificar typecheck, tests, build y `openspec validate ... --strict`.

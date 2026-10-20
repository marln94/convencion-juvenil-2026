# Proposal: bajar-edad-minima-14

## Why

El grupo real de la convención incluye jóvenes de 14 años, pero el mínimo duro de edad está en 15 tanto en los formularios como en la API. Hoy un asistente de 14 años no puede registrarse: o queda fuera del sistema, o se ve empujado a falsear su edad para poder inscribirse, ensuciando el dato que luego se usa como censo del evento.

## Contexto

La edad ya está centralizada en `packages/shared-types/src/edad.ts`. `EDAD_MINIMA` es el piso duro para todos los roles, y `BANDA_EDAD_JOVEN` toma su mínimo de esa misma constante. Los dos formularios (`apps/registro` online y `apps/panel` in situ) y la API (`services/api/src/lib/validacion.ts`) consumen esos valores a través de `rangoEdadPermitido(rol)`, así que el criterio no está duplicado.

`edad` es un campo *write-only*: se persiste con el participante pero ningún GET lo lee (no aparece en dashboard, equipos, pagos, check-in ni gafete). El registro in situ funciona offline y encola operaciones en IndexedDB; `apps/panel/src/lib/cola.ts` trata los 400 como definitivos y descarta la operación.

## What Changes

- Bajar `EDAD_MINIMA` de 15 a 14. Esto aplica a **todos los roles**: `joven`, `encargado` y `nexo`.
- La banda de `joven` pasa a **14–30** (el techo de 30 se mantiene). `encargado` y `nexo` pasan a **14–99**.
- El track del control deslizante pasa a recorrer 14–99; la banda de joven sigue arrancando en fracción 0 porque 14 es el nuevo mínimo del track. El CSS no cambia.
- Actualizar el default de `EdadField` (`MINIMO_POR_DEFECTO = 14`) para que no quede un literal desincronizado, aunque hoy ambas apps pasan `minimo` explícito.
- Invertir los tests de borde: 13 rechazado y 14 aceptado para `joven` y para roles no jóvenes (según corresponda), en `validacion.test.ts` y `registro.test.ts`.
- Actualizar los specs `campos-extendidos`, `registro`, `formulario-registro` y `design-system-components`, incluido el porcentaje de la banda de joven sobre el track (pasa de 17.86% a 18.82%).
- **BREAKING** para clientes viejos: un build anterior del PWA que encoló un registro con edad 13 (imposible en la práctica, porque su propio validador lo bloqueaba) o que reciba datos ya capturados no cambia de comportamiento. La ruptura real es de despliegue: un cliente nuevo contra una API vieja recibe 400 y, en in situ offline, la operación se descarta. El orden de despliegue se documenta en `design.md`.

## Non-goals

- **No** se mueve el techo de `joven`: sigue en 30 años.
- **No** se agrega autorización de tutor, consentimiento ni un flujo de menores. El flag `esRegistroPorEncargado` sigue siendo independiente de la edad.
- **No** se migran ni se revalidan registros existentes. DynamoDB es schemaless y el cambio solo afecta escrituras nuevas; no hay datos de producción con edad 14 porque nunca se aceptaron.
- **No** se toca el gafete, el QR, el dashboard, equipos, pagos ni check-in: ninguno lee `edad`.
- **No** se cambia copy de marketing ni se agregan textos nuevos de requisitos de edad.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `campos-extendidos`: el rango de edad pasa de 15–99 a 14–99 y la banda de `joven` de 15–30 a 14–30, con sus escenarios de borde.
- `registro`: la API acepta `edad = 14` y rechaza `edad = 13`; se actualizan los escenarios de rango por rol.
- `formulario-registro`: la banda y el track pasan a 14–99/14–30, incluida la fracción del track que ocupa la banda de joven.
- `design-system-components`: los bounds por defecto de `EdadField` pasan de 15–99 a 14–99.

## Impact

- `packages/shared-types/src/edad.ts` — única fuente del criterio.
- `packages/ui/src/components/ui/EdadField.tsx` — default `MINIMO_POR_DEFECTO`.
- `services/api/src/lib/validacion.test.ts` y `services/api/src/handlers/registro.test.ts` — casos de borde.
- `openspec/specs/{campos-extendidos,registro,formulario-registro,design-system-components}/spec.md` — deltas.
- `DESIGN_NOTES.md` — documenta el dominio 15–99 y la fracción de la banda.
- Sin cambios de código en `apps/registro`, `apps/panel` ni `services/api`: consumen las constantes.
- Despliegue: API primero, front después, para evitar que la cola offline descarte registros por 400.

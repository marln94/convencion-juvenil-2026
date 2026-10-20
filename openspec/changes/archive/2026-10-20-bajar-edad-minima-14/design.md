# Design: bajar-edad-minima-14

## Context

Ver `proposal.md` — Why y Contexto. El criterio de edad ya tiene fuente única en `packages/shared-types/src/edad.ts` y los tres consumidores (formulario online, registro in situ y API) lo usan a través de `rangoEdadPermitido(rol)`. `EDAD_MINIMA` cumple dos papeles a la vez: piso duro del dominio y mínimo de la banda de `joven`.

El registro in situ del panel encola operaciones en IndexedDB cuando no hay señal. `apps/panel/src/lib/cola.ts` clasifica 400, 404 y 409 como respuestas definitivas y descarta la operación, dejando registro en `OperacionDescartada`.

## Goals / Non-Goals

**Goals:**
- Que 14 años sea una edad válida para cualquier rol, con el mismo criterio en cliente y servidor.
- Que el cambio se haga en un solo lugar y que los demás valores se deriven de él.
- Dejar los tests de borde fijando 13/14 y los specs sin literales viejos.

**Non-Goals:**
- Cambiar el techo de `joven` (sigue en 30).
- Introducir lógica de menores, tutores o consentimiento.
- Migrar o revalidar participantes existentes.
- Tocar el track, la geometría de la banda o el CSS del control.

## Decisions

### D1. Cambiar solo `EDAD_MINIMA`; la banda de joven se deriva

`BANDA_EDAD_JOVEN` ya declara `min: EDAD_MINIMA`, así que pasar la constante de 15 a 14 mueve el piso duro y la banda de joven en el mismo acto. `RANGO_EDAD_ESTANDAR` también se deriva. No se toca el literal 30.

**Alternativa descartada:** escribir 14 en `EDAD_MINIMA` y volver a escribir 14 en `BANDA_EDAD_JOVEN`. Produciría dos fuentes para el mismo piso y reabriría el desfase que `age-suggested-band` cerró.

### D2. 14 aplica a todos los roles

El piso duro es global por diseño; no se introduce un mínimo por rol. `encargado` y `nexo` aceptan 14–99, `joven` acepta 14–30. El criterio por rol sigue viviendo solo en `rangoEdadPermitido`.

**Alternativa descartada:** piso 15 para roles no jóvenes y 14 solo para `joven`. Requeriría una segunda regla cruzada en `validacion.ts` y en los dos formularios, sin un caso de uso que la justifique: nada impide que un encargado tenga 14 años si el evento lo admite.

### D3. El default de `EdadField` pasa a 14, sin acoplar el paquete a `shared-types` en runtime

`EdadField.tsx` tiene `MINIMO_POR_DEFECTO = 15`. Hoy no se usa en la práctica porque ambas apps pasan `minimo={EDAD_MINIMA}`, pero es un literal que quedaría mintiendo. Se actualiza a 14 y se mantiene el default local.

**Alternativa descartada:** importar `EDAD_MINIMA` desde `@convencion/shared-types` en `packages/ui`. `edad.ts` exporta valores en runtime, pero `packages/ui` solo lo consume como tipo (`import type { RangoEdad }`), y no se quiere convertir esa relación en dependencia de runtime por un default que ninguna app usa.

### D4. El track y la geometría no cambian

`EDAD_MINIMA` también alimenta `minimo` del track. Al bajar a 14, el track pasa de 15–99 a 14–99 y la banda de joven sigue arrancando en fracción 0, porque su mínimo vuelve a coincidir con el mínimo del track. El cálculo de fracciones y el CSS quedan intactos. Lo único que cambia es el porcentaje que documenta el spec: la banda pasa a ocupar `(30 − 14) / (99 − 14) = 18.82%` del track.

### D5. API primero, frontends después

La API rechaza 13 con `Edad no permitida` y acepta 14 en cuanto se despliega. Un frontend nuevo contra una API vieja enviaría 14 y recibiría 400; en el registro in situ offline esa operación se encolaría y la cola la descartaría como definitiva. Desplegar la Lambda (que incluye la constante compilada) antes que los frontends elimina la ventana.

**Rollback:** revertir la constante y redesplegar. Los participantes de 14 ya persistidos no se revalidan ni se ocultan; DynamoDB no impone schema. Si se necesitara revertir de verdad, habría que decidir qué hacer con esos registros, pero el sistema los sigue leyendo normalmente.

## Risks / Trade-offs

- **PWA con service worker sirviendo un build viejo (mínimo 15)** → Es el lado seguro del desfase: el cliente es más restrictivo, no pierde datos. Se resuelve con el ciclo normal de actualización del PWA; no requiere acción de despliegue.
- **Frontend nuevo contra API vieja** → 400 en online y descarte silencioso en la cola offline. Mitigación: D5 (API primero).
- **Literales "15" dispersos en tests y specs** → El cambio de constante no los toca. Mitigación: los deltas de specs y la actualización explícita de los casos de borde en `validacion.test.ts` y `registro.test.ts`.
- **`DESIGN_NOTES.md` documenta 15–99 y el 17.86%** → Queda desactualizado si no se edita. Entra como tarea de documentación.

## Migration Plan

1. Desplegar la API con `EDAD_MINIMA = 14`.
2. Desplegar `apps/registro` y `apps/panel`.
3. Rollback: revertir la constante y redesplegar; no hay migración de datos que deshacer.

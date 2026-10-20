# Tasks

## 1. Fuente única y componente

- [x] 1.1 En `packages/shared-types/src/edad.ts`, cambiar `EDAD_MINIMA` de 15 a 14 sin tocar `EDAD_MAXIMA` ni el techo 30 de `BANDA_EDAD_JOVEN`. Verificar con `pnpm --filter @convencion/shared-types build` que `dist/edad.js` exporta `EDAD_MINIMA = 14` y que `rangoEdadPermitido('joven')` devuelve `{ min: 14, max: 30 }`.
- [x] 1.2 En `packages/ui/src/components/ui/EdadField.tsx`, actualizar `MINIMO_POR_DEFECTO` a 14. Verificar que el archivo siga importando `RangoEdad` solo como tipo y que `pnpm --filter @convencion/ui typecheck` pase.

## 2. Tests de borde de la API

- [x] 2.1 En `services/api/src/lib/validacion.test.ts`, cambiar el caso `joven 14 → Edad no permitida` por `joven 13 → Edad no permitida` y agregar `joven 14` y `encargado 14` aceptados. Verificar con `pnpm --filter @convencion/api test -- validacion`.
- [x] 2.2 En `services/api/src/handlers/registro.test.ts`, cambiar el caso `edad: 14` rechazado por `edad: 13` rechazado y agregar una aceptación con `edad: 14` y `rol: 'joven'`. Verificar con `pnpm --filter @convencion/api test -- registro`.

## 3. Verificación integral

- [x] 3.1 Correr `pnpm --filter @convencion/api test` completo y confirmar que no queda ningún test dependiente del mínimo 15.
- [x] 3.2 Correr `pnpm typecheck` en la raíz y confirmar que los tres paquetes afectados compilan.

## 4. Documentación

- [x] 4.1 Actualizar en `DESIGN_NOTES.md` las dos entradas de `EdadField` que dicen track 15–99 y "su mínimo, 15, es el mínimo del track", para que reflejen 14–99. Verificar leyendo esas dos entradas y confirmando que la geometría descrita (banda arrancando en fracción 0, sin cambio de CSS) sigue siendo válida.

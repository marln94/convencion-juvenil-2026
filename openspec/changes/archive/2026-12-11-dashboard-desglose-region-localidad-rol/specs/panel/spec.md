# Spec Delta

## ADDED Requirements

### Requirement: Desglose de inscritos por región, localidad y rol

El dashboard de administración SHALL ofrecer un desglose de las personas registradas agrupado por
región, localidad y rol, accesible mediante un control visible en el dashboard. El desglose SHALL
calcularse sobre el conjunto completo de personas registradas cargado por el dashboard (todas,
independientemente de su estado de pago o llegada) y su total SHALL coincidir con el total de
inscritos mostrado por las estadísticas. El control de apertura SHALL indicar su estado y estar
deshabilitado mientras los datos se están cargando.

Las regiones SHALL mostrarse con su etiqueta legible y ordenadas por identificador de región; solo
se muestran regiones con al menos una persona registrada. Dentro de cada región, las localidades
SHALL mostrarse en orden alfabético. Por cada región y por cada localidad el desglose SHALL mostrar
el conteo por rol (joven, encargado, nexo) y el total.

La localidad SHALL agruparse por una normalización de formato de solo lectura aplicada al
agrupar: recorte de bordes, colapso de espacios internos, comparación sin distinción de
mayúsculas/minúsculas, equivalencia de acentos y diacríticos conservando la letra `ñ`, y
tratamiento de signos separadores comunes (como guion, coma o barra) como espacio. La etiqueta
visible de cada grupo SHALL ser una variante representativa de los valores originales del grupo.
El sistema SHALL NOT aplicar coincidencia aproximada (fuzzy) ni modificar los valores guardados.

Los registros que no tengan región, localidad o rol SHALL contarse en un grupo explícito de valor
faltante, de modo que los totales del desglose cierren con el total de inscritos.

La presentación SHALL ser legible en teléfonos sin desplazamiento horizontal, manteniendo visibles
la región, la localidad y los conteos por rol y total. En viewports menores a 768px el desglose
SHALL abrirse como un modal de pantalla completa con contenido desplazable y un control explícito
de cierre, en lugar de insertarse en el flujo del dashboard; en viewports de 768px o más SHALL
mostrarse inline.

#### Scenario: Abrir y cerrar el desglose

- **WHEN** un admin activa el control de desglose en el dashboard con datos ya cargados
- **THEN** se muestra el desglose agrupado por región, localidad y rol
- **AND** al volver a activar el control el desglose se oculta

#### Scenario: El total coincide con los inscritos

- **WHEN** se muestra el desglose
- **THEN** la suma de personas del desglose es igual al total de inscritos de las estadísticas del
  dashboard

#### Scenario: Agrupación por formato de localidad

- **WHEN** existen registros de la misma región cuya localidad difiere solo por mayúsculas,
  espacios, acentos o signos separadores equivalentes
- **THEN** esos registros se cuentan en una sola fila de localidad dentro de esa región

#### Scenario: Variantes no equivalentes permanecen separadas

- **WHEN** existen registros de la misma región cuya localidad difiere más allá del formato (por
  ejemplo texto faltante, orden de palabras distinto o error tipográfico)
- **THEN** esos registros permanecen en filas de localidad separadas

#### Scenario: Registros con datos faltantes

- **WHEN** existe un registro sin región, sin localidad o sin rol
- **THEN** el registro se cuenta en un grupo explícito de valor faltante y el total del desglose
  sigue coincidiendo con el total de inscritos

#### Scenario: Lectura en teléfono

- **WHEN** un admin consulta el desglose en un teléfono
- **THEN** puede leer la región, la localidad y los conteos por rol y total sin desplazamiento
  horizontal

#### Scenario: Desglose en modal en teléfono

- **WHEN** un admin activa el desglose en un viewport menor a 768px
- **THEN** el desglose se muestra en un modal de pantalla completa con su propio scroll
- **AND** el resto del dashboard no se desplaza hacia abajo por el contenido del desglose
- **AND** el admin puede cerrar el modal con un control explícito o con la tecla Escape

### Requirement: Asistencia estimada por día

El dashboard de administración SHALL mostrar, dentro del desglose, una estimación de asistencia
para cada día de la convención calculada sobre los días declarados por las personas registradas.
Para cada día SHALL mostrar cuántas personas declararon asistir, la distribución por rol (joven,
encargado, nexo) y la proporción respecto del total de inscritos. Los días SHALL presentarse en el
orden de la convención (jueves 24, viernes 25, sábado 26 y domingo 27 de diciembre).

La estimación SHALL contar cada persona una sola vez por día aunque el registro repita el mismo día
y SHALL NOT contar días desconocidos. Un registro sin días declarados (por ejemplo, una respuesta
en caché anterior a este cambio) SHALL NOT sumar a ningún día y SHALL NOT romper la visualización.
La estimación SHALL ser explícitamente presentada como intención declarada al inscribirse, no como
asistencia confirmada.

#### Scenario: Conteo por día

- **WHEN** una persona registrada declaró asistir el jueves y el sábado
- **THEN** suma uno al total del jueves y uno al total del sábado, y no suma al viernes ni al domingo

#### Scenario: Distribución por rol y proporción

- **WHEN** se muestra la estimación de un día
- **THEN** se ve el total de personas de ese día, el conteo por rol y la proporción respecto del
  total de inscritos del dashboard

#### Scenario: Días repetidos o desconocidos

- **WHEN** un registro repite un día o incluye un valor de día desconocido
- **THEN** el día repetido se cuenta una sola vez y el día desconocido se ignora

#### Scenario: Registro sin días declarados

- **WHEN** un registro no trae días de asistencia
- **THEN** no suma a ningún día y la sección de asistencia sigue mostrándose normalmente

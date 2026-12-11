# Spec Delta

## ADDED Requirements

### Requirement: Detalles del participante bajo demanda en la bandeja

La bandeja de revisión de pagos SHALL permitir abrir y cerrar, bajo demanda, los detalles de
cualquier participante en todos los estados de pago (pendiente, pagado y rechazado), sin salir de
la vista ni alterar el orden o el estado de la bandeja. El detalle SHALL incluir contacto, correo,
región con su etiqueta legible, localidad, rol, días de asistencia declarados, equipo asignado y
estado de check-in.

El control de apertura SHALL estar disponible en cada fila, incluso cuando el participante no tenga
comprobante, y SHALL indicar su estado expandido y el bloque que controla. El detalle SHALL
mostrarse como un bloque adicional bajo la fila, de modo que la fila compacta siga mostrando solo
nombre, fecha y acciones, y el correo permanezca oculto hasta que se solicite el detalle. El
detalle SHALL abrirse para una sola fila a la vez.

Los campos ausentes en una respuesta (por ejemplo, correo, equipo o días no declarados) SHALL
mostrarse como valor faltante explícito sin romper el render ni el resto de la bandeja. Los valores
de día desconocidos SHALL ignorarse en la lista de días mostrada.

#### Scenario: Abrir detalles en cualquier filtro

- **WHEN** un admin abre los detalles de un participante con cualquier estado de pago activo
- **THEN** ve contacto, correo, región legible, localidad, rol, días de asistencia, equipo y
  check-in del participante

#### Scenario: Cerrar los detalles

- **WHEN** el admin vuelve a activar el control de detalles del mismo participante
- **THEN** el bloque de detalles se oculta y la fila vuelve a su composición compacta

#### Scenario: Detalle de un participante sin comprobante

- **WHEN** el participante no tiene comprobante
- **THEN** el control de detalles sigue disponible y muestra la información del participante

#### Scenario: Datos faltantes en el detalle

- **WHEN** el participante no tiene correo, equipo o días declarados
- **THEN** el detalle muestra el valor faltante explícito sin romper la bandeja

#### Scenario: Un solo detalle abierto

- **WHEN** el admin abre los detalles de otra fila mientras hay uno abierto
- **THEN** se muestra solo el detalle de la nueva fila

import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { primerErrorLegible, registrarParticipanteSchema, solicitarComprobanteUploadSchema } from './validacion.js'

const base = {
  nombre: 'Ana Pérez',
  contacto: '1122-3344',
  tipoRegistro: 'online',
  localidad: 'Tegucigalpa',
  region: '1',
  edad: 25,
  diasAsistencia: ['jueves-24', 'viernes-25', 'sabado-26', 'domingo-27'],
  rol: 'joven' as const
}

// `base` solo es valido en in situ: un registro online exige comprobante.
// Los tests de edad necesitan un payload que solo falle por la edad, asi que
// se los apoya sobre este fixture completo.
const onlineCompleto = { ...base, comprobante: { contentType: 'image/png', s3Key: 'comprobantes/a.png' } }

function legible(payload: unknown): string {
  const resultado = registrarParticipanteSchema.safeParse(payload)
  if (resultado.success) {
    throw new Error('La validación debió fallar')
  }
  return primerErrorLegible(resultado.error)
}

describe('registrarParticipanteSchema', () => {
  it('acepta un registro online con comprobante, teléfono de 8 dígitos y correo opcional', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...base,
      correo: 'ana@example.com',
      comprobante: { contentType: 'image/png', s3Key: 'comprobantes/a.png' }
    })
    expect(resultado.success).toBe(true)
    expect(resultado.success && resultado.data.nombre).toBe('Ana Pérez')
    expect(resultado.success && resultado.data.contacto).toBe('1122-3344')
  })

  it('rechaza contacto que es un correo (el correo va en el campo correo)', () => {
    expect(legible({ ...base, contacto: 'ana@example.com' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
  })

  it('rechaza registro sin nombre', () => {
    expect(legible({ ...base, nombre: '' })).toBe('El nombre es obligatorio')
  })

  it('rechaza registro con nombre que contiene números', () => {
    expect(legible({ ...base, nombre: 'Ana 2' })).toBe('El nombre no puede contener números')
  })

  it('rechaza registro con nombre sin apellido', () => {
    expect(legible({ ...base, nombre: 'Ana' })).toBe(
      'El nombre debe incluir nombre y apellido'
    )
  })

  it('acepta contacto opcional vacío', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...base,
      contacto: '',
      comprobante: { contentType: 'image/png', s3Key: 'comprobantes/a.png' }
    })
    expect(resultado.success).toBe(true)
  })

  it('rechaza contacto con formato inválido', () => {
    expect(legible({ ...base, contacto: 'invalido' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
  })

  it('rechaza contacto con menos de 8 dígitos', () => {
    expect(legible({ ...base, contacto: '1122-334' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
  })

  it('rechaza contacto con más de 8 dígitos', () => {
    expect(legible({ ...base, contacto: '1122-33445' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
  })

  it('acepta contacto de 8 dígitos sin guion y lo normaliza', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...onlineCompleto,
      contacto: '11223344'
    })
    expect(resultado.success).toBe(true)
    expect(resultado.success && resultado.data.contacto).toBe('1122-3344')
  })

  it('rechaza contacto numérico con separadores inválidos', () => {
    expect(legible({ ...base, contacto: '1122 3344' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
    expect(legible({ ...base, contacto: '1122-33 44' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
  })

  it('rechaza contacto que no es teléfono ni correo', () => {
    expect(legible({ ...base, contacto: 'solo-texto' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
  })

  it('rechaza contacto con formato de correo inválido', () => {
    expect(legible({ ...base, contacto: 'no-es-un-correo@' })).toBe(
      'El contacto debe ser un teléfono 8877-9955'
    )
  })

  it('rechaza registro con tipo inválido', () => {
    expect(legible({ ...base, tipoRegistro: 'otro' })).toBe('El tipo de registro es inválido')
  })

  it('rechaza correo con formato inválido', () => {
    expect(legible({ ...base, correo: 'no-es-un-correo' })).toBe('El correo es inválido')
  })

  it('rechaza registro online sin comprobante', () => {
    expect(legible({ ...base })).toBe('El comprobante de pago es obligatorio')
  })

  it('rechaza registro por encargado incompleto', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...base,
      esRegistroPorEncargado: true,
      encargadoNombre: 'Padre Gómez',
      comprobante: { contentType: 'image/jpeg', s3Key: 'comprobantes/b.jpg' }
    })
    expect(resultado.success).toBe(false)
    expect(primerErrorLegible(resultado.error as z.ZodError)).toBe(
      'Los datos del encargado son obligatorios'
    )
  })

  it('rechaza nombre de encargado sin apellido', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...base,
      esRegistroPorEncargado: true,
      encargadoNombre: 'Padre',
      encargadoContacto: '1122-3344',
      comprobante: { contentType: 'image/jpeg', s3Key: 'comprobantes/b.jpg' }
    })
    expect(resultado.success).toBe(false)
    expect(primerErrorLegible(resultado.error as z.ZodError)).toBe(
      'El nombre del encargado debe incluir nombre y apellido'
    )
  })

  it('rechaza nombre del encargado con números', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...base,
      esRegistroPorEncargado: true,
      encargadoNombre: 'Padre 1',
      encargadoContacto: '1122-3344',
      comprobante: { contentType: 'image/jpeg', s3Key: 'comprobantes/b.jpg' }
    })
    expect(resultado.success).toBe(false)
    expect(primerErrorLegible(resultado.error as z.ZodError)).toBe(
      'El nombre del encargado no puede contener números'
    )
  })

  it('rechaza contacto del encargado con formato inválido', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...base,
      esRegistroPorEncargado: true,
      encargadoNombre: 'Padre Gómez',
      encargadoContacto: 'texto',
      comprobante: { contentType: 'image/jpeg', s3Key: 'comprobantes/b.jpg' }
    })
    expect(resultado.success).toBe(false)
    expect(primerErrorLegible(resultado.error as z.ZodError)).toBe(
      'El contacto del encargado debe ser un teléfono 8877-9955 o un correo válido'
    )
  })

  it('acepta registro por encargado completo con teléfono de 8 dígitos', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      ...base,
      esRegistroPorEncargado: true,
      encargadoNombre: 'Padre Gómez',
      encargadoContacto: '1122-3344',
      comprobante: { contentType: 'image/jpeg', s3Key: 'comprobantes/b.jpg' }
    })
    expect(resultado.success).toBe(true)
  })

  it('acepta registro in situ sin comprobante con equipo', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      nombre: 'Leo García',
      contacto: '8877-1122',
      tipoRegistro: 'in_situ',
      equipoColor: 'David',
      localidad: 'San Pedro Sula',
      region: '12',
      edad: 30,
      diasAsistencia: ['jueves-24'],
      rol: 'joven'
    })
    expect(resultado.success).toBe(true)
  })

  it('rechaza registro in situ sin equipo', () => {
    const resultado = registrarParticipanteSchema.safeParse({
      nombre: 'Leo García',
      contacto: '8877-1122',
      tipoRegistro: 'in_situ',
      localidad: 'San Pedro Sula',
      region: '12',
      edad: 30,
      diasAsistencia: ['jueves-24'],
      rol: 'joven'
    })
    expect(resultado.success).toBe(false)
    expect(resultado.error?.issues[0]?.message).toBe(
      'El equipo es obligatorio para el registro in situ'
    )
  })

  it('acepta joven en el borde inferior de la banda', () => {
    expect(registrarParticipanteSchema.safeParse({ ...onlineCompleto, rol: 'joven', edad: 14 }).success).toBe(true)
  })

  it('acepta joven en el borde superior de la banda', () => {
    expect(registrarParticipanteSchema.safeParse({ ...onlineCompleto, rol: 'joven', edad: 30 }).success).toBe(true)
  })

  it('rechaza joven un año por encima de la banda', () => {
    expect(legible({ ...onlineCompleto, rol: 'joven', edad: 31 })).toBe('Edad no permitida')
  })

  it('rechaza joven por debajo de la banda', () => {
    expect(legible({ ...onlineCompleto, rol: 'joven', edad: 13 })).toBe('Edad no permitida')
  })

  it('acepta encargado en el mínimo del rango estándar', () => {
    expect(registrarParticipanteSchema.safeParse({ ...onlineCompleto, rol: 'encargado', edad: 14 }).success).toBe(true)
  })

  it('acepta encargado fuera de la banda de joven', () => {
    expect(registrarParticipanteSchema.safeParse({ ...onlineCompleto, rol: 'encargado', edad: 45 }).success).toBe(true)
  })

  it('acepta nexo en el máximo del rango estándar', () => {
    expect(registrarParticipanteSchema.safeParse({ ...onlineCompleto, rol: 'nexo', edad: 99 }).success).toBe(true)
  })

  it('rechaza edad sobre el máximo para roles no jóvenes', () => {
    expect(legible({ ...onlineCompleto, rol: 'encargado', edad: 100 })).toBe('Edad no permitida')
  })

  it('rechaza edad decimal', () => {
    expect(legible({ ...onlineCompleto, edad: 25.5 })).toBe('Edad no permitida')
  })

  it('rechaza edad no numérica', () => {
    expect(legible({ ...onlineCompleto, edad: 'mucha' })).toBe('Edad no permitida')
  })

  it('reporta un solo issue cuando la edad falla el rango duro y la banda', () => {
    const resultado = registrarParticipanteSchema.safeParse({ ...onlineCompleto, rol: 'joven', edad: 5 })
    expect(resultado.success).toBe(false)
    expect(resultado.success === false && resultado.error.issues).toHaveLength(1)
  })
})

describe('solicitarComprobanteUploadSchema', () => {
  it('acepta un tipo permitido', () => {
    expect(solicitarComprobanteUploadSchema.safeParse({ contentType: 'application/pdf' }).success).toBe(true)
  })

  it('rechaza un tipo no permitido', () => {
    const resultado = solicitarComprobanteUploadSchema.safeParse({ contentType: 'image/gif' })
    expect(resultado.success).toBe(false)
    expect(primerErrorLegible(resultado.error as z.ZodError)).toBe(
      'El tipo de archivo no está permitido'
    )
  })
})
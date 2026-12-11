import { describe, expect, it } from 'vitest'

import type { ResumenParticipante, Rol } from '@convencion/shared-types'

import { calcularAsistenciaPorDia, calcularDesglose, claveLocalidad } from './desglose.js'

function resumen(overrides: Partial<ResumenParticipante>): ResumenParticipante {
  return {
    participantId: crypto.randomUUID(),
    nombre: 'Persona',
    estadoPago: 'pagado',
    fechaRegistro: '2026-01-01T00:00:00.000Z',
    region: '1',
    localidad: 'Tegucigalpa',
    rol: 'joven',
    diasAsistencia: ['jueves-24'],
    checkIn: true,
    ...overrides
  }
}

describe('claveLocalidad', () => {
  it('unifica mayúsculas, espacios y separadores', () => {
    const clave = claveLocalidad('San Lorenzo, Valle')

    expect(claveLocalidad('San lorenzo valle')).toBe(clave)
    expect(claveLocalidad('  SAN   LORENZO - VALLE  ')).toBe(clave)
    expect(claveLocalidad('San Lorenzo,Valle')).toBe(clave)
    expect(claveLocalidad('San Lorenzo/Valle')).toBe(clave)
    expect(clave).toBe('san lorenzo valle')
  })

  it('ignora acentos pero conserva la ñ', () => {
    expect(claveLocalidad('Tegucigálpa')).toBe(claveLocalidad('Tegucigalpa'))
    expect(claveLocalidad('Cañada')).toBe('cañada')
    expect(claveLocalidad('Canadá')).toBe('canada')
    expect(claveLocalidad('Cañada')).not.toBe(claveLocalidad('Canada'))
  })

  it('devuelve cadena vacía para valores faltantes', () => {
    expect(claveLocalidad('')).toBe('')
    expect(claveLocalidad('   ')).toBe('')
    expect(claveLocalidad(null)).toBe('')
    expect(claveLocalidad(undefined)).toBe('')
  })
})

describe('calcularDesglose', () => {
  it('agrupa variantes de formato de una localidad dentro de la misma región', () => {
    const desglose = calcularDesglose([
      resumen({ region: '1', localidad: 'San Lorenzo, Valle' }),
      resumen({ region: '1', localidad: 'San Lorenzo, Valle' }),
      resumen({ region: '1', localidad: 'San lorenzo valle' }),
      resumen({ region: '1', localidad: 'San Lorenzo,Valle' })
    ])

    expect(desglose.regiones).toHaveLength(1)
    expect(desglose.regiones[0]?.localidades).toHaveLength(1)
    expect(desglose.regiones[0]?.localidades[0]?.total).toBe(4)
    expect(desglose.regiones[0]?.localidades[0]?.etiqueta).toBe('San Lorenzo, Valle')
  })

  it('no mezcla la misma localidad en regiones distintas', () => {
    const desglose = calcularDesglose([
      resumen({ region: '1', localidad: 'Tegucigalpa' }),
      resumen({ region: '2', localidad: 'Tegucigalpa' })
    ])

    expect(desglose.regiones.map((region) => region.region)).toEqual(['1', '2'])
    expect(desglose.regiones.every((region) => region.total === 1)).toBe(true)
  })

  it('mantiene separadas las variantes semánticas y los typos', () => {
    const desglose = calcularDesglose([
      resumen({ region: '1', localidad: 'Lapuente' }),
      resumen({ region: '1', localidad: 'La Puente' }),
      resumen({ region: '1', localidad: 'San Lorenzo' }),
      resumen({ region: '1', localidad: 'San Lorenzo, Valle' }),
      resumen({ region: '1', localidad: 'San Lorezo' })
    ])

    const etiquetas = desglose.regiones[0]?.localidades.map((localidad) => localidad.etiqueta)

    expect(etiquetas).toEqual(['La Puente', 'Lapuente', 'San Lorenzo', 'San Lorenzo, Valle', 'San Lorezo'])
  })

  it('cuenta datos faltantes en grupos explícitos y cierra los totales', () => {
    const items = [
      resumen({ region: '1', localidad: 'Tegucigalpa', rol: 'joven' }),
      resumen({ region: '1', localidad: 'Tegucigalpa', rol: 'encargado' }),
      resumen({ region: '1', localidad: 'Tegucigalpa', rol: 'nexo' }),
      resumen({ region: '1', localidad: 'Tegucigalpa', rol: undefined as unknown as Rol }),
      resumen({ region: '', localidad: 'Tegucigalpa' }),
      resumen({ region: '1', localidad: '   ' })
    ]

    const desglose = calcularDesglose(items)

    const sinRegion = desglose.regiones.find((region) => region.region === '')
    expect(sinRegion?.etiqueta).toBe('Sin región')

    const localidadesRegion1 = desglose.regiones.find((region) => region.region === '1')?.localidades
    expect(localidadesRegion1?.map((localidad) => localidad.etiqueta)).toEqual([
      'Tegucigalpa',
      'Sin localidad'
    ])

    const sinLocalidad = localidadesRegion1?.find((localidad) => localidad.clave === '')
    expect(sinLocalidad?.total).toBe(1)

    expect(desglose.totales).toEqual({
      joven: 3,
      encargado: 1,
      nexo: 1,
      sinRol: 1,
      total: 6
    })
    expect(desglose.haySinRol).toBe(true)
    expect(desglose.totales.total).toBe(items.length)
  })

  it('ordena regiones por id y localidades alfabéticamente', () => {
    const desglose = calcularDesglose([
      resumen({ region: '10', localidad: 'Zacate' }),
      resumen({ region: '2', localidad: 'Agua' }),
      resumen({ region: '', localidad: 'Tegucigalpa' }),
      resumen({ region: '1', localidad: 'Zacate' }),
      resumen({ region: '1', localidad: 'Agua' })
    ])

    expect(desglose.regiones.map((region) => region.region)).toEqual(['1', '2', '10', ''])
    expect(desglose.regiones[0]?.localidades.map((localidad) => localidad.etiqueta)).toEqual([
      'Agua',
      'Zacate'
    ])
  })

  it('calcula los conteos por rol y total por localidad y región', () => {
    const desglose = calcularDesglose([
      resumen({ region: '1', localidad: 'Tegucigalpa', rol: 'joven' }),
      resumen({ region: '1', localidad: 'Tegucigalpa', rol: 'joven' }),
      resumen({ region: '1', localidad: 'Tegucigalpa', rol: 'encargado' }),
      resumen({ region: '1', localidad: 'Comayagua', rol: 'nexo' })
    ])

    const region = desglose.regiones[0]
    expect(region).toMatchObject({ joven: 2, encargado: 1, nexo: 1, sinRol: 0, total: 4 })
    expect(
      region?.localidades.find((localidad) => localidad.etiqueta === 'Tegucigalpa')
    ).toMatchObject({ joven: 2, encargado: 1, nexo: 0, total: 3 })
    expect(desglose.totales).toMatchObject({ joven: 2, encargado: 1, nexo: 1, total: 4 })
    expect(desglose.haySinRol).toBe(false)
  })

  it('devuelve un desglose vacío sin entradas', () => {
    const desglose = calcularDesglose([])

    expect(desglose.regiones).toEqual([])
    expect(desglose.totales.total).toBe(0)
    expect(desglose.haySinRol).toBe(false)
  })
})

describe('calcularAsistenciaPorDia', () => {
  it('cuenta cada día declarado con su distribución por rol', () => {
    const asistencia = calcularAsistenciaPorDia([
      resumen({ rol: 'joven', diasAsistencia: ['jueves-24', 'sabado-26'] }),
      resumen({ rol: 'joven', diasAsistencia: ['sabado-26'] }),
      resumen({ rol: 'encargado', diasAsistencia: ['jueves-24'] }),
      resumen({ rol: 'nexo', diasAsistencia: ['domingo-27'] })
    ])

    expect(asistencia.dias.map((dia) => [dia.value, dia.total])).toEqual([
      ['jueves-24', 2],
      ['viernes-25', 0],
      ['sabado-26', 2],
      ['domingo-27', 1]
    ])
    expect(asistencia.dias[0]).toMatchObject({ joven: 1, encargado: 1, nexo: 0, total: 2 })
    expect(asistencia.dias[2]).toMatchObject({ joven: 2, encargado: 0, nexo: 0, total: 2 })
    expect(asistencia.dias[3]).toMatchObject({ joven: 0, encargado: 0, nexo: 1, total: 1 })
    expect(asistencia.totalDeclaraciones).toBe(5)
  })

  it('cuenta una sola vez un día repetido en el mismo registro', () => {
    const asistencia = calcularAsistenciaPorDia([
      resumen({ diasAsistencia: ['jueves-24', 'jueves-24', 'jueves-24'] })
    ])

    expect(asistencia.dias.find((dia) => dia.value === 'jueves-24')?.total).toBe(1)
    expect(asistencia.totalDeclaraciones).toBe(1)
  })

  it('ignora días desconocidos', () => {
    const asistencia = calcularAsistenciaPorDia([
      resumen({ diasAsistencia: ['jueves-24', 'lunes-28'] })
    ])

    expect(asistencia.dias.reduce((suma, dia) => suma + dia.total, 0)).toBe(1)
    expect(asistencia.totalDeclaraciones).toBe(1)
  })

  it('tolera registros sin días declarados', () => {
    const asistencia = calcularAsistenciaPorDia([
      resumen({ diasAsistencia: undefined as unknown as string[] }),
      resumen({ diasAsistencia: ['viernes-25'] })
    ])

    expect(asistencia.dias.map((dia) => dia.total)).toEqual([0, 1, 0, 0])
    expect(asistencia.totalDeclaraciones).toBe(1)
  })

  it('calcula la proporción sobre el total de inscritos', () => {
    const asistencia = calcularAsistenciaPorDia([
      resumen({ diasAsistencia: ['jueves-24'] }),
      resumen({ diasAsistencia: ['jueves-24'] }),
      resumen({ diasAsistencia: ['sabado-26'] }),
      resumen({ diasAsistencia: ['domingo-27'] })
    ])

    expect(asistencia.dias.find((dia) => dia.value === 'jueves-24')?.proporcion).toBe(0.5)
    expect(asistencia.dias.find((dia) => dia.value === 'viernes-25')?.proporcion).toBe(0)
  })

  it('devuelve los cuatro días en cero sin entradas', () => {
    const asistencia = calcularAsistenciaPorDia([])

    expect(asistencia.dias.map((dia) => dia.value)).toEqual([
      'jueves-24',
      'viernes-25',
      'sabado-26',
      'domingo-27'
    ])
    expect(asistencia.dias.every((dia) => dia.total === 0 && dia.proporcion === 0)).toBe(true)
    expect(asistencia.totalDeclaraciones).toBe(0)
  })
})

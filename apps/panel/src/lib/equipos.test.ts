import { describe, expect, it } from 'vitest'

import { EQUIPOS, type ResumenParticipante } from '@convencion/shared-types'

import {
  contarPorEquipoLocal,
  elegirEquipoLocal,
  hexPorNombre,
  resumenAsignacionPagados,
  textoSobreColor
} from './equipos.js'

function resumen(equipoColor?: string): Pick<ResumenParticipante, 'equipoColor'> {
  return { equipoColor }
}

function participantesCon(intensidades: Record<string, number>) {
  const participantes: Array<Pick<ResumenParticipante, 'equipoColor'>> = []
  for (const equipo of EQUIPOS) {
    for (let i = 0; i < (intensidades[equipo.nombre] ?? 99); i++) {
      participantes.push(resumen(equipo.nombre))
    }
  }
  return participantes
}

describe('hexPorNombre', () => {
  it('devuelve el color de cada equipo conocido', () => {
    expect(hexPorNombre('Leal')).toBe('#FFD130')
    expect(hexPorNombre('Justo')).toBe('#FFFFFF')
  })

  it('devuelve undefined para un color desconocido', () => {
    expect(hexPorNombre('Azul')).toBeUndefined()
  })
})

describe('textoSobreColor', () => {
  it('usa texto oscuro sobre fondos claros', () => {
    expect(textoSobreColor('#FFFFFF')).toBe('#17120F')
    expect(textoSobreColor('#9ADAFF')).toBe('#17120F')
  })

  it('usa texto claro sobre fondos oscuros', () => {
    expect(textoSobreColor('#2048FF')).toBe('#FFFFFF')
    expect(textoSobreColor('#2B272F')).toBe('#FFFFFF')
  })
})

describe('contarPorEquipoLocal', () => {
  it('inicializa los 12 equipos en cero', () => {
    const conteos = contarPorEquipoLocal([])
    expect(Object.keys(conteos)).toHaveLength(12)
    expect(Object.values(conteos).every((conteo) => conteo === 0)).toBe(true)
  })

  it('cuenta solo equipos de la lista oficial', () => {
    const conteos = contarPorEquipoLocal([
      resumen('Leal'),
      resumen('Leal'),
      resumen('Santo'),
      resumen('Azul'), // nombre fuera de la lista oficial: se ignora
      resumen()
    ])
    expect(conteos['Leal']).toBe(2)
    expect(conteos['Santo']).toBe(1)
  })
})

describe('resumenAsignacionPagados', () => {
  function pago(
    estadoPago: ResumenParticipante['estadoPago'],
    equipoColor?: string
  ): Pick<ResumenParticipante, 'estadoPago' | 'equipoColor'> {
    return { estadoPago, equipoColor }
  }

  it('cuenta como sin equipo solo a los pagados que aún no tienen equipo', () => {
    const resumen = resumenAsignacionPagados([
      pago('pagado'),
      pago('pagado', 'Leal'),
      pago('pendiente'),
      pago('rechazado')
    ])
    expect(resumen).toEqual({ pagados: 2, asignados: 1, sinEquipo: 1 })
  })

  it('ignora pendientes y rechazados aunque no tengan equipo', () => {
    const resumen = resumenAsignacionPagados([
      pago('pendiente'),
      pago('rechazado'),
      pago('rechazado', 'Santo')
    ])
    expect(resumen).toEqual({ pagados: 0, asignados: 0, sinEquipo: 0 })
  })

  it('devuelve ceros sin participantes', () => {
    expect(resumenAsignacionPagados([])).toEqual({ pagados: 0, asignados: 0, sinEquipo: 0 })
  })
})

describe('elegirEquipoLocal', () => {
  it('elige el equipo con menor conteo, desempatando con el rng', () => {
    const participantes = participantesCon({ Leal: 2, Paciente: 2, Humilde: 2, Amoroso: 2 })
    const rngBajo = () => 0
    const rngAlto = () => 0.9999

    const elegido = elegirEquipoLocal(participantes, rngBajo)
    const alternativo = elegirEquipoLocal(participantes, rngAlto)
    expect(['Leal', 'Paciente', 'Humilde', 'Amoroso']).toContain(elegido)
    expect(['Leal', 'Paciente', 'Humilde', 'Amoroso']).toContain(alternativo)
    expect(new Set([elegido, alternativo]).size).toBe(2)
  })
})
import { describe, expect, it } from 'vitest'

import { EQUIPOS, elegirEquipo, nombresEquipos } from '@convencion/shared-types'

import { barajar, crearGeneradorAleatorio } from './sorteo.js'

const EQUIPOS_ESPERADOS = [
  { nombre: 'Leal', hex: '#FFD130' },
  { nombre: 'Santo', hex: '#FD8211' },
  { nombre: 'Paciente', hex: '#FF103A' },
  { nombre: 'Humilde', hex: '#E71F93' },
  { nombre: 'Amoroso', hex: '#8C51FF' },
  { nombre: 'Manso', hex: '#2048FF' },
  { nombre: 'Gozoso', hex: '#9ADAFF' },
  { nombre: 'Compasivo', hex: '#00D6BF' },
  { nombre: 'Perseverante', hex: '#74CB01' },
  { nombre: 'Amable', hex: '#852F1C' },
  { nombre: 'Honesto', hex: '#2B272F' },
  { nombre: 'Justo', hex: '#FFFFFF' }
] as const

describe('EQUIPOS', () => {
  it('es la lista acordada de 12 equipos con nombre y color', () => {
    expect(EQUIPOS).toEqual(EQUIPOS_ESPERADOS)
    expect(nombresEquipos).toHaveLength(12)
    expect(new Set(nombresEquipos).size).toBe(12)
  })
})

describe('elegirEquipo', () => {
  function conteosVacios(): Record<string, number> {
    const conteos: Record<string, number> = {}
    for (const nombre of nombresEquipos) conteos[nombre] = 0
    return conteos
  }

  it('reparte a los primeros asistentes en equipos distintos completando los 12', () => {
    const conteos = conteosVacios()
    const asignados: string[] = []
    for (let i = 0; i < 12; i++) {
      const equipo = elegirEquipo(conteos, crearGeneradorAleatorio(`arranque-${i}`))
      conteos[equipo]!++
      asignados.push(equipo)
    }
    expect(new Set(asignados).size).toBe(12)
  })

  it('reparte 800 asignaciones consecutivas con diferencia máxima de 1', () => {
    const conteos = conteosVacios()
    for (let i = 0; i < 800; i++) {
      const equipo = elegirEquipo(conteos, crearGeneradorAleatorio(`tanda-${i}`))
      conteos[equipo]!++
    }
    const tamagnos = Object.values(conteos)
    expect(Math.max(...tamagnos) - Math.min(...tamagnos)).toBeLessThanOrEqual(1)
  })

  it('elige solo entre los equipos con el mínimo actual', () => {
    const conteos: Record<string, number> = {}
    for (const nombre of nombresEquipos) conteos[nombre] = 3
    conteos['Leal'] = 1
    conteos['Santo'] = 1

    for (let i = 0; i < 20; i++) {
      const equipo = elegirEquipo(conteos, crearGeneradorAleatorio(`min-${i}`))
      expect(['Leal', 'Santo']).toContain(equipo)
    }
  })

  it('desempata aleatoriamente sin orden fijo de prioridad', () => {
    const conteos: Record<string, number> = {}
    for (const nombre of nombresEquipos) conteos[nombre] = 5
    conteos['Amoroso'] = 2
    conteos['Compasivo'] = 2

    const rngBajo = () => 0
    const rngAlto = () => 0.9999

    const delBajo = elegirEquipo(conteos, rngBajo)
    const delAlto = elegirEquipo(conteos, rngAlto)
    expect(['Amoroso', 'Compasivo']).toContain(delBajo)
    expect(['Amoroso', 'Compasivo']).toContain(delAlto)
    expect(new Set([delBajo, delAlto]).size).toBe(2)
  })

  it('es determinista con el mismo generador', () => {
    const primera: string[] = []
    const segunda: string[] = []
    for (let i = 0; i < 50; i++) {
      const conteosA = conteosVacios()
      const conteosB = conteosVacios()
      for (let j = 0; j < 6; j++) {
        primera.push(elegirEquipo(conteosA, crearGeneradorAleatorio('fija')))
        segunda.push(elegirEquipo(conteosB, crearGeneradorAleatorio('fija')))
      }
    }
    expect(primera).toEqual(segunda)
  })

  it('lanza error si no hay equipos configurados', () => {
    expect(() => elegirEquipo({})).toThrow('No hay equipos configurados para asignar')
  })
})

describe('barajar', () => {
  it('devolverá todos los elementos, en orden distinto permitido por el rng', () => {
    const rng = crearGeneradorAleatorio('semilla')
    const salida = barajar([1, 2, 3, 4, 5], rng)
    expect([...salida].sort()).toEqual([1, 2, 3, 4, 5])
  })
})
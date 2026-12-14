import type { Participante, ResumenParticipante } from '@convencion/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

process.env.AUTH_BYPASS_DEV = 'true'
process.env.AUTH_BYPASS_ROL = 'admin'

const {
  obtenerConfigMock,
  actualizarColoresMock,
  obtenerParticipanteMock,
  asignarEquipoColorManualMock,
  contarPorEquipoMock,
  listarIntegrantesMock
} = vi.hoisted(() => ({
  obtenerConfigMock: vi.fn(),
  actualizarColoresMock: vi.fn(),
  obtenerParticipanteMock: vi.fn(),
  asignarEquipoColorManualMock: vi.fn(),
  contarPorEquipoMock: vi.fn(),
  listarIntegrantesMock: vi.fn()
}))

vi.mock('../repos/configuracion.js', () => ({
  obtenerConfiguracionEquipos: obtenerConfigMock,
  actualizarColores: actualizarColoresMock
}))

vi.mock('../repos/participantes.js', () => ({
  obtenerParticipante: obtenerParticipanteMock,
  asignarEquipoColorManual: asignarEquipoColorManualMock,
  contarPorEquipo: contarPorEquipoMock,
  listarIntegrantesDeEquipo: listarIntegrantesMock
}))

import app from './generar-equipos.js'

function pagado(id: string): Participante {
  return {
    participantId: id,
    nombre: `Participante ${id}`,
    contacto: '8877-1122',
    localidad: 'Tegucigalpa',
    region: '1',
    edad: 25,
    diasAsistencia: ['jueves-24'],
    rol: 'joven',
    esRegistroPorEncargado: false,
    tipoRegistro: 'online',
    estadoPago: 'pagado',
    checkIn: true,
    checkInTimestamp: '2026-09-10T10:00:00.000Z',
    fechaRegistro: '2026-09-01T00:00:00.000Z'
  }
}

const resumenLeal: ResumenParticipante = {
  participantId: 'id-1',
  nombre: 'Participante id-1',
  estadoPago: 'pagado',
  fechaRegistro: '2026-09-01T00:00:00.000Z',
  region: '1',
  localidad: 'Tegucigalpa',
  rol: 'joven',
  diasAsistencia: ['jueves-24'],
  equipoColor: 'Leal',
  checkIn: true
}

beforeEach(() => {
  reiniciarMocks()
})

function reiniciarMocks(): void {
  obtenerConfigMock.mockReset()
  actualizarColoresMock.mockReset()
  obtenerParticipanteMock.mockReset()
  asignarEquipoColorManualMock.mockReset()
  contarPorEquipoMock.mockReset()
  listarIntegrantesMock.mockReset()
  obtenerConfigMock.mockResolvedValue(undefined)
}

describe('POST /equipos/asignar', () => {
  it('reasigna el equipo de un participante y lo devuelve', async () => {
    const pagadoLeal = { ...pagado('id-1'), equipoColor: 'Leal' }
    obtenerParticipanteMock.mockResolvedValue(pagadoLeal)
    asignarEquipoColorManualMock.mockResolvedValue(pagadoLeal)

    const res = await app.request('/equipos/asignar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantId: 'id-1', equipoColor: 'Manso' })
    })

    expect(res.status).toBe(200)
    expect(asignarEquipoColorManualMock).toHaveBeenCalledWith('id-1', 'Manso')
    const body = (await res.json()) as { participante: Participante }
    expect(body.participante.participantId).toBe('id-1')
  })

  it('responde 404 si el participante no existe', async () => {
    obtenerParticipanteMock.mockResolvedValue(undefined)

    const res = await app.request('/equipos/asignar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantId: 'fantasma', equipoColor: 'Manso' })
    })

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'El código no corresponde a un participante' })
    expect(asignarEquipoColorManualMock).not.toHaveBeenCalled()
  })

  it('rechaza 400 si el equipo no está en la lista activa', async () => {
    obtenerParticipanteMock.mockResolvedValue(pagado('id-1'))
    contarPorEquipoMock.mockResolvedValue({ Leal: 1 })

    const res = await app.request('/equipos/asignar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantId: 'id-1', equipoColor: 'Azul' })
    })

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ message: 'El equipo seleccionado no existe' })
    expect(asignarEquipoColorManualMock).not.toHaveBeenCalled()
  })

  it('responde 400 si falta el equipoColor', async () => {
    const res = await app.request('/equipos/asignar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantId: 'id-1' })
    })

    expect(res.status).toBe(400)
    expect(obtenerParticipanteMock).not.toHaveBeenCalled()
  })
})

describe('GET /equipos/conteos', () => {
  it('devuelve los conteos de la lista por defecto', async () => {
    contarPorEquipoMock.mockResolvedValue({ Leal: 10, Manso: 9 })

    const res = await app.request('/equipos/conteos', { method: 'GET' })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ Leal: 10, Manso: 9 })
    expect(contarPorEquipoMock).toHaveBeenCalledWith(
      expect.arrayContaining(['Leal', 'Santo', 'Justo'])
    )
  })

  it('usa la lista configurada cuando existe', async () => {
    obtenerConfigMock.mockResolvedValue({ configId: 'equipos', colores: ['Leal', 'Manso'] })
    contarPorEquipoMock.mockResolvedValue({ Leal: 1, Manso: 2 })

    await app.request('/equipos/conteos', { method: 'GET' })

    expect(contarPorEquipoMock).toHaveBeenCalledWith(['Leal', 'Manso'])
  })
})

describe('POST /equipos/config', () => {
  it('guarda la lista de equipos y devuelve la configuración', async () => {
    actualizarColoresMock.mockResolvedValue({
      configId: 'equipos',
      colores: ['Leal', 'Manso']
    })

    const res = await app.request('/equipos/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colores: ['Leal', 'Manso'] })
    })

    expect(res.status).toBe(200)
    expect(actualizarColoresMock).toHaveBeenCalledWith(['Leal', 'Manso'])
    expect(await res.json()).toEqual({ configId: 'equipos', colores: ['Leal', 'Manso'] })
  })

  it('responde 400 si la lista de equipos está vacía', async () => {
    const res = await app.request('/equipos/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colores: [] })
    })

    expect(res.status).toBe(400)
    expect(actualizarColoresMock).not.toHaveBeenCalled()
  })
})

describe('GET /equipos/:color y GET /equipos', () => {
  it('devuelve los integrantes de un equipo', async () => {
    listarIntegrantesMock.mockResolvedValue([resumenLeal])

    const res = await app.request('/equipos/Leal', { method: 'GET' })

    expect(res.status).toBe(200)
    expect(listarIntegrantesMock).toHaveBeenCalledWith('Leal')
    expect(await res.json()).toEqual({ color: 'Leal', items: [resumenLeal] })
  })

  it('devuelve la asignación completa con conteos', async () => {
    listarIntegrantesMock.mockImplementation(async (color: string) =>
      color === 'Leal' ? [resumenLeal] : []
    )
    contarPorEquipoMock.mockResolvedValue({ Leal: 1 })

    const res = await app.request('/equipos', { method: 'GET' })

    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      asignacion: Record<string, string>
      porColor: Record<string, string[]>
      conteos: Record<string, number>
    }
    expect(body.asignacion).toEqual({ 'id-1': 'Leal' })
    expect(body.porColor['Leal']).toEqual(['id-1'])
    expect(body.conteos['Leal']).toBe(1)
  })

  it('usa los equipos configurados en GET /equipos', async () => {
    obtenerConfigMock.mockResolvedValue({ configId: 'equipos', colores: ['Leal', 'Manso'] })
    listarIntegrantesMock.mockResolvedValue([])
    contarPorEquipoMock.mockResolvedValue({ Leal: 0, Manso: 0 })

    const res = await app.request('/equipos', { method: 'GET' })

    expect(res.status).toBe(200)
    expect(listarIntegrantesMock).toHaveBeenCalledWith('Leal')
    expect(listarIntegrantesMock).toHaveBeenCalledWith('Manso')
    expect(contarPorEquipoMock).toHaveBeenCalledWith(['Leal', 'Manso'])
  })
})
import { ApiError } from '@convencion/api-client'
import type { ResumenParticipante } from '@convencion/shared-types'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { Alert, Button, Card, Container, Input, Pill, Section, VistaHeader } from '@convencion/ui/components/ui'
import { api } from '../lib/api'
import {
  calcularAsistenciaPorDia,
  calcularDesglose,
  type AsistenciaPorDia,
  type ConteoDia,
  type ConteoRoles,
  type Desglose
} from '../lib/desglose'
import { buscarEnIndice } from '../lib/indice'
import { cargarParticipantes } from '../lib/participantes'

const ID_SECCION_DESGLOSE = 'desglose-inscritos'

interface Estadisticas {
  inscritos: number
  pagados: number
  pendientes: number
  inSitu: number
  llegados: number
}

const LIMITE_LISTA = 10

function porFechaDesc(a: ResumenParticipante, b: ResumenParticipante): number {
  return (b.fechaRegistro ?? '').localeCompare(a.fechaRegistro ?? '')
}

function calcularEstadisticas(items: ResumenParticipante[]): Estadisticas {
  return {
    inscritos: items.length,
    pagados: items.filter((item) => item.estadoPago === 'pagado').length,
    pendientes: items.filter((item) => item.estadoPago === 'pendiente').length,
    inSitu: items.filter((item) => item.tipoRegistro === 'in_situ').length,
    llegados: items.filter((item) => item.checkIn).length,
  }
}

const ESTADISTICAS_CONFIG = [
  { key: 'inscritos' as keyof Estadisticas, label: 'Inscritos', variant: 'default' as const },
  { key: 'pagados' as keyof Estadisticas, label: 'Pagados', variant: 'green' as const },
  { key: 'pendientes' as keyof Estadisticas, label: 'Pendientes', variant: 'amber' as const },
  { key: 'inSitu' as keyof Estadisticas, label: 'In situ', variant: 'default' as const },
  { key: 'llegados' as keyof Estadisticas, label: 'Llegados', variant: 'default' as const },
] as const

function ConteosCompactos({
  conteo,
  haySinRol,
  mostrarTotal = true
}: {
  conteo: ConteoRoles
  haySinRol: boolean
  mostrarTotal?: boolean
}) {
  return (
    <span
      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm tabular-nums"
      style={{ color: 'var(--color-ink-soft)' }}
    >
      <span>
        Joven <strong style={{ color: 'var(--color-text)' }}>{conteo.joven}</strong>
      </span>
      <span>
        Enc. <strong style={{ color: 'var(--color-text)' }}>{conteo.encargado}</strong>
      </span>
      <span>
        Nexo <strong style={{ color: 'var(--color-text)' }}>{conteo.nexo}</strong>
      </span>
      {haySinRol ? (
        <span>
          Sin rol <strong style={{ color: 'var(--color-text)' }}>{conteo.sinRol}</strong>
        </span>
      ) : null}
      {mostrarTotal ? (
        <span>
          Total <strong style={{ color: 'var(--color-text)' }}>{conteo.total}</strong>
        </span>
      ) : null}
    </span>
  )
}

function TarjetaDia({ dia, haySinRol }: { dia: ConteoDia; haySinRol: boolean }) {
  const porcentaje = Math.round(dia.proporcion * 100)

  return (
    <div
      className="rounded border-2 p-3"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-white)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium" style={{ color: 'var(--color-ink-soft)' }}>
            {dia.dayName}
          </p>
          <p className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>
            {dia.number} dic
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold tabular-nums" style={{ color: 'var(--color-text)' }}>
            {dia.total}
          </p>
          <p className="text-xs tabular-nums" style={{ color: 'var(--color-ink-soft)' }}>
            {porcentaje}% de inscritos
          </p>
        </div>
      </div>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded"
        style={{ background: 'var(--color-border)' }}
        aria-hidden="true"
      >
        <div
          className="h-full rounded"
          style={{ width: `${Math.min(100, porcentaje)}%`, background: 'var(--color-red)' }}
        />
      </div>
      <div className="mt-2">
        <ConteosCompactos conteo={dia} haySinRol={haySinRol} mostrarTotal={false} />
      </div>
    </div>
  )
}

function CeldaConteo({ valor, destacado = false }: { valor: number; destacado?: boolean }) {
  return (
    <td
      className={`px-2 py-1.5 text-right tabular-nums ${destacado ? 'font-semibold' : ''}`.trim()}
      style={{ color: 'var(--color-text)' }}
    >
      {valor}
    </td>
  )
}

function DesgloseInscritos({
  desglose,
  asistencia
}: {
  desglose: Desglose
  asistencia: AsistenciaPorDia
}) {
  const haySinRol = desglose.haySinRol

  if (desglose.totales.total === 0) {
    return <Alert variant="info">Todavía no hay personas registradas para desglosar.</Alert>
  }

  return (
    <div className="mb-6 flex flex-col gap-5">
      <div>
        <h2 id="desglose-titulo" className="font-bold" style={{ color: 'var(--color-text)' }}>
          Desglose de inscritos
        </h2>
        <p className="text-sm" style={{ color: 'var(--color-ink-soft)' }}>
          Todas las personas inscritas ({desglose.totales.total}).
        </p>
      </div>

      <section aria-labelledby="asistencia-titulo">
        <h3 id="asistencia-titulo" className="font-bold" style={{ color: 'var(--color-text)' }}>
          Asistencia estimada por día
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
          {asistencia.dias.map((dia) => (
            <TarjetaDia key={dia.value} dia={dia} haySinRol={haySinRol} />
          ))}
        </div>
      </section>

      <section aria-labelledby="distribucion-titulo">
        <h3 id="distribucion-titulo" className="mb-3 font-bold" style={{ color: 'var(--color-text)' }}>
          Distribución por región, localidad y rol
        </h3>

      <div className="flex flex-col gap-3 md:hidden">
        {desglose.regiones.map((region) => (
          <div
            key={region.region || 'sin-region'}
            className="rounded border-2 p-3"
            style={{ borderColor: 'var(--color-border)', background: 'var(--color-white)' }}
          >
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="font-semibold" style={{ color: 'var(--color-text)' }}>
                {region.etiqueta}
              </span>
              <ConteosCompactos conteo={region} haySinRol={haySinRol} />
            </div>
            <ul className="flex flex-col">
              {region.localidades.map((localidad) => (
                <li
                  key={localidad.clave || 'sin-localidad'}
                  className="border-t py-2 first:border-t-0"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span style={{ color: 'var(--color-text)' }}>{localidad.etiqueta}</span>
                    <ConteosCompactos conteo={localidad} haySinRol={haySinRol} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="px-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="font-bold" style={{ color: 'var(--color-text)' }}>
              Total general
            </span>
            <ConteosCompactos conteo={desglose.totales} haySinRol={haySinRol} />
          </div>
        </div>
      </div>

      <div className="hidden md:block">
        <table className="w-full text-sm" style={{ background: 'var(--color-white)' }}>
          <thead>
            <tr className="border-b-2" style={{ borderColor: 'var(--color-text)' }}>
              <th scope="col" className="px-2 py-2 text-left" style={{ color: 'var(--color-text)' }}>
                Región / Localidad
              </th>
              <th scope="col" className="px-2 py-2 text-right" style={{ color: 'var(--color-text)' }}>
                Joven
              </th>
              <th scope="col" className="px-2 py-2 text-right" style={{ color: 'var(--color-text)' }}>
                Encargado
              </th>
              <th scope="col" className="px-2 py-2 text-right" style={{ color: 'var(--color-text)' }}>
                Nexo
              </th>
              {haySinRol ? (
                <th scope="col" className="px-2 py-2 text-right" style={{ color: 'var(--color-text)' }}>
                  Sin rol
                </th>
              ) : null}
              <th scope="col" className="px-2 py-2 text-right" style={{ color: 'var(--color-text)' }}>
                Total
              </th>
            </tr>
          </thead>
          {desglose.regiones.map((region) => (
            <tbody key={region.region || 'sin-region'}>
              <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                <th
                  scope="row"
                  className="px-2 py-2 text-left font-semibold"
                  style={{ color: 'var(--color-text)' }}
                >
                  {region.etiqueta}
                </th>
                <CeldaConteo valor={region.joven} destacado />
                <CeldaConteo valor={region.encargado} destacado />
                <CeldaConteo valor={region.nexo} destacado />
                {haySinRol ? <CeldaConteo valor={region.sinRol} destacado /> : null}
                <CeldaConteo valor={region.total} destacado />
              </tr>
              {region.localidades.map((localidad) => (
                <tr
                  key={localidad.clave || 'sin-localidad'}
                  className="border-b"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <th
                    scope="row"
                    className="py-1.5 pl-6 pr-2 text-left font-normal"
                    style={{ color: 'var(--color-text)' }}
                  >
                    {localidad.etiqueta}
                  </th>
                  <CeldaConteo valor={localidad.joven} />
                  <CeldaConteo valor={localidad.encargado} />
                  <CeldaConteo valor={localidad.nexo} />
                  {haySinRol ? <CeldaConteo valor={localidad.sinRol} /> : null}
                  <CeldaConteo valor={localidad.total} />
                </tr>
              ))}
            </tbody>
          ))}
          <tfoot>
            <tr className="border-t-2" style={{ borderColor: 'var(--color-text)' }}>
              <th
                scope="row"
                className="px-2 py-2 text-left font-bold"
                style={{ color: 'var(--color-text)' }}
              >
                Total general
              </th>
              <CeldaConteo valor={desglose.totales.joven} destacado />
              <CeldaConteo valor={desglose.totales.encargado} destacado />
              <CeldaConteo valor={desglose.totales.nexo} destacado />
              {haySinRol ? <CeldaConteo valor={desglose.totales.sinRol} destacado /> : null}
              <CeldaConteo valor={desglose.totales.total} destacado />
            </tr>
          </tfoot>
        </table>
      </div>
      </section>
    </div>
  )
}

const CONSULTA_MOVIL = '(max-width: 767px)'

function useEsMovil(): boolean {
  const [esMovil, setEsMovil] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(CONSULTA_MOVIL).matches : false
  )

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_MOVIL)
    const alCambiar = () => setEsMovil(consulta.matches)
    alCambiar()
    consulta.addEventListener('change', alCambiar)
    return () => consulta.removeEventListener('change', alCambiar)
  }, [])

  return esMovil
}

function ModalDesglose({ onCerrar, children }: { onCerrar: () => void; children: ReactNode }) {
  const cerrarRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    const overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    cerrarRef.current?.focus()

    const alPresionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') onCerrar()
    }
    document.addEventListener('keydown', alPresionarTecla)

    return () => {
      document.removeEventListener('keydown', alPresionarTecla)
      document.body.style.overflow = overflowPrevio
      anterior?.focus?.()
    }
  }, [onCerrar])

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain"
      style={{
        background: 'var(--color-bg)',
        paddingTop: 'env(safe-area-inset-top, 0px)'
      }}
    >
      <div
        className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4 py-4"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mb-3 flex justify-end">
          <button
            ref={cerrarRef}
            type="button"
            className="btn btn--outline btn--default font-display"
            onClick={onCerrar}
          >
            Cerrar
          </button>
        </div>
        <div role="dialog" aria-modal="true" aria-labelledby="desglose-titulo">
          {children}
        </div>
      </div>
    </div>
  )
}

export function VistaDashboard() {
  const [todos, setTodos] = useState<ResumenParticipante[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filtro, setFiltro] = useState('')
  const [resultados, setResultados] = useState<ResumenParticipante[]>([])
  const [mostrarDesglose, setMostrarDesglose] = useState(false)
  const busquedaEnCurso = useRef(0)
  const esMovil = useEsMovil()
  const cerrarDesglose = useCallback(() => setMostrarDesglose(false), [])

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const items = await cargarParticipantes(api)
      setTodos(items)
    } catch (causa) {
      if (causa instanceof ApiError) {
        setError(causa.message)
      } else if (!navigator.onLine) {
        setError('Sin conexión: se muestran los datos locales disponibles')
      } else {
        setError('Error al cargar los participantes')
      }
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  useEffect(() => {
    const solicitud = ++busquedaEnCurso.current
    if (!filtro.trim()) {
      setResultados([])
      return
    }
    void buscarEnIndice(filtro).then((coincidencias) => {
      if (solicitud !== busquedaEnCurso.current) return
      setResultados([...coincidencias].sort(porFechaDesc))
    })
  }, [filtro])

  const estadisticas = useMemo(() => calcularEstadisticas(todos), [todos])
  const desglose = useMemo(() => calcularDesglose(todos), [todos])
  const asistencia = useMemo(() => calcularAsistenciaPorDia(todos), [todos])
  const ordenados = useMemo(() => [...todos].sort(porFechaDesc), [todos])
  const conFiltro = filtro.trim().length > 0
  const visibles = conFiltro ? resultados : ordenados.slice(0, LIMITE_LISTA)

  return (
    <Container>
      <Section className="py-0">
      <VistaHeader
        titulo="Dashboard"
        descripcion="Resumen de inscripción y llegadas"
        acciones={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setMostrarDesglose((valor) => !valor)}
              aria-expanded={mostrarDesglose}
              aria-controls={ID_SECCION_DESGLOSE}
              aria-haspopup={esMovil ? 'dialog' : undefined}
              disabled={cargando}
            >
              {mostrarDesglose ? 'Ocultar desglose' : 'Ver desglose'}
            </Button>
            <Button variant="outline" onClick={() => void cargar()}>
              Actualizar
            </Button>
          </div>
        }
      />

      {error ? (
        <div className="mb-4">
          <Alert variant={navigator.onLine ? 'error' : 'warning'}>
            {error}
          </Alert>
        </div>
      ) : null}

      {cargando ? <Alert variant="info">Cargando datos…</Alert> : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 mb-6">
        {ESTADISTICAS_CONFIG.map((config) => (
          <Card key={config.key} className="text-center">
            <p className="text-3xl font-bold" style={{ color: 'var(--color-text)' }}>
              {estadisticas[config.key]}
            </p>
            <p className="mt-1 text-sm font-medium" style={{ color: 'var(--color-ink-soft)' }}>
              {config.label}
            </p>
          </Card>
        ))}
      </div>

      {mostrarDesglose ? (
        <div id={ID_SECCION_DESGLOSE}>
          {esMovil ? (
            <ModalDesglose onCerrar={cerrarDesglose}>
              <DesgloseInscritos desglose={desglose} asistencia={asistencia} />
            </ModalDesglose>
          ) : (
            <DesgloseInscritos desglose={desglose} asistencia={asistencia} />
          )}
        </div>
      ) : null}

      <div className="mb-4">
        <Input
          label="Buscar por nombre"
          placeholder="Escribí para filtrar…"
          value={filtro}
          onChange={setFiltro}
        />
      </div>

      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-bold" style={{ color: 'var(--color-text)' }}>
          {conFiltro ? `${resultados.length} coincidencias para «${filtro.trim()}»` : 'Últimos inscritos'}
        </h2>
        {conFiltro ? null : (
          <p className="text-sm" style={{ color: 'var(--color-ink-soft)' }}>
            Mostrando los {LIMITE_LISTA} más recientes de {todos.length}
          </p>
        )}
      </div>

      <ul className="flex flex-col gap-2">
        {visibles.map((participante) => (
          <Card key={participante.participantId} className="flex items-center justify-between gap-3 p-3">
            <span className="font-semibold" style={{ color: 'var(--color-text)' }}>
              {participante.nombre}
            </span>
            <div className="flex gap-2">
              <Pill variant={participante.estadoPago === 'pagado' ? 'green' : participante.estadoPago === 'pendiente' ? 'amber' : 'red'}>
                {participante.estadoPago === 'pagado' ? 'Pagado' : participante.estadoPago === 'pendiente' ? 'Pendiente' : 'Rechazado'}
              </Pill>
              <Pill variant={participante.checkIn ? 'green' : 'default'}>
                {participante.checkIn ? 'Llegó' : 'No llegó'}
              </Pill>
            </div>
          </Card>
        ))}
        {conFiltro && resultados.length === 0 && (
          <li>
            <Alert variant="info">Sin coincidencias</Alert>
          </li>
        )}
      </ul>
      </Section>
    </Container>
  )
}
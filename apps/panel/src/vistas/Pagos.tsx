import { ApiError } from '@convencion/api-client'
import { DIAS_CONVENCION, etiquetaRegion } from '@convencion/shared-types'
import type { BandejaPagosItem, EstadoPago, Rol } from '@convencion/shared-types'
import { useCallback, useEffect, useState } from 'react'

import { Alert, Button, Card, Container, Input, Pill, Section, Select, VistaHeader } from '@convencion/ui/components/ui'
import { api } from '../lib/api'
import { agregarAlIndice } from '../lib/indice'

const ESTADOS: EstadoPago[] = ['pendiente', 'pagado', 'rechazado']

const ETIQUETAS_ROL: Record<Rol, string> = {
  joven: 'Joven',
  encargado: 'Encargado',
  nexo: 'Nexo'
}

function etiquetaDias(dias: string[] | undefined): string {
  const valores = dias ?? []
  const etiquetas = DIAS_CONVENCION.filter((dia) => valores.includes(dia.value)).map(
    (dia) => `${dia.dayName} ${dia.number}`
  )
  return etiquetas.length > 0 ? etiquetas.join(', ') : 'Sin días declarados'
}

function DatoDetalle({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-wrap gap-x-1">
      <dt className="font-semibold" style={{ color: 'var(--color-ink-soft)' }}>
        {etiqueta}
      </dt>
      <dd style={{ color: 'var(--color-text)' }}>{valor || '—'}</dd>
    </div>
  )
}

export function VistaPagos() {
  const [estado, setEstado] = useState<EstadoPago>('pendiente')
  const [items, setItems] = useState<BandejaPagosItem[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [rechazando, setRechazando] = useState<BandejaPagosItem | null>(null)
  const [motivo, setMotivo] = useState('')
  const [procesando, setProcesando] = useState<string | null>(null)
  const [detalleId, setDetalleId] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const bandeja = await api.listarBandejaPagos(estado)
      setItems(bandeja.items)
    } catch (causa) {
      if (causa instanceof ApiError) {
        setError(causa.message)
      } else {
        setError('Error al cargar la bandeja de pagos')
      }
    } finally {
      setCargando(false)
    }
  }, [estado])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const decidir = async (item: BandejaPagosItem, decision: 'aprobar' | 'rechazar') => {
    setProcesando(item.participantId)
    setError(null)
    try {
      const resultado = await api.revisarPago({
        participantId: item.participantId,
        decision,
        motivoRechazo: decision === 'rechazar' ? motivo.trim() || undefined : undefined,
      })
      await agregarAlIndice({
        participantId: item.participantId,
        nombre: item.nombre,
        estadoPago: resultado.participante.estadoPago,
        fechaRegistro: resultado.participante.fechaRegistro,
        region: resultado.participante.region,
        localidad: resultado.participante.localidad,
        rol: resultado.participante.rol,
        diasAsistencia: resultado.participante.diasAsistencia,
        equipoColor: resultado.participante.equipoColor,
        checkIn: resultado.participante.checkIn,
      })
      setRechazando(null)
      setMotivo('')
      await cargar()
    } catch (causa) {
      if (causa instanceof ApiError) {
        setError(causa.message)
      } else {
        setError('Error al guardar la decisión')
      }
    } finally {
      setProcesando(null)
    }
  }

  return (
    <Container>
      <Section className="py-0">
      <VistaHeader
        titulo="Revisión de pagos"
        descripcion="Aprobá o rechazá los comprobantes"
        acciones={
          <div style={{ width: '176px' }}>
            <Select
              label="Estado"
              value={estado}
              onChange={(v) => setEstado(v as EstadoPago)}
              options={[
                ['pendiente', 'Pendientes'],
                ['pagado', 'Pagados'],
                ['rechazado', 'Rechazados'],
              ]}
            />
          </div>
        }
      />

      {error ? (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      ) : null}

      {cargando ? <Alert variant="info">Cargando bandeja…</Alert> : null}

      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <Card key={item.participantId} className="p-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                <p className="truncate font-semibold" style={{ color: 'var(--color-text)' }}>
                  {item.nombre}
                </p>
                <time
                  className="text-xs"
                  dateTime={item.fechaRegistro}
                  style={{ color: 'var(--color-ink-soft)' }}
                >
                  {new Date(item.fechaRegistro).toLocaleString('es-HN', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </time>
                {item.estadoPago !== 'pendiente' ? (
                  <Pill
                    variant={item.estadoPago === 'pagado' ? 'green' : 'red'}
                  >
                    {item.estadoPago === 'pagado' ? 'Pago aprobado' : 'Pago rechazado'}
                  </Pill>
                ) : null}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  aria-expanded={detalleId === item.participantId}
                  aria-controls={`detalle-pago-${item.participantId}`}
                  onClick={() =>
                    setDetalleId((actual) =>
                      actual === item.participantId ? null : item.participantId
                    )
                  }
                >
                  {detalleId === item.participantId ? 'Ocultar detalles' : 'Ver detalles'}
                </button>

                {item.tieneComprobante && item.vistaComprobanteUrl ? (
                  <a
                    href={item.vistaComprobanteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--ghost btn--sm"
                  >
                    Ver comprobante
                  </a>
                ) : (
                  <button type="button" className="btn btn--ghost btn--sm" disabled>
                    Sin comprobante
                  </button>
                )}

                {item.estadoPago === 'pendiente' ? (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      className="no-print"
                      disabled={procesando === item.participantId}
                      onClick={() => void decidir(item, 'aprobar')}
                    >
                      Aprobar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="no-print"
                      disabled={procesando === item.participantId}
                      onClick={() => {
                        setRechazando(rechazando?.participantId === item.participantId ? null : item)
                        setMotivo('')
                      }}
                    >
                      Rechazar
                    </Button>
                  </>
                ) : null}
              </div>
            </div>

            {detalleId === item.participantId ? (
              <div
                id={`detalle-pago-${item.participantId}`}
                className="mt-2 rounded p-2"
                style={{ background: 'var(--color-paper)' }}
              >
                <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                  <DatoDetalle etiqueta="Contacto" valor={item.contacto ?? ''} />
                  <DatoDetalle etiqueta="Correo" valor={item.correo ?? ''} />
                  <DatoDetalle
                    etiqueta="Región"
                    valor={item.region ? etiquetaRegion(item.region) : ''}
                  />
                  <DatoDetalle etiqueta="Localidad" valor={item.localidad ?? ''} />
                  <DatoDetalle
                    etiqueta="Rol"
                    valor={item.rol ? (ETIQUETAS_ROL[item.rol] ?? '') : ''}
                  />
                  <DatoDetalle etiqueta="Días" valor={etiquetaDias(item.diasAsistencia)} />
                  <DatoDetalle etiqueta="Equipo" valor={item.equipoColor ?? 'Sin asignar'} />
                  <DatoDetalle etiqueta="Check-in" valor={item.checkIn ? 'Sí' : 'No'} />
                </dl>
              </div>
            ) : null}

            {item.motivoRechazo ? (
              <p className="mt-1 text-xs" style={{ color: 'var(--color-ink-soft)' }}>
                Motivo: {item.motivoRechazo}
              </p>
            ) : null}

            {rechazando?.participantId === item.participantId ? (
              <div className="mt-2 flex flex-col gap-2 no-print">
                <Input
                  label="Motivo del rechazo"
                  placeholder="Opcional pero recomendable"
                  value={motivo}
                  onChange={setMotivo}
                />
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    disabled={procesando === item.participantId}
                    onClick={() => void decidir(item, 'rechazar')}
                  >
                    Confirmar rechazo
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRechazando(null)
                      setMotivo('')
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>
        ))}
        {!cargando && items.length === 0 && (
          <li>
            <Alert variant="info">No hay comprobantes en este estado</Alert>
          </li>
        )}
      </ul>
      </Section>
    </Container>
  )
}
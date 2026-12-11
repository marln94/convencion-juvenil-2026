import type { ResumenParticipante, Rol } from '@convencion/shared-types'
import { DIAS_CONVENCION, REGIONES, etiquetaRegion } from '@convencion/shared-types'

const ROLES: readonly Rol[] = ['joven', 'encargado', 'nexo']

/**
 * Marca para proteger la `ñ` del borrado de diacríticos (que actúa sobre la
 * forma descompuesta NFD, donde `ñ` es `n` + tilde combinante).
 */
const SENTINELA_ENIE = '\u0000'

export interface ConteoRoles {
  joven: number
  encargado: number
  nexo: number
  /** Registros sin rol válido o con un rol fuera del catálogo. */
  sinRol: number
  total: number
}

export interface FilaLocalidad extends ConteoRoles {
  /** Clave normalizada usada para agrupar. `''` representa el faltante. */
  clave: string
  /** Variante original más frecuente, recortada y con espacios colapsados. */
  etiqueta: string
}

export interface GrupoRegion extends ConteoRoles {
  /** Id de región. `''` representa el faltante. */
  region: string
  etiqueta: string
  localidades: FilaLocalidad[]
}

export interface Desglose {
  regiones: GrupoRegion[]
  totales: ConteoRoles
  /** `true` si existe al menos una persona sin rol válido. */
  haySinRol: boolean
}

export interface ConteoDia extends ConteoRoles {
  value: string
  label: string
  number: number
  dayName: string
  dateTime: string
  /** Proporción del total de entradas que declaró asistir ese día (0–1). */
  proporcion: number
}

export interface AsistenciaPorDia {
  dias: ConteoDia[]
  /** Suma de personas-día declaradas (una persona puede sumar a varios días). */
  totalDeclaraciones: number
}

function sinAcentos(valor: string): string {
  return valor
    .replace(/ñ/g, SENTINELA_ENIE)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(new RegExp(SENTINELA_ENIE, 'g'), 'ñ')
}

/**
 * Normalización de formato de solo lectura para agrupar localidades:
 * recorte de bordes, colapso de espacios, minúsculas, sin acentos (conservando
 * `ñ`), separadores comunes como espacio y puntuación restante eliminada.
 *
 * No corrige variantes semánticas ni errores tipográficos: esos quedan en
 * claves distintas a propósito.
 */
export function claveLocalidad(valor: string | null | undefined): string {
  const base = (valor ?? '').trim()
  if (!base) return ''

  return sinAcentos(base.toLowerCase())
    .replace(/[-_,./()]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function etiquetaLocalidad(valor: string | null | undefined): string {
  return (valor ?? '').trim().replace(/\s+/g, ' ')
}

function esRol(valor: unknown): valor is Rol {
  return ROLES.includes(valor as Rol)
}

function contarRol(conteo: ConteoRoles, rol: unknown): void {
  if (esRol(rol)) {
    conteo[rol] += 1
  } else {
    conteo.sinRol += 1
  }
  conteo.total += 1
}

function conteoVacio(): ConteoRoles {
  return { joven: 0, encargado: 0, nexo: 0, sinRol: 0, total: 0 }
}

function sumarConteo(destino: ConteoRoles, origen: ConteoRoles): void {
  destino.joven += origen.joven
  destino.encargado += origen.encargado
  destino.nexo += origen.nexo
  destino.sinRol += origen.sinRol
  destino.total += origen.total
}

interface AcumuladoLocalidad {
  etiquetas: Map<string, number>
  conteo: ConteoRoles
}

interface AcumuladoRegion {
  localidades: Map<string, AcumuladoLocalidad>
}

function elegirEtiqueta(etiquetas: Map<string, number>): string {
  let mejor = ''
  let mejorConteo = -1
  for (const [etiqueta, conteo] of etiquetas) {
    if (
      conteo > mejorConteo ||
      (conteo === mejorConteo && etiqueta.localeCompare(mejor, 'es') < 0)
    ) {
      mejor = etiqueta
      mejorConteo = conteo
    }
  }
  return mejor
}

const ORDEN_REGIONES = new Map(REGIONES.map((region, indice) => [region.id, indice]))

function compararRegiones(a: GrupoRegion, b: GrupoRegion): number {
  if (a.region === '') return 1
  if (b.region === '') return -1
  const indiceA = ORDEN_REGIONES.get(a.region)
  const indiceB = ORDEN_REGIONES.get(b.region)
  if (indiceA !== undefined && indiceB !== undefined) return indiceA - indiceB
  if (indiceA !== undefined) return -1
  if (indiceB !== undefined) return 1
  return a.region.localeCompare(b.region, 'es')
}

function compararLocalidades(a: FilaLocalidad, b: FilaLocalidad): number {
  if (a.clave === '') return 1
  if (b.clave === '') return -1
  return a.etiqueta.localeCompare(b.etiqueta, 'es')
}

/**
 * Agrupa los participantes por `(región, claveLocalidad)` y rol. El total
 * siempre coincide con la cantidad de entradas; los datos faltantes caen en
 * grupos explícitos (“Sin región”, “Sin localidad”, “Sin rol”).
 */
export function calcularDesglose(items: readonly ResumenParticipante[]): Desglose {
  const regiones = new Map<string, AcumuladoRegion>()

  for (const item of items) {
    const region = (item.region ?? '').trim()
    const localidad = etiquetaLocalidad(item.localidad)
    const clave = claveLocalidad(item.localidad)

    let acumuladoRegion = regiones.get(region)
    if (!acumuladoRegion) {
      acumuladoRegion = { localidades: new Map() }
      regiones.set(region, acumuladoRegion)
    }

    let acumuladoLocalidad = acumuladoRegion.localidades.get(clave)
    if (!acumuladoLocalidad) {
      acumuladoLocalidad = { etiquetas: new Map(), conteo: conteoVacio() }
      acumuladoRegion.localidades.set(clave, acumuladoLocalidad)
    }

    const etiqueta = localidad || 'Sin localidad'
    acumuladoLocalidad.etiquetas.set(
      etiqueta,
      (acumuladoLocalidad.etiquetas.get(etiqueta) ?? 0) + 1
    )
    contarRol(acumuladoLocalidad.conteo, item.rol)
  }

  const totales = conteoVacio()

  const grupos: GrupoRegion[] = []
  for (const [region, acumuladoRegion] of regiones) {
    const localidades: FilaLocalidad[] = []
    const conteoRegion = conteoVacio()

    for (const [clave, acumuladoLocalidad] of acumuladoRegion.localidades) {
      localidades.push({
        clave,
        etiqueta: elegirEtiqueta(acumuladoLocalidad.etiquetas),
        ...acumuladoLocalidad.conteo
      })
      sumarConteo(conteoRegion, acumuladoLocalidad.conteo)
    }

    localidades.sort(compararLocalidades)
    sumarConteo(totales, conteoRegion)
    grupos.push({
      region,
      etiqueta: region === '' ? 'Sin región' : etiquetaRegion(region),
      ...conteoRegion,
      localidades
    })
  }

  grupos.sort(compararRegiones)

  return {
    regiones: grupos,
    totales,
    haySinRol: totales.sinRol > 0
  }
}

/**
 * Cuenta por cada día de la convención cuántas personas registradas declararon
 * asistir, con su distribución por rol. Deduplica días repetidos dentro de un
 * registro e ignora valores de día desconocidos.
 *
 * Es una estimación de intención declarada al inscribirse, no una proyección
 * estadística ni el check-in real.
 */
export function calcularAsistenciaPorDia(
  items: readonly ResumenParticipante[]
): AsistenciaPorDia {
  const conteos = new Map<string, ConteoRoles>()
  for (const dia of DIAS_CONVENCION) {
    conteos.set(dia.value, conteoVacio())
  }

  let totalDeclaraciones = 0

  for (const item of items) {
    const dias = new Set(item.diasAsistencia ?? [])
    for (const valor of dias) {
      const conteo = conteos.get(valor)
      if (!conteo) continue
      contarRol(conteo, item.rol)
      totalDeclaraciones += 1
    }
  }

  const total = items.length
  const dias = DIAS_CONVENCION.map((dia) => {
    const conteo = conteos.get(dia.value) ?? conteoVacio()
    return {
      ...dia,
      ...conteo,
      proporcion: total === 0 ? 0 : conteo.total / total
    }
  })

  return { dias, totalDeclaraciones }
}

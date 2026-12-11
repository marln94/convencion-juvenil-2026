export interface DiaConvencion {
  value: string
  label: string
  number: number
  dayName: string
  dateTime: string
}

export const DIAS_CONVENCION: readonly DiaConvencion[] = [
  {
    value: 'jueves-24',
    label: 'Jueves 24 de diciembre',
    number: 24,
    dayName: 'Jueves',
    dateTime: '2026-12-24'
  },
  {
    value: 'viernes-25',
    label: 'Viernes 25 de diciembre',
    number: 25,
    dayName: 'Viernes',
    dateTime: '2026-12-25'
  },
  {
    value: 'sabado-26',
    label: 'Sábado 26 de diciembre',
    number: 26,
    dayName: 'Sábado',
    dateTime: '2026-12-26'
  },
  {
    value: 'domingo-27',
    label: 'Domingo 27 de diciembre',
    number: 27,
    dayName: 'Domingo',
    dateTime: '2026-12-27'
  }
] as const

export const IDS_DIAS = [
  'jueves-24',
  'viernes-25',
  'sabado-26',
  'domingo-27'
] as const

export function diaConvencion(value: string): DiaConvencion | undefined {
  return DIAS_CONVENCION.find((dia) => dia.value === value)
}

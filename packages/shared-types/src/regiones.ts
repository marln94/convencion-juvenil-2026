export interface Region {
  id: string
  etiqueta: string
}

export const REGIONES: readonly Region[] = [
  { id: '1', etiqueta: 'Región 1 - Francisco Morazán 1' },
  { id: '2', etiqueta: 'Región 2 - El Paraíso' },
  { id: '3', etiqueta: 'Región 3 - Choluteca' },
  { id: '4', etiqueta: 'Región 4 - Ocotepeque 1' },
  { id: '5', etiqueta: 'Región 5 - Atlántida' },
  { id: '6', etiqueta: 'Región 6 - Olancho' },
  { id: '7', etiqueta: 'Región 7 - Trojes' },
  { id: '8', etiqueta: 'Región 8 - Danlí 1' },
  { id: '9', etiqueta: 'Región 9 - Ocotepeque 2' },
  { id: '10', etiqueta: 'Región 10 - Francisco Morazán 2' },
  { id: '11', etiqueta: 'Región 11 - Lempira' },
  { id: '12', etiqueta: 'Región 12 - Cortés' },
  { id: '13', etiqueta: 'Región 13 - Danlí 2' }
] as const

export const IDS_REGIONES = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13'
] as const

export const OPCIONES_REGIONES: readonly [string, string][] = REGIONES.map((region) => [
  region.id,
  region.etiqueta
])

export function etiquetaRegion(id: string): string {
  return REGIONES.find((region) => region.id === id)?.etiqueta ?? `Región ${id}`
}

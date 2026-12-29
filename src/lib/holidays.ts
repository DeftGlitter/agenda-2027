export interface Holiday {
  date: string
  name: string
  /** Falso cuando no es festivo laboral en todas las comunidades. */
  common: boolean
  note?: string
}

/** Resolución de 8 de octubre de 2026, de la Dirección General de Trabajo (BOE, 13-10-2026). */
export const HOLIDAYS: Holiday[] = [
  { date: '2027-01-01', name: 'Año Nuevo', common: true },
  { date: '2027-01-06', name: 'Reyes Magos', common: true },
  { date: '2027-03-25', name: 'Jueves Santo', common: false, note: 'Según comunidad autónoma' },
  { date: '2027-03-26', name: 'Viernes Santo', common: true },
  { date: '2027-05-01', name: 'Fiesta del Trabajo', common: true },
  { date: '2027-08-15', name: 'Asunción de la Virgen', common: false, note: 'Cae en domingo; varias comunidades la pasan al lunes 16' },
  { date: '2027-10-12', name: 'Fiesta Nacional', common: true },
  { date: '2027-11-01', name: 'Todos los Santos', common: true },
  { date: '2027-12-06', name: 'Día de la Constitución', common: true },
  { date: '2027-12-08', name: 'Inmaculada Concepción', common: true },
  { date: '2027-12-25', name: 'Navidad', common: true },
]

export const holidayOn = (iso: string) => HOLIDAYS.find((h) => h.date === iso)

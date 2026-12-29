/**
 * Utilidades de calendario. Se opera siempre en UTC sobre fechas ISO, de modo que
 * ni la zona horaria ni los cambios de hora pueden desplazar un día.
 */
export const YEAR = 2027
export const FIRST_DAY = `${YEAR}-01-01`
export const LAST_DAY = `${YEAR}-12-31`

const MS_DAY = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`)
const toISO = (d: Date) => d.toISOString().slice(0, 10)

export const isDate = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(+toDate(v)) && toISO(toDate(v)) === v
export const inYear = (iso: string) => iso >= FIRST_DAY && iso <= LAST_DAY
export const clamp = (iso: string, min: string, max: string) => (iso < min ? min : iso > max ? max : iso)

export const addDays = (iso: string, n: number) => toISO(new Date(+toDate(iso) + n * MS_DAY))
/** 0 = lunes … 6 = domingo */
export const weekday = (iso: string) => (toDate(iso).getUTCDay() + 6) % 7
export const mondayOf = (iso: string) => addDays(iso, -weekday(iso))
export const weekDays = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i))

export const FIRST_WEEK = mondayOf(FIRST_DAY)
export const LAST_WEEK = mondayOf(LAST_DAY)

export const monthKey = (m: number) => `${YEAR}-${pad(m)}`
export const MONTH_KEYS = Array.from({ length: 12 }, (_, i) => monthKey(i + 1))
export const monthDays = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return Array.from({ length: count }, (_, i) => `${key}-${pad(i + 1)}`)
}
/** Días del mes agrupados en semanas de lunes a domingo; null = hueco de otro mes. */
export const monthGrid = (key: string): (string | null)[][] => {
  const days = monthDays(key)
  const cells: (string | null)[] = [...Array<null>(weekday(days[0])).fill(null), ...days]
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}

/** Número de semana ISO 8601 (la que contiene el jueves). */
export const isoWeek = (iso: string) => {
  const thursday = addDays(mondayOf(iso), 3)
  const jan1 = `${thursday.slice(0, 4)}-01-01`
  return Math.floor((+toDate(thursday) - +toDate(jan1)) / MS_DAY / 7) + 1
}

/** Hoy según el reloj local del usuario. */
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
/** Día en el que abrir la agenda; antes de 2027, la primera semana completa del año. */
export const startDay = () => (today() < FIRST_DAY ? `${YEAR}-01-04` : clamp(today(), FIRST_DAY, LAST_DAY))

const formatter = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('es-ES', { ...o, timeZone: 'UTC' })
  return (iso: string) => f.format(toDate(iso))
}
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const fmtLong = formatter({ weekday: 'long', day: 'numeric', month: 'long' })
export const fmtDay = formatter({ day: 'numeric', month: 'long' })
export const fmtShort = formatter({ day: 'numeric', month: 'short' })
const monthFmt = formatter({ month: 'long' })
export const monthName = (key: string) => capital(monthFmt(`${key.slice(0, 7)}-01`))
export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export const WD_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const WD_MIN = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export const weekLabel = (monday: string) => {
  const end = addDays(monday, 6)
  return monday.slice(0, 7) === end.slice(0, 7)
    ? `${Number(monday.slice(8))} – ${fmtDay(end)}`
    : `${fmtDay(monday)} – ${fmtDay(end)}`
}

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
export const fromMin = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
export const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

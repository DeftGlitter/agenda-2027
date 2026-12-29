import type { Category } from '../types'
import { CATEGORIES } from './data'
import { addDays, fromMin, inYear, isDate, startDay, weekday, YEAR } from './dates'

export interface Quick { title: string; date: string; start: string; end: string; category: Category; dated: boolean }

const DAYS = ['lunes', 'martes', 'mi[eé]rcoles', 'jueves', 'viernes', 's[aá]bado', 'domingo']
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'sept?iembre', 'octubre', 'noviembre', 'diciembre']
const pad = (n: number) => String(n).padStart(2, '0')

export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * Entiende frases como «Cena con Ana el viernes a las 21:00», «Dentista 12 de marzo de 16 a 17»
 * o «Reunión mañana 9:30 #trabajo». Devuelve null si no queda título o la fecha no es de 2027.
 */
export function parseQuick(input: string): Quick | null {
  let text = ` ${input.trim()} `
  let date = ''
  let start = ''
  let end = ''
  let category: Category = 'personal'
  /** Busca un patrón, lo quita del texto si `use` lo acepta y devuelve si lo hizo. */
  const take = (re: RegExp, use: (m: RegExpMatchArray) => boolean) => {
    const m = text.match(re)
    if (!m || !use(m)) return false
    text = text.replace(m[0], ' ')
    return true
  }

  take(/\s#([\p{L}]+)/u, (m) => {
    const c = CATEGORIES.find((x) => plain(x.name) === plain(m[1]))
    if (c) category = c.id
    return !!c
  })

  // Fechas
  const base = startDay()
  const month = new RegExp(`\\s(?:el\\s+)?(\\d{1,2})\\s+de\\s+(${MONTHS.join('|')})(?:\\s+de\\s+${YEAR})?(?=\\s)`, 'i')
  const setDate = (d: number, m: number) => {
    const iso = `${YEAR}-${pad(m)}-${pad(d)}`
    if (isDate(iso)) date = iso
    return isDate(iso)
  }
  if (!take(month, (m) => setDate(Number(m[1]), MONTHS.findIndex((x) => new RegExp(`^${x}$`, 'i').test(m[2])) + 1)) &&
      !take(/\s(?:el\s+)?(\d{1,2})\/(\d{1,2})(?:\/(?:20)?27)?(?=\s)/, (m) => setDate(Number(m[1]), Number(m[2]))) &&
      !take(/\spasado\s+mañana(?=\s)/i, () => !!(date = addDays(base, 2))) &&
      !take(/(?<!\sla)\smañana(?=\s)/i, () => !!(date = addDays(base, 1))) &&
      !take(/\shoy(?=\s)/i, () => !!(date = base)))
    DAYS.some((name, i) =>
      take(new RegExp(`\\s(?:(?:el|este|pr[oó]ximo)\\s+)*${name}(?=\\s)`, 'i'), () => !!(date = addDays(base, (i - weekday(base) + 7) % 7))))

  // Horas
  const time = (h: string, m: string | undefined, half?: string) => {
    let hour = Number(h)
    if (/tarde|noche/i.test(half ?? '') && hour < 12) hour += 12
    const total = hour * 60 + Number(m ?? 0)
    return hour < 24 && Number(m ?? 0) < 60 ? total : -1
  }
  const set = (a: number, b?: number) => {
    if (a < 0 || (b !== undefined && b <= a)) return false
    start = fromMin(a)
    end = fromMin(b ?? Math.min(a + 60, 1439))
    return true
  }
  const T = '(\\d{1,2})(?:[:.](\\d{2}))?'
  const HALF = '(?:\\s+de\\s+la\\s+(mañana|tarde|noche))?'
  if (!take(new RegExp(`\\sde\\s+${T}\\s+a\\s+${T}h?${HALF}(?=\\s)`, 'i'), (m) => set(time(m[1], m[2], m[5]), time(m[3], m[4], m[5]))) &&
      !take(/\s(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})(?=\s)/, (m) => set(time(m[1], m[2]), time(m[3], m[4]))) &&
      !take(new RegExp(`\\sa\\s+las?\\s+${T}h?${HALF}(?=\\s)`, 'i'), (m) => set(time(m[1], m[2], m[3]))))
    take(new RegExp(`\\s(\\d{1,2})(?:[:.](\\d{2})h?|h)${HALF}(?=\\s)`, 'i'), (m) => set(time(m[1], m[2], m[3])))

  const title = text.replace(/\s+/g, ' ').trim().replace(/[,;]$/, '')
  const dated = !!(date || start)
  date ||= base
  return title && inYear(date) ? { title: title[0].toUpperCase() + title.slice(1), date, start, end, category, dated } : null
}

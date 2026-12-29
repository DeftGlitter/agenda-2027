import type { CheckItem, State } from '../types'
import { CATEGORIES, emptyMonth, emptyState, emptyWeek, MAX_GOALS, MAX_HABITS, MAX_STICKERS, PRIORITIES, uid } from './data'
import { FIRST_WEEK, inYear, isDate, isTime, LAST_WEEK, mondayOf, MONTH_KEYS, today } from './dates'
import { MAX_METRICS } from './wellbeing'
import { buildDemo, demoMonday } from './demo'

export const KEY = 'agenda2027.data'
/** Última versión confirmada por la nube. Sirve para saber qué cambió aquí desde entonces. */
export const SYNC_KEY = 'agenda2027.sync'

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {})
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : [])
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const num = (v: unknown, max = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(0, v)) : 0)
const oneOf = <T extends string>(v: unknown, options: { id: T }[], fallback: T) =>
  options.find((o) => o.id === v)?.id ?? fallback

/**
 * Reconstruye un estado válido a partir de datos externos (localStorage o una copia importada).
 * Lo que falte se completa y lo que no encaje se descarta, para que la interfaz nunca reciba basura.
 */
export function normalize(raw: unknown): State {
  const r = obj(raw)
  const s = emptyState()
  const seen = new Set<string>()
  const id = (v: unknown) => {
    const value = str(v) && !seen.has(str(v)) ? str(v) : uid()
    seen.add(value)
    return value
  }
  const checks = (v: unknown): CheckItem[] =>
    list(v).map((x) => ({ id: id(x.id), text: str(x.text), done: x.done === true }))
  const validWeek = (w: unknown): w is string => isDate(w) && mondayOf(w) === w && w >= FIRST_WEEK && w <= LAST_WEEK

  s.demoAnchor = validWeek(r.demoAnchor) ? r.demoAnchor : null
  s.goals = list(r.goals).slice(0, MAX_GOALS * 4).map((g) => ({ id: id(g.id), title: str(g.title), progress: Math.round(num(g.progress, 100)), current: num(g.current), target: num(g.target), unit: str(g.unit) }))
  for (const e of list(r.events)) {
    if (!isDate(e.date) || !inYear(e.date) || !str(e.title)) continue
    const start = isTime(e.start) ? e.start : ''
    const end = start && isTime(e.end) && e.end > start ? e.end : ''
    s.events.push({ id: id(e.id), title: str(e.title), date: e.date, start, end, category: oneOf(e.category, CATEGORIES, 'personal'), notes: str(e.notes) })
  }
  for (const d of list(r.days))
    if (isDate(d.date) && inYear(d.date) && str(d.name))
      s.days.push({ id: id(d.id), name: str(d.name), date: d.date, kind: d.kind === 'cumple' ? 'cumple' : 'local' })
  for (const t of list(r.tasks))
    if (validWeek(t.week) && str(t.title))
      s.tasks.push({
        id: id(t.id), title: str(t.title), priority: oneOf(t.priority, PRIORITIES, 'media'), done: t.done === true,
        week: t.week, day: isDate(t.day) && mondayOf(t.day) === t.week ? t.day : '',
      })
  const log = obj(r.habitLog)
  for (const h of list(r.habits).slice(0, MAX_HABITS * 4)) {
    const habit = { id: id(h.id), name: str(h.name) }
    const dates = log[str(h.id)]
    s.habits.push(habit)
    s.habitLog[habit.id] = Array.isArray(dates) ? [...new Set(dates.filter((d) => isDate(d) && inYear(d)))] : []
  }
  for (const [key, value] of Object.entries(obj(r.weeks))) {
    if (!validWeek(key)) continue
    const w = obj(value)
    const review = obj(w.review)
    const base = emptyWeek()
    const top = list(w.top)
    const menu = Array.isArray(w.menu) ? w.menu : []
    const steps = Array.isArray(review.steps) ? review.steps : []
    s.weeks[key] = {
      top: base.top.map((_, i) => ({ text: str(top[i]?.text), done: top[i]?.done === true })),
      menu: base.menu.map((_, i) => str(menu[i])),
      shopping: checks(w.shopping),
      review: { worked: str(review.worked), adjust: str(review.adjust), steps: base.review.steps.map((_, i) => steps[i] === true) },
    }
  }
  for (const [key, value] of Object.entries(obj(r.months))) {
    if (!MONTH_KEYS.includes(key)) continue
    const m = obj(value)
    const b = obj(m.budget)
    const bal = obj(m.balance)
    s.months[key] = {
      ...emptyMonth(),
      projects: checks(m.projects),
      budget: {
        income: num(b.income), goal: num(b.goal), saved: num(b.saved),
        expenses: list(b.expenses).map((x) => ({ id: id(x.id), name: str(x.name), planned: num(x.planned), spent: num(x.spent) })),
      },
      balance: { highlight: str(bal.highlight), lesson: str(bal.lesson), focus: str(bal.focus), rating: Math.round(num(bal.rating, 5)) },
    }
  }
  s.pending = list(r.pending).filter((x) => str(x.text)).map((x) => ({ id: id(x.id), text: str(x.text), done: x.done === true, priority: oneOf(x.priority, PRIORITIES, 'media') }))
  s.dreams = list(r.dreams).filter((d) => !str(d.id).startsWith('demo-'))
  for (const [d, v] of Object.entries(obj(r.stickers)))
    if (isDate(d) && inYear(d) && Array.isArray(v)) {
      const own = v.filter((x) => typeof x === 'string' && x).map((x: string) => x.slice(0, 16)).slice(0, MAX_STICKERS)
      if (own.length) s.stickers[d] = own
    }
  // Las agendas anteriores a esta función empiezan con los datos por defecto.
  if (Array.isArray(r.metrics))
    s.metrics = list(r.metrics).slice(0, MAX_METRICS * 4).filter((m) => str(m.name)).map((m) => ({
      id: id(m.id), name: str(m.name), emoji: str(m.emoji).slice(0, 16), kind: m.kind === 'cantidad' ? 'cantidad' : 'escala', unit: str(m.unit),
      better: m.better === 'bajo' ? 'bajo' : m.better === 'neutro' ? 'neutro' : 'alto',
    }))
  const values = obj(r.metricLog)
  for (const m of s.metrics) {
    const own = Object.entries(obj(values[m.id])).filter(([d, v]) => isDate(d) && inYear(d) && typeof v === 'number' && isFinite(v))
    if (own.length) s.metricLog[m.id] = Object.fromEntries(own.map(([d, v]) => [d, m.kind === 'escala' ? Math.min(5, Math.max(1, Math.round(v as number))) : num(v)]))
  }
  s.demoExtras = r.demoExtras === true && s.demoAnchor !== null
  s.notes = list(r.notes).filter((n) => str(n.text)).map((n) => ({ id: id(n.id), text: str(n.text), createdAt: str(n.createdAt) }))
  return s
}

export function load(): State {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
    if (raw) return normalize(JSON.parse(raw))
  } catch {
    // Datos ilegibles: se apartan en otra clave en vez de sobrescribirlos.
    try {
      if (raw) localStorage.setItem(`${KEY}.dañado`, raw)
    } catch { /* sin acceso a localStorage */ }
  }
  // Sin agenda local, la referencia de la nube no vale: haría pasar lo que falta por borrado.
  try { localStorage.removeItem(SYNC_KEY) } catch { /* sin acceso a localStorage */ }
  return buildDemo(demoMonday())
}

export function save(s: State): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}

export function exportBackup(s: State) {
  const blob = new Blob([JSON.stringify({ app: 'agenda-2027', ...s }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `agenda-2027-copia-${today()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Lee una copia. Lanza un error con un mensaje para el usuario si el archivo no sirve. */
export async function readBackup(file: File): Promise<State> {
  let raw: unknown
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw new Error('El archivo no es un JSON válido. Elige una copia exportada desde Agenda 2027.')
  }
  const r = obj(raw)
  if (r.version !== 1 || !Array.isArray(r.events) || !Array.isArray(r.tasks))
    throw new Error('El archivo no es una copia de Agenda 2027. Elige uno exportado desde esta aplicación.')
  return normalize(raw)
}

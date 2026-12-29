import type { State } from '../types'
import { emptyMonth, emptyState, emptyWeek, monthOf, weekOf } from './data'
import { normalize } from './storage'

/**
 * La agenda como piezas sueltas: documento → clave → JSON. Sincronizar pieza a pieza permite
 * que dos dispositivos cambien cosas distintas a la vez sin pisarse.
 */
export type Flat = Record<string, Record<string, string>>
export type Changes = Record<string, Record<string, string | null>>

/** Documento con los datos de salud; solo se incluye si la persona lo ha pedido. */
export const HEALTH = 'bienestar'
const ORDER = '~orden'
type Item = { id: string }

/** JSON con las claves ordenadas: el mismo contenido da siempre el mismo texto. */
const stable = (value: unknown) => JSON.stringify(value, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)

export function flatten(state: State, health: boolean): Flat {
  // Normalizar antes evita diferencias falsas entre lo que hay en pantalla y lo que vuelve de la nube.
  const s = normalize(state)
  const out: Flat = {}
  const put = (doc: string, key: string, value: unknown) => { (out[doc] ??= {})[key] = stable(value) }
  /** Solo se guarda lo que difiere del valor vacío: borrar un texto equivale a quitar su pieza. */
  const text = (doc: string, key: string, value: unknown, empty: unknown) => {
    if (JSON.stringify(value) !== JSON.stringify(empty)) put(doc, key, value)
  }
  const list = (doc: string, prefix: string, items: Item[], ordered = true) => {
    for (const x of items) put(doc, prefix + x.id, x)
    if (ordered && items.length > 1) put(doc, prefix + ORDER, items.map((x) => x.id))
  }
  list('metas', '', s.goals)
  list('eventos', '', s.events, false)
  list('fechas', '', s.days, false)
  list('tareas', '', s.tasks, false)
  list('habitos', '', s.habits)
  list('notas', '', s.notes)
  list('pendientes', '', s.pending)
  for (const h of s.habits) for (const d of s.habitLog[h.id] ?? []) put('marcas', `${h.id}/${d}`, 1)
  for (const [d, v] of Object.entries(s.stickers)) put('pegatinas', d, v)
  const week = emptyWeek()
  for (const [k, w] of Object.entries(s.weeks)) {
    text('semanas', `${k}/top`, w.top, week.top)
    w.menu.forEach((m, i) => text('semanas', `${k}/menu/${i}`, m, ''))
    list('semanas', `${k}/compra/`, w.shopping)
    for (const f of ['worked', 'adjust', 'steps'] as const) text('semanas', `${k}/revision/${f}`, w.review[f], week.review[f])
  }
  const month = emptyMonth()
  for (const [k, m] of Object.entries(s.months)) {
    list('meses', `${k}/proyectos/`, m.projects)
    list('meses', `${k}/gastos/`, m.budget.expenses)
    for (const f of ['income', 'goal', 'saved'] as const) text('meses', `${k}/presupuesto/${f}`, m.budget[f], 0)
    for (const f of ['highlight', 'lesson', 'focus', 'rating'] as const) text('meses', `${k}/balance/${f}`, m.balance[f], month.balance[f])
  }
  text('ajustes', 'demoAnchor', s.demoAnchor, null)
  text('ajustes', 'demoExtras', s.demoExtras, false)
  if (health) {
    list(HEALTH, 'dato/', s.metrics)
    for (const m of s.metrics) for (const [d, v] of Object.entries(s.metricLog[m.id] ?? {})) put(HEALTH, `valor/${m.id}/${d}`, v)
  }
  return out
}

/** Reconstruye la agenda. Lo que no se sincroniza se toma de `local`. */
export function unflatten(flat: Flat, local: State, health: boolean): State {
  const s = emptyState() as State & Record<string, unknown>
  const parsed = (doc: string) => Object.entries(flat[doc] ?? {}).flatMap(([k, v]) => {
    try { return [[k, JSON.parse(v)] as [string, unknown]] } catch { return [] }
  })
  const list = <T extends Item>(doc: string, prefix = ''): T[] => {
    const own = parsed(doc).filter(([k]) => k.startsWith(prefix))
    const order = (own.find(([k]) => k === prefix + ORDER)?.[1] ?? []) as string[]
    const at = (id: string) => { const i = Array.isArray(order) ? order.indexOf(id) : -1; return i < 0 ? Infinity : i }
    return own.filter(([k, v]) => k !== prefix + ORDER && v && typeof v === 'object').map(([, v]) => v as T)
      .sort((a, b) => (at(a.id) === at(b.id) ? String(a.id).localeCompare(String(b.id)) : at(a.id) - at(b.id)))
  }
  s.goals = list('metas')
  s.events = list('eventos')
  s.days = list('fechas')
  s.tasks = list('tareas')
  s.habits = list('habitos')
  s.notes = list('notas')
  s.pending = list('pendientes')
  for (const [k] of parsed('marcas')) {
    const [id, d] = k.split('/')
    ;(s.habitLog[id] ??= []).push(d)
  }
  for (const id in s.habitLog) s.habitLog[id].sort()
  for (const [d, v] of parsed('pegatinas')) s.stickers[d] = v as string[]
  for (const [k, v] of parsed('semanas')) {
    const [key, part, field] = k.split('/')
    const w = weekOf(s, key)
    if (part === 'top') w.top = v as typeof w.top
    else if (part === 'menu') w.menu[Number(field)] = v as string
    else if (part === 'revision') Object.assign(w.review, { [field]: v })
  }
  for (const key in s.weeks) s.weeks[key].shopping = list('semanas', `${key}/compra/`)
  for (const [k, v] of parsed('meses')) {
    const [key, part, field] = k.split('/')
    const m = monthOf(s, key)
    if (part === 'presupuesto') Object.assign(m.budget, { [field]: v })
    else if (part === 'balance') Object.assign(m.balance, { [field]: v })
  }
  for (const key in s.months) {
    s.months[key].projects = list('meses', `${key}/proyectos/`)
    s.months[key].budget.expenses = list('meses', `${key}/gastos/`)
  }
  for (const [k, v] of parsed('ajustes')) if (k === 'demoAnchor' || k === 'demoExtras') s[k] = v as never
  if (health) {
    s.metrics = list(HEALTH, 'dato/')
    s.metricLog = {}
    for (const [k, v] of parsed(HEALTH)) {
      const [kind, id, d] = k.split('/')
      if (kind === 'valor') (s.metricLog[id] ??= {})[d] = v as number
    }
  } else {
    s.metrics = local.metrics
    s.metricLog = local.metricLog
  }
  s.dreams = local.dreams
  return normalize(s)
}

/** Qué hay que cambiar en `from` para llegar a `to`; null significa quitar. */
export function diff(from: Flat, to: Flat): Changes {
  const out: Changes = {}
  for (const doc of new Set([...Object.keys(from), ...Object.keys(to)])) {
    const [a, b] = [from[doc] ?? {}, to[doc] ?? {}]
    for (const k in b) if (a[k] !== b[k]) (out[doc] ??= {})[k] = b[k]
    for (const k in a) if (!(k in b)) (out[doc] ??= {})[k] = null
  }
  return out
}
export function apply(flat: Flat, changes: Changes): Flat {
  const out: Flat = { ...flat }
  for (const [doc, keys] of Object.entries(changes)) {
    out[doc] = { ...out[doc] }
    for (const [k, v] of Object.entries(keys)) if (v === null) delete out[doc][k]; else out[doc][k] = v
  }
  return out
}
export const isEmpty = (c: Changes | Flat) => Object.values(c).every((k) => !Object.keys(k).length)

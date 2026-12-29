import type { Metric, State } from '../types'
import { WEEKDAYS, weekday } from './dates'

export const DEFAULT_METRICS: Metric[] = [
  { id: 'animo', name: 'Ánimo', emoji: '😊', kind: 'escala', unit: '', better: 'alto' },
  { id: 'salud', name: 'Salud', emoji: '❤️', kind: 'escala', unit: '', better: 'alto' },
  { id: 'ansiedad', name: 'Ansiedad', emoji: '🌀', kind: 'escala', unit: '', better: 'bajo' },
  { id: 'ejercicio', name: 'Ejercicio', emoji: '🏃', kind: 'cantidad', unit: 'min', better: 'alto' },
  { id: 'dormir', name: 'Horas de sueño', emoji: '😴', kind: 'cantidad', unit: 'h', better: 'alto' },
]
export const MAX_METRICS = 12

const nf = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })
export const fmtValue = (m: Metric, v: number) => `${nf.format(v)}${m.kind === 'cantidad' && m.unit ? ` ${m.unit}` : ''}`
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const variance = (v: number[]) => { const m = mean(v); return v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1) }
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2 }

export interface Summary {
  metric: Metric
  n: number
  mean: number
  /** Cambio relevante respecto al periodo anterior o a la primera mitad de este. */
  trend: { from: number; to: number; up: boolean; tone: 'good' | 'bad' | 'flat'; against: 'anterior' | 'mitad' } | null
}

/** Media y tendencia de un dato. Solo se habla de cambio si hay datos suficientes y la diferencia se nota. */
export function summarize(state: State, metric: Metric, days: string[], previous: string[]): Summary {
  const log = state.metricLog[metric.id] ?? {}
  const pick = (list: string[]) => list.filter((d) => d in log).map((d) => log[d])
  const now = pick(days)
  const before = pick(previous)
  const avg = now.length ? mean(now) : 0
  let trend: Summary['trend'] = null
  let from = 0
  let to = 0
  let against: 'anterior' | 'mitad' | null = null
  if (now.length >= 5 && before.length >= 5) [from, to, against] = [mean(before), avg, 'anterior']
  else if (now.length >= 8) {
    const cut = now.length >> 1
    ;[from, to, against] = [mean(now.slice(0, cut)), mean(now.slice(-cut)), 'mitad']
  }
  if (against) {
    const diff = to - from
    // El cambio tiene que notarse y, además, destacar sobre la variación habitual de un día a otro.
    const enough = Math.abs(diff) >= (metric.kind === 'escala' ? 0.35 : Math.max(0.1 * Math.abs(from), 0.1)) && Math.abs(diff) >= 0.5 * Math.sqrt(variance(now))
    const up = diff > 0
    if (enough) trend = { from, to, up, against, tone: metric.better === 'neutro' ? 'flat' : up === (metric.better === 'alto') ? 'good' : 'bad' }
  }
  return { metric, n: now.length, mean: avg, trend }
}

export interface Relation { id: string; emoji: string; text: string; detail: string; strength: number; good: boolean }

/**
 * Busca con qué coincide cada valoración: compara su media en los días con y sin un hábito,
 * o con mucho y poco de otro dato. Exige al menos 4 días por grupo y una diferencia clara
 * (d de Cohen ≥ 0,6), para no presentar el azar como un patrón.
 */
export function relations(state: State, days: string[]): Relation[] {
  const out: Relation[] = []
  const seen = new Set<string>()
  // Un día sin marcar solo cuenta como «no cumplido» si por entonces ya se registraban hábitos.
  const marks = Object.values(state.habitLog).flat().sort()
  const tracked = (d: string) => marks.length > 0 && d >= marks[0] && d <= marks[marks.length - 1]
  const drivers = [
    ...state.habits.map((h) => {
      const log = new Set(state.habitLog[h.id])
      return { id: h.id, emoji: '✅', label: `Los días que cumples «${h.name}»`, split: (list: string[]) => [list.filter((d) => log.has(d)), list.filter((d) => !log.has(d) && tracked(d))] }
    }),
    ...[...state.metrics].sort((a, b) => Number(a.kind === 'escala') - Number(b.kind === 'escala')).map((m) => {
      const log = state.metricLog[m.id] ?? {}
      const cut = median(days.filter((d) => d in log).map((d) => log[d])) || 0
      return {
        id: m.id, emoji: m.emoji || '📈',
        label: m.kind === 'escala' ? `Los días con «${m.name}» por encima de ${nf.format(cut)}` : cut === 0 ? `Los días con algo de «${m.name}»` : `Los días con más de ${fmtValue(m, cut)} de «${m.name}»`,
        split: (list: string[]) => { const l = list.filter((d) => d in log); return [l.filter((d) => log[d] > cut), l.filter((d) => log[d] <= cut)] },
      }
    }),
  ]
  for (const target of state.metrics.filter((m) => m.kind === 'escala' && m.better !== 'neutro')) {
    const log = state.metricLog[target.id] ?? {}
    const known = days.filter((d) => d in log)
    for (const driver of drivers) {
      const key = [driver.id, target.id].sort().join()
      if (driver.id === target.id || seen.has(key)) continue
      const [a, b] = driver.split(known).map((l) => l.map((d) => log[d]))
      if (a.length < 4 || b.length < 4) continue
      const [ma, mb] = [mean(a), mean(b)]
      const sd = Math.sqrt((variance(a) + variance(b)) / 2) || 0.5
      const strength = Math.abs(ma - mb) / sd
      if (strength < 0.6 || Math.abs(ma - mb) < 0.4) continue
      seen.add(key)
      out.push({
        id: key, emoji: driver.emoji, strength, good: ma > mb === (target.better === 'alto'),
        text: `${driver.label}, tu media de «${target.name}» es ${nf.format(ma)}. El resto de días, ${nf.format(mb)}.`,
        detail: `${a.length} días frente a ${b.length}`,
      })
    }
  }
  return out.sort((a, b) => b.strength - a.strength).slice(0, 5)
}

/** Día de la semana que más se aparta de la media, si se repite al menos tres semanas. */
export function weekdayPattern(state: State, metric: Metric, days: string[]): string | null {
  const log = state.metricLog[metric.id] ?? {}
  const known = days.filter((d) => d in log)
  if (metric.kind !== 'escala' || known.length < 14) return null
  const all = mean(known.map((d) => log[d]))
  const best = WEEKDAYS.map((name, i) => ({ name, values: known.filter((d) => weekday(d) === i).map((d) => log[d]) }))
    .filter((x) => x.values.length >= 3).map((x) => ({ name: x.name, diff: mean(x.values) - all }))
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))[0]
  if (!best || Math.abs(best.diff) < 0.7) return null
  const plural = /s$/.test(best.name) ? best.name.toLowerCase() : `${best.name.toLowerCase()}s`
  return `Los ${plural}, «${metric.name}» suele estar más ${best.diff > 0 ? 'alto' : 'bajo'}: ${nf.format(all + best.diff)} frente a ${nf.format(all)} de media.`
}

/** Datos que llevan varios días en zona difícil, para sugerir apoyo. */
export function strained(state: State, until: string): Metric[] {
  return state.metrics.filter((m) => {
    if (m.kind !== 'escala' || m.better === 'neutro') return false
    const last = Object.entries(state.metricLog[m.id] ?? {}).filter(([d]) => d <= until).sort(([a], [b]) => a.localeCompare(b)).slice(-7).map(([, v]) => v)
    return last.length >= 5 && (m.better === 'bajo' ? mean(last) >= 4 : mean(last) <= 2)
  })
}

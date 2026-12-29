import type { Goal, State } from '../types'
import { MONTH_KEYS, monthDays } from './dates'

export interface Score { done: number; total: number; pct: number }

/** Cumplimiento de cada día de 2027: hábitos marcados más tareas de ese día hechas. */
export function yearScores(state: State): Map<string, Score> {
  const out = new Map<string, Score>()
  for (const m of MONTH_KEYS) for (const d of monthDays(m)) out.set(d, { done: 0, total: state.habits.length, pct: 0 })
  for (const h of state.habits) for (const d of state.habitLog[h.id] ?? []) { const s = out.get(d); if (s) s.done++ }
  for (const t of state.tasks) {
    const s = out.get(t.day)
    if (!s) continue
    s.total++
    if (t.done) s.done++
  }
  for (const s of out.values()) s.pct = s.total ? Math.round((s.done / s.total) * 100) : 0
  return out
}

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: true })
/** «11 de 20», «3.000 de 6.000 €» o «25 %» si la meta se mide en porcentaje. */
export const goalLabel = (g: Goal) =>
  g.target ? `${number.format(g.current)} de ${number.format(g.target)}${g.unit ? ` ${g.unit}` : ''}` : `${g.progress} %`

/** Actualiza el avance manteniendo de acuerdo la cantidad y el porcentaje. */
export function setGoalValue(g: Goal, value: number) {
  if (g.target) {
    g.current = value
    g.progress = Math.min(100, Math.round((value / g.target) * 100))
  } else g.progress = value
}
/** Salto del control: fino en metas pequeñas y redondo en las grandes (50 en 6.000). */
export const goalStep = (g: Goal) => {
  if (!g.target) return 5
  const step = g.target <= 100 ? 1 : 10 ** (Math.floor(Math.log10(g.target)) - 2) * 5
  return Number.isInteger(g.target / step) && Number.isInteger(g.current / step) ? step : g.target % 1 || g.current % 1 ? 0.01 : 1
}

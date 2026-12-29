import type { Category, DreamArea, MonthData, Priority, State, WeekData } from '../types'
import { DEFAULT_METRICS } from './wellbeing'

export const CATEGORIES: { id: Category; name: string }[] = [
  { id: 'trabajo', name: 'Trabajo' },
  { id: 'personal', name: 'Personal' },
  { id: 'salud', name: 'Salud' },
  { id: 'familia', name: 'Familia' },
]
export const PRIORITIES: { id: Priority; name: string }[] = [
  { id: 'alta', name: 'Alta' },
  { id: 'media', name: 'Media' },
  { id: 'baja', name: 'Baja' },
]
export const AREAS: { id: DreamArea; name: string; color: string }[] = [
  { id: 'viajes', name: 'Viajes', color: '#2f7fb8' },
  { id: 'hogar', name: 'Hogar', color: '#c77a1e' },
  { id: 'relaciones', name: 'Relaciones', color: '#c0406f' },
  { id: 'salud', name: 'Salud', color: '#2c8f67' },
  { id: 'trabajo', name: 'Trabajo', color: '#5662b5' },
  { id: 'dinero', name: 'Dinero', color: '#9a7b18' },
  { id: 'crecer', name: 'Crecer', color: '#8a50b0' },
]
export const MAX_DREAMS = 30
export const MAX_STICKERS = 4
export const MAX_GOALS = 5
export const MAX_HABITS = 15
export const REVIEW_STEPS = 5

export const catVar = (c: Category) => ({ '--c': `var(--cat-${c})` }) as React.CSSProperties

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const emptyWeek = (): WeekData => ({
  top: Array.from({ length: 3 }, () => ({ text: '', done: false })),
  menu: Array<string>(7).fill(''),
  shopping: [],
  review: { worked: '', adjust: '', steps: Array<boolean>(REVIEW_STEPS).fill(false) },
})
export const emptyMonth = (): MonthData => ({
  projects: [],
  budget: { income: 0, goal: 0, saved: 0, expenses: [] },
  balance: { highlight: '', lesson: '', focus: '', rating: 0 },
})
export const emptyState = (): State => ({
  version: 1, demoAnchor: null, goals: [], events: [], days: [], tasks: [],
  habits: [], habitLog: {}, weeks: {}, months: {}, notes: [],
  pending: [], dreams: [], stickers: {}, metrics: DEFAULT_METRICS.map((m) => ({ ...m })), metricLog: {}, demoExtras: false,
})

/** Devuelve la semana o el mes dentro del borrador, creándolo si aún no existe. */
export const weekOf = (s: State, monday: string) => (s.weeks[monday] ??= emptyWeek())
export const monthOf = (s: State, key: string) => (s.months[key] ??= emptyMonth())

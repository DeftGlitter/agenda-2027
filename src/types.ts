export type Category = 'trabajo' | 'personal' | 'salud' | 'familia'
export type Priority = 'alta' | 'media' | 'baja'
export type DayKind = 'local' | 'cumple'

/** Todas las fechas se guardan como texto ISO `AAAA-MM-DD`; las horas como `HH:MM`. */
export interface CalEvent {
  id: string
  title: string
  date: string
  start: string
  end: string
  category: Category
  notes: string
}
export interface CustomDay { id: string; name: string; date: string; kind: DayKind }
/** `progress` es siempre un porcentaje. Si `target` > 0, la meta se mide en cantidad. */
export interface Goal { id: string; title: string; progress: number; current: number; target: number; unit: string }
export interface Task {
  id: string
  title: string
  priority: Priority
  done: boolean
  /** Lunes de la semana a la que pertenece. */
  week: string
  /** Día concreto, o vacío si vale cualquier día de la semana. */
  day: string
}
export interface CheckItem { id: string; text: string; done: boolean }
export interface PendingItem extends CheckItem { priority: Priority }
export interface TopItem { text: string; done: boolean }
export interface Habit { id: string; name: string }
export interface Note { id: string; text: string; createdAt: string }
export interface Review { worked: string; adjust: string; steps: boolean[] }
export interface WeekData { top: TopItem[]; menu: string[]; shopping: CheckItem[]; review: Review }
export interface Expense { id: string; name: string; planned: number; spent: number }
export interface MonthData {
  projects: CheckItem[]
  budget: { income: number; goal: number; saved: number; expenses: Expense[] }
  balance: { highlight: string; lesson: string; focus: string; rating: number }
}
/** Dato de bienestar que se apunta cada día: una valoración de 1 a 5 o una cantidad. */
export interface Metric { id: string; name: string; emoji: string; kind: 'escala' | 'cantidad'; unit: string; better: 'alto' | 'bajo' | 'neutro' }
export type DreamArea = 'viajes' | 'hogar' | 'relaciones' | 'salud' | 'trabajo' | 'dinero' | 'crecer'
/** `image` es una foto reducida, en data URL. */
export interface Dream { id: string; title: string; note: string; emoji: string; image: string; area: DreamArea; done: boolean }
export interface State {
  version: 1
  /** Lunes alrededor del cual se crearon los ejemplos; null cuando ya no hay. */
  demoAnchor: string | null
  goals: Goal[]
  events: CalEvent[]
  days: CustomDay[]
  tasks: Task[]
  habits: Habit[]
  /** Fechas cumplidas por hábito. */
  habitLog: Record<string, string[]>
  weeks: Record<string, WeekData>
  months: Record<string, MonthData>
  notes: Note[]
  /** Cosas pendientes sin fecha. */
  pending: PendingItem[]
  dreams: Dream[]
  /** Pegatinas (emojis) por día. */
  stickers: Record<string, string[]>
  metrics: Metric[]
  metricLog: Record<string, Record<string, number>>
  /** Verdadero si los ejemplos incluyen pegatinas y datos de bienestar. */
  demoExtras: boolean
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { KEY, load, normalize, save } from './lib/storage'
import type { Category, State } from './types'

interface Toast { message: string; undo?: () => void }
interface ConfirmRequest { title: string; body: string; action: string; onConfirm: () => void }
/** `null` abre un evento nuevo; un id, ese evento; `undefined`, solo el resumen del día. */
export interface DayRequest { date: string; eventId?: string | null; start?: string; end?: string; anchor?: Anchor }
/** Rectángulo junto al que se abre la ficha, como en un calendario de escritorio. */
export interface Anchor { left: number; right: number; top: number; height: number }
export type CalendarId = Category | 'festivos' | 'cumple'

interface Store {
  state: State
  saved: boolean
  /** Modifica un borrador del estado. Con `undoMessage` ofrece deshacer el cambio. */
  update: (recipe: (draft: State) => void, undoMessage?: string) => void
  replace: (next: State, message: string) => void
  /** Aplica cambios llegados de otro dispositivo, sin ofrecer deshacerlos. */
  receive: (next: State) => void
  /** Estado más reciente, también fuera del ciclo de React. */
  latest: () => State
  toast: Toast | null
  notify: (message: string) => void
  closeToast: () => void
  confirm: ConfirmRequest | null
  setConfirm: (c: ConfirmRequest | null) => void
  dayRequest: DayRequest | null
  openDay: (d: DayRequest | null) => void
  /** Calendarios ocultos en las vistas; dura lo que dura la sesión. */
  hidden: ReadonlySet<CalendarId>
  toggleCalendar: (id: CalendarId, visible?: boolean) => void
}

const Context = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(load)
  const [saved, setSaved] = useState(true)
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null)
  const [dayRequest, openDay] = useState<DayRequest | null>(null)
  const [hidden, setHidden] = useState<ReadonlySet<CalendarId>>(new Set())
  const toggleCalendar = useCallback((id: CalendarId, visible?: boolean) => setHidden((h) => {
    const next = new Set(h)
    if (visible ?? h.has(id)) next.delete(id)
    else next.add(id)
    return next
  }), [])
  const current = useRef(state)

  useEffect(() => setSaved(save(state)), [state])

  const commit = useCallback((next: State, message?: string) => {
    const previous = current.current
    current.current = next
    setState(next)
    // Deshacer solo vale mientras no haya cambios posteriores que se perderían.
    setToast(message ? { message, undo: () => { current.current = previous; setState(previous); setToast(null) } } : null)
  }, [])

  const update = useCallback((recipe: (d: State) => void, undoMessage?: string) => {
    const draft = structuredClone(current.current)
    recipe(draft)
    commit(draft, undoMessage)
  }, [commit])

  const receive = useCallback((next: State) => {
    current.current = next
    setState(next)
    setToast((t) => (t?.undo ? null : t))
  }, [])
  const notify = useCallback((message: string) => setToast({ message }), [])
  const latest = useCallback(() => current.current, [])

  // Mantiene sincronizadas varias pestañas abiertas.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return
      try {
        const next = normalize(JSON.parse(e.newValue))
        current.current = next
        setState(next)
        setToast(null)
      } catch { /* se ignora un valor ilegible */ }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 7000)
    return () => clearTimeout(t)
  }, [toast])

  const value = useMemo<Store>(() => ({
    state, saved, update, replace: commit, receive, latest, toast,
    notify,
    closeToast: () => setToast(null),
    confirm, setConfirm, dayRequest, openDay, hidden, toggleCalendar,
  }), [hidden, toggleCalendar, receive, latest, notify, notify, state, saved, update, commit, toast, confirm, dayRequest])

  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useStore() {
  const store = useContext(Context)
  if (!store) throw new Error('useStore necesita StoreProvider')
  return store
}

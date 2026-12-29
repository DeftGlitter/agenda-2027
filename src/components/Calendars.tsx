import { Check } from 'lucide-react'
import { CATEGORIES } from '../lib/data'
import { useStore, type CalendarId } from '../store'

const LIST: { id: CalendarId; name: string; color: string }[] = [
  ...CATEGORIES.map((c) => ({ id: c.id, name: c.name, color: `var(--cat-${c.id})` })),
  { id: 'festivos', name: 'Festivos', color: 'var(--day-holiday)' },
  { id: 'cumple', name: 'Cumpleaños', color: 'var(--birthday)' },
]

/** Lista de calendarios de la barra lateral: cada uno se muestra u oculta. */
export function Calendars() {
  const { hidden, toggleCalendar } = useStore()
  return (
    <div role="group" aria-label="Calendarios visibles" className="mt-3 grid grid-cols-[1fr_1.2fr] px-1">
      {LIST.map((c) => {
        const on = !hidden.has(c.id)
        return (
          <button key={c.id} role="checkbox" aria-checked={on} onClick={() => toggleCalendar(c.id)}
            className="flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-left text-[0.8125rem] transition-colors hover:bg-hover">
            <span className="flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] transition-colors" style={{ borderColor: c.color, background: on ? c.color : 'transparent' }}>
              {on && <Check size={10} strokeWidth={4} className="text-side" />}
            </span>
            <span className={`truncate ${on ? '' : 'text-muted'}`}>{c.name}</span>
          </button>
        )
      })}
    </div>
  )
}

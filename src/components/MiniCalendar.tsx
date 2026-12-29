import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { fmtLong, mondayOf, MONTH_KEYS, monthGrid, monthName, startDay, today, WD_MIN } from '../lib/dates'
import { holidayOn } from '../lib/holidays'
import type { Go, Route } from '../lib/route'
import { useStore } from '../store'

/** Mes que acompaña a la vista actual; desde él se salta a cualquier semana. */
export function MiniCalendar({ route, go, onNavigate }: { route: Route; go: Go; onNavigate?: () => void }) {
  const { state } = useStore()
  const weekly = route.view === 'semana' || route.view === 'revision'
  const base = route.view === 'mes' ? route.month : route.view === 'hoy' ? route.day.slice(0, 7) : weekly ? clampMonth(route.week) : startDay().slice(0, 7)
  const daily = route.view === 'hoy'
  const [browse, setBrowse] = useState({ base, month: base })
  const month = browse.base === base ? browse.month : base
  const i = MONTH_KEYS.indexOf(month)
  const move = (n: number) => setBrowse({ base, month: MONTH_KEYS[i + n] })
  const busy = new Set(state.events.map((e) => e.date))
  const now = today()
  return (
    <div className="border-t border-line px-1 pt-4">
      <div className="mb-1 flex items-center">
        <span className="display flex-1 pl-1.5 text-lg">{monthName(month)}</span>
        <button className="icon-btn !size-7" aria-label="Mes anterior en el calendario pequeño" disabled={i === 0} onClick={() => move(-1)}><ChevronLeft size={15} /></button>
        <button className="icon-btn !size-7" aria-label="Mes siguiente en el calendario pequeño" disabled={i === 11} onClick={() => move(1)}><ChevronRight size={15} /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] text-muted" aria-hidden>{WD_MIN.map((d) => <span key={d}>{d}</span>)}</div>
      {monthGrid(month).map((row) => {
        const monday = mondayOf(row.find(Boolean)!)
        return (
          <div key={monday} className={`grid grid-cols-7 rounded-md ${weekly && monday === route.week ? 'bg-hover' : ''}`}>
            {row.map((d, k) => d ? (
              <button key={d} aria-label={`Ir ${daily ? 'al' : 'a la semana del'} ${fmtLong(d)}`} onClick={() => { go(daily ? { day: d } : { view: 'semana', week: monday }); onNavigate?.() }}
                className={`relative flex h-7 items-center justify-center rounded-md text-xs tabular-nums transition-colors hover:bg-hover ${daily && d === route.day ? 'ring-1 ring-gilt' : ''} ${d === now ? 'bg-accent font-semibold !text-on-accent' : holidayOn(d) ? 'font-semibold text-holiday' : k > 4 ? 'text-muted' : ''}`}>
                {Number(d.slice(8))}
                {busy.has(d) && d !== now && <i className="absolute bottom-0.5 size-[3px] rounded-full bg-gilt" />}
              </button>
            ) : <span key={k} />)}
          </div>
        )
      })}
    </div>
  )
}
const clampMonth = (week: string) => (week < MONTH_KEYS[0] ? MONTH_KEYS[0] : week.slice(0, 7))

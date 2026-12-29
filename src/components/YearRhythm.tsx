import { useMemo, useState } from 'react'
import { addDays, FIRST_WEEK, inYear, isoWeek, MONTH_KEYS, monthName, today, weekDays, weekLabel, mondayOf } from '../lib/dates'
import type { Go } from '../lib/route'
import { useStore } from '../store'

const WEEKS = Array.from({ length: 53 }, (_, i) => addDays(FIRST_WEEK, i * 7))
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Carga de cada semana del año (eventos + tareas). Cada barra lleva a su semana. */
export function YearRhythm({ go }: { go: Go }) {
  const { state } = useStore()
  const [hover, setHover] = useState<number | null>(null)
  const data = useMemo(() => {
    const out = new Map(WEEKS.map((w) => [w, { events: 0, tasks: 0 }]))
    for (const e of state.events) { const x = out.get(mondayOf(e.date)); if (x) x.events++ }
    for (const t of state.tasks) { const x = out.get(t.week); if (x) x.tasks++ }
    return WEEKS.map((w) => out.get(w)!)
  }, [state.events, state.tasks])
  const max = Math.max(4, ...data.map((d) => d.events + d.tasks))
  const busiest = data.reduce((best, d, i) => (d.events + d.tasks > data[best].events + data[best].tasks ? i : best), 0)
  const total = data[busiest].events + data[busiest].tasks
  const shown = hover ?? busiest
  const current = WEEKS.indexOf(mondayOf(today()))
  return (
    <section aria-label="Ritmo del año" className="mb-10">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="text-base font-semibold">Ritmo del año</h2>
        <p className="text-muted tabular-nums" aria-live="off">
          {!total && hover === null ? 'Las barras crecerán con tus eventos y tareas' : <>
            {hover === null && 'Semana más llena: '}<span className="font-medium text-ink">{weekLabel(WEEKS[shown])}</span>, {plural(data[shown].events, 'evento', 'eventos')} y {plural(data[shown].tasks, 'tarea', 'tareas')}
          </>}
        </p>
      </div>
      <div className="flex h-24 items-end border-b border-line" onPointerLeave={() => setHover(null)}>
        {data.map((d, i) => {
          const n = d.events + d.tasks
          return (
            <button key={i} aria-label={`Semana ${isoWeek(WEEKS[i])}, ${weekLabel(WEEKS[i])}: ${plural(d.events, 'evento', 'eventos')}, ${plural(d.tasks, 'tarea', 'tareas')}`}
              onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => go({ view: 'semana', week: WEEKS[i] })}
              className="flex h-full min-w-0 flex-1 items-end px-px">
              <span style={{ height: n ? `${Math.max(8, (n / max) * 100)}%` : 3, animationDelay: `${i * 8}ms` }}
                className={`grow w-full rounded-t-[4px] transition-colors ${hover === i ? 'bg-gilt' : !n ? 'bg-line' : i === current ? 'bg-gilt' : 'bg-accent dark-bar'}`} />
            </button>
          )
        })}
      </div>
      <div className="flex pt-1.5 text-xs text-muted" aria-hidden>
        {MONTH_KEYS.map((m) => {
          const weeks = WEEKS.filter((w) => { const d = weekDays(w).find(inYear)!; return d.startsWith(m) }).length
          return <span key={m} style={{ flex: weeks }} className="overflow-hidden"><span className="md:hidden">{monthName(m)[0]}</span><span className="hidden md:inline">{monthName(m).slice(0, 3).toLowerCase()}</span></span>
        })}
      </div>
    </section>
  )
}

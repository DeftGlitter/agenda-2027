import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { addDays, FIRST_WEEK, inYear, mondayOf, startDay, weekDays } from '../lib/dates'
import type { Go, Route } from '../lib/route'

const VIEWS = [['hoy', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['anual', 'Año']] as const

/** Cabecera común de los calendarios: título, selector de vista y paso de página. */
export function CalendarBar({ title, light, sub, route, go, onPrev, onNext, onToday, onAdd }: {
  title: string; light?: string; sub?: ReactNode; route: Route; go: Go
  onPrev?: () => void; onNext?: () => void; onToday: () => void; onAdd: (e: MouseEvent<HTMLElement>) => void
}) {
  /** Al cambiar de vista se conserva la fecha que se estaba mirando. */
  const change = (view: Route['view']) => {
    const base = startDay()
    const days = route.view === 'mes' ? null : weekDays(route.week).filter(inYear)
    const day = route.view === 'anual' ? base
      : days ? (days.includes(base) ? base : days[0])
      : base.startsWith(route.month) ? base : `${route.month}-01`
    const thursday = addDays(route.week, 3)
    go({ view, day, week: view === 'semana' ? mondayOf(day) : route.week,
      month: route.view === 'semana' ? (route.week === FIRST_WEEK ? day : thursday).slice(0, 7) : route.month })
  }
  return (
    <header className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
      <div className="min-w-0 max-lg:w-full">
        <h1 className="text-3xl leading-tight font-bold tracking-tight">{title}{light && <span className="font-normal"> {light}</span>}</h1>
        {sub && <p className="text-muted">{sub}</p>}
      </div>
      <div role="radiogroup" aria-label="Vista del calendario" className="flex rounded-lg bg-hover p-0.5 max-md:hidden">
        {VIEWS.map(([id, name]) => (
          <button key={id} role="radio" aria-checked={route.view === id} onClick={() => change(id)}
            className={`rounded-md px-4 py-1 font-medium transition ${route.view === id ? 'bg-raise shadow-sm' : 'text-muted hover:text-ink'}`}>{name}</button>
        ))}
      </div>
      <div className="flex items-center gap-1 max-md:w-full lg:justify-self-end">
        <button className="icon-btn" aria-label="Anterior" disabled={!onPrev} onClick={onPrev}><ChevronLeft size={18} /></button>
        <button className="btn btn-line !py-1" onClick={onToday}>Hoy</button>
        <button className="icon-btn" aria-label="Siguiente" disabled={!onNext} onClick={onNext}><ChevronRight size={18} /></button>
        <button className="btn btn-main ml-2 max-md:ml-auto !px-2.5" aria-label="Añadir evento" onClick={onAdd}><Plus size={17} /></button>
      </div>
    </header>
  )
}

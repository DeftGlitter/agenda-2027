import { ArrowRight, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { CheckList } from '../components/CheckList'
import { byTime } from '../components/DayDialog'
import { Check, EditableText, Empty, Header, QuickAdd } from '../components/ui'
import { catVar, emptyWeek, PRIORITIES, uid, weekOf } from '../lib/data'
import { addDays, FIRST_WEEK, fmtLong, fromMin, inYear, isoWeek, LAST_WEEK, mondayOf, startDay, today, toMin, WD_SHORT, weekday, WEEKDAYS, weekDays, weekLabel } from '../lib/dates'
import { holidayOn } from '../lib/holidays'
import type { Go } from '../lib/route'
import { useStore } from '../store'
import type { CalEvent, Priority } from '../types'

export function WeekView({ monday, go }: { monday: string; go: Go }) {
  const { openDay } = useStore()
  const base = startDay()
  return (
    <>
      <Header title={weekLabel(monday)} sub={`Semana ${isoWeek(monday)}`}>
        <button className="icon-btn" aria-label="Semana anterior" disabled={monday <= FIRST_WEEK} onClick={() => go({ week: addDays(monday, -7) })}><ChevronLeft size={18} /></button>
        <button className="btn" onClick={() => go({ week: mondayOf(base) })}>Hoy</button>
        <button className="icon-btn" aria-label="Semana siguiente" disabled={monday >= LAST_WEEK} onClick={() => go({ week: addDays(monday, 7) })}><ChevronRight size={18} /></button>
        <button className="btn btn-main ml-2" onClick={() => openDay({ date: mondayOf(base) === monday ? base : weekDays(monday).find(inYear)!, eventId: null })}><Plus size={16} />Añadir</button>
      </Header>
      <TopThree monday={monday} title="Top 3 de la semana" />
      <Schedule monday={monday} />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Tasks monday={monday} />
        <MenuShopping monday={monday} />
      </div>
    </>
  )
}

export function TopThree({ monday, title }: { monday: string; title: string }) {
  const { state, update } = useStore()
  const { top } = state.weeks[monday] ?? emptyWeek()
  return (
    <section aria-label={title || "Top 3 de la semana siguiente"}>
      {title && <h2 className="mb-2 text-base font-semibold">{title}</h2>}
      <ol className="grid gap-2 md:grid-cols-3">
        {top.map((t, i) => (
          <li key={i} className="flex items-center gap-2.5 rounded-xl bg-side py-1.5 pr-2 pl-3.5">
            <Check checked={t.done} label={`Prioridad ${i + 1} cumplida`} onChange={() => update((s) => { weekOf(s, monday).top[i].done = !t.done })} />
            <input value={t.text} placeholder={`Prioridad ${i + 1}`} aria-label={`Prioridad ${i + 1}`}
              onChange={(e) => update((s) => { weekOf(s, monday).top[i].text = e.target.value })}
              className={`w-full min-w-0 rounded bg-transparent px-1 py-1.5 font-medium text-ellipsis ${t.done ? 'text-muted line-through' : ''}`} />
          </li>
        ))}
      </ol>
    </section>
  )
}

const HOUR = 42
const endOf = (e: CalEvent) => (e.end ? toMin(e.end) : Math.min(1440, toMin(e.start) + 60))

/** Reparte los eventos que se solapan en columnas contiguas. */
function layout(events: CalEvent[]) {
  const out: { e: CalEvent; lane: number; lanes: number }[] = []
  let group: { e: CalEvent; lane: number }[] = []
  let ends: number[] = []
  const flush = () => {
    group.forEach((g) => out.push({ ...g, lanes: ends.length }))
    group = []
    ends = []
  }
  for (const e of events) {
    const start = toMin(e.start)
    if (ends.length && start >= Math.max(...ends)) flush()
    let lane = ends.findIndex((x) => x <= start)
    if (lane < 0) lane = ends.length
    // Los eventos muy cortos ocupan en pantalla al menos media hora.
    ends[lane] = Math.max(endOf(e), start + 30)
    group.push({ e, lane })
  }
  flush()
  return out
}

function Schedule({ monday }: { monday: string }) {
  const { state, openDay } = useStore()
  const days = weekDays(monday)
  const now = today()
  const [selected, setSelected] = useState(() => (days.includes(now) ? weekday(now) : Math.max(0, days.findIndex(inYear))))
  const events = state.events.filter((e) => days.includes(e.date)).sort(byTime)
  const timed = events.filter((e) => e.start)
  const from = Math.min(8, ...timed.map((e) => Math.floor(toMin(e.start) / 60)))
  const to = Math.max(21, ...timed.map((e) => Math.ceil(Math.max(endOf(e), toMin(e.start) + 30) / 60)))
  const hours = Array.from({ length: to - from }, (_, i) => from + i)
  /** En móvil solo se ve el día elegido; a partir de tablet, los siete. */
  const col = (i: number) => `min-w-0 flex-1 md:block md:border-l md:border-line ${i === selected ? 'block' : 'hidden'} ${inYear(days[i]) ? '' : 'opacity-40'}`

  return (
    <section aria-label="Horario de la semana" className="mt-7">
      <div className="mb-3 grid grid-cols-7 gap-1 md:hidden">
        {days.map((d, i) => (
          <button key={d} disabled={!inYear(d)} aria-pressed={i === selected} aria-label={fmtLong(d)} onClick={() => setSelected(i)}
            className={`flex flex-col items-center rounded-lg py-1.5 disabled:opacity-40 ${i === selected ? 'bg-accent text-on-accent' : holidayOn(d) ? 'text-holiday' : ''}`}>
            <span className="text-xs">{WD_SHORT[i]}</span><span className="text-base font-semibold tabular-nums">{Number(d.slice(8))}</span>
            <i className={`size-1 rounded-full ${events.some((e) => e.date === d) ? 'bg-current' : ''}`} />
          </button>
        ))}
      </div>

      <div className="flex">
        <div className="hidden w-11 shrink-0 md:block" />
        {days.map((d, i) => {
          const h = holidayOn(d)
          const chips = [
            ...(h ? [{ id: d, text: h.name, color: 'var(--holiday)' }] : []),
            ...state.days.filter((x) => x.date === d).map((x) => ({ id: x.id, text: x.name, color: x.kind === 'cumple' ? 'var(--birthday)' : 'var(--holiday)' })),
            ...events.filter((e) => e.date === d && !e.start).map((e) => ({ id: e.id, text: e.title, color: `var(--cat-${e.category})`, event: true })),
          ] as { id: string; text: string; color: string; event?: boolean }[]
          return (
            <div key={d} className={`${col(i)} pb-1.5 md:px-1`}>
              <button disabled={!inYear(d)} onClick={() => openDay({ date: d })} aria-label={`Abrir ${fmtLong(d)}`}
                className="mb-1 hidden w-full items-center gap-1.5 rounded px-1 py-1 text-left hover:bg-hover disabled:hover:bg-transparent md:flex">
                <span className="text-muted">{WD_SHORT[i]}</span>
                <span className={`rounded-md px-1.5 text-base font-semibold tabular-nums ${d === now ? 'bg-accent text-on-accent' : h ? 'text-holiday' : ''}`}>{Number(d.slice(8))}</span>
              </button>
              {chips.map((c) => (
                <button key={c.id} style={{ '--c': c.color } as React.CSSProperties} title={c.text}
                  onClick={() => openDay(c.event ? { date: d, eventId: c.id } : { date: d })}
                  className="chip mb-0.5 block w-full truncate rounded px-1.5 py-1 text-left text-xs font-medium">{c.text}</button>
              ))}
            </div>
          )
        })}
      </div>

      <div className="flex border-t border-line">
        <div className="relative w-11 shrink-0" style={{ height: hours.length * HOUR }}>
          {hours.map((h, i) => i > 0 && <span key={h} className="absolute right-2 -translate-y-1/2 text-xs text-muted tabular-nums" style={{ top: i * HOUR }}>{h}:00</span>)}
        </div>
        {days.map((d, i) => (
          <div key={d} className={`${col(i)} relative ${i > 4 ? 'md:bg-side' : ''}`}
            onClick={(e) => {
              if (!inYear(d)) return
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top
              const min = Math.max(0, from * 60 + Math.floor((y / HOUR) * 2) * 30)
              openDay({ date: d, eventId: null, start: fromMin(Math.min(min, 1410)) })
            }}>
            {hours.map((h, k) => k > 0 && <div key={h} className="pointer-events-none absolute inset-x-0 border-t border-line/70" style={{ top: k * HOUR }} />)}
            {layout(timed.filter((e) => e.date === d)).map(({ e, lane, lanes }) => {
              const top = ((toMin(e.start) - from * 60) / 60) * HOUR
              const height = Math.max((endOf(e) - toMin(e.start)) / 60, 0.5) * HOUR - 2
              return (
                <button key={e.id} title={`${e.start}${e.end ? `–${e.end}` : ''} ${e.title}`}
                  onClick={(ev) => { ev.stopPropagation(); openDay({ date: d, eventId: e.id }) }}
                  style={{ ...catVar(e.category), top: top + 1, height, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}
                  className="chip absolute flex flex-col items-start justify-start overflow-hidden rounded-md px-1.5 py-0.5 text-left text-xs leading-tight hover:brightness-95">
                  <span className={`max-w-full font-medium break-words ${height < 32 ? 'truncate' : ''}`}>{e.title}</span>
                  {height > 55 && <span className="tabular-nums">{e.start}{e.end && `–${e.end}`}</span>}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <p className="border-t border-line pt-2 text-xs text-muted">Pulsa en un hueco para crear un evento a esa hora.</p>
    </section>
  )
}

const RANK: Record<Priority, number> = { alta: 0, media: 1, baja: 2 }
const TONE: Record<Priority, string> = { alta: 'text-holiday font-semibold', media: 'text-ink', baja: 'text-muted' }

function Tasks({ monday }: { monday: string }) {
  const { state, update } = useStore()
  const [priority, setPriority] = useState<Priority>('media')
  const tasks = state.tasks.filter((t) => t.week === monday)
    .sort((a, b) => Number(a.done) - Number(b.done) || RANK[a.priority] - RANK[b.priority] || (a.day || '9').localeCompare(b.day || '9'))
  const patch = (id: string, p: object, undo?: string) => update((s) => { Object.assign(s.tasks.find((t) => t.id === id)!, p) }, undo)
  const last = monday >= LAST_WEEK
  const mini = 'rounded bg-transparent py-1 text-xs hover:bg-hover'
  return (
    <section className="panel">
      <div className="mb-1.5 flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Tareas</h2>
        {tasks.length > 0 && <span className="text-muted tabular-nums">{tasks.filter((t) => t.done).length} de {tasks.length}</span>}
      </div>
      {!tasks.length && <Empty>No hay tareas esta semana.</Empty>}
      <ul>
        {tasks.map((t) => (
          <li key={t.id} className="group flex flex-wrap items-center gap-x-3 border-b border-line py-1 last:border-0 sm:flex-nowrap">
            <Check checked={t.done} label={t.title} onChange={() => patch(t.id, { done: !t.done })} />
            <EditableText label="Tarea" value={t.title} onSave={(title) => patch(t.id, { title })} className={`flex-1 text-ellipsis ${t.done ? '!text-muted line-through' : ''}`} />
            <div className="flex w-full shrink-0 items-center justify-end gap-1 sm:w-auto">
              <select aria-label={`Prioridad de ${t.title}`} value={t.priority} className={`${mini} ${TONE[t.priority]}`} onChange={(e) => patch(t.id, { priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select aria-label={`Día de ${t.title}`} value={t.day} className={`${mini} text-muted`} onChange={(e) => patch(t.id, { day: e.target.value })}>
                <option value="">Sin día</option>
                {weekDays(monday).filter(inYear).map((d) => <option key={d} value={d}>{WEEKDAYS[weekday(d)]}</option>)}
              </select>
              <button className="icon-btn reveal !size-7" disabled={last} title="Pasar a la semana siguiente" aria-label={`Pasar ${t.title} a la semana siguiente`}
                onClick={() => patch(t.id, { week: addDays(monday, 7), day: '' }, 'Tarea pasada a la semana siguiente')}><ArrowRight size={15} /></button>
              <button className="icon-btn reveal !size-7" aria-label={`Eliminar ${t.title}`}
                onClick={() => update((s) => { s.tasks = s.tasks.filter((x) => x.id !== t.id) }, 'Tarea eliminada')}><Trash2 size={14} /></button>
            </div>
          </li>
        ))}
      </ul>
      <QuickAdd placeholder="Nueva tarea" onAdd={(title) => update((s) => { s.tasks.push({ id: uid(), title, priority, done: false, week: monday, day: '' }) })}>
        <select className="field !w-auto" aria-label="Prioridad de la nueva tarea" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
          {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </QuickAdd>
    </section>
  )
}

function MenuShopping({ monday }: { monday: string }) {
  const { state, update } = useStore()
  const w = state.weeks[monday] ?? emptyWeek()
  return (
    <section className="panel grid gap-x-8 gap-y-5 sm:grid-cols-2">
      <div>
        <h2 className="mb-1.5 text-base font-semibold">Menú</h2>
        {w.menu.map((m, i) => (
          <label key={i} className="flex items-center gap-3">
            <span className="w-7 text-xs text-muted">{WD_SHORT[i]}</span>
            <input className="plain" value={m} placeholder="—" aria-label={`Menú del ${WEEKDAYS[i].toLowerCase()}`}
              onChange={(e) => update((s) => { weekOf(s, monday).menu[i] = e.target.value })} />
          </label>
        ))}
      </div>
      <div>
        <h2 className="mb-1.5 text-base font-semibold">Compras rápidas</h2>
        <CheckList items={w.shopping} pick={(s) => weekOf(s, monday).shopping} placeholder="Añadir a la compra" empty="La lista está vacía." />
      </div>
    </section>
  )
}

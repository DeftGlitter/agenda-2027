import { Plus, Trash2 } from 'lucide-react'
import { memo, useCallback, useMemo, useState, type PointerEvent } from 'react'
import { Empty, Header, QuickAdd } from '../components/ui'
import { YearRhythm } from '../components/YearRhythm'
import { CATEGORIES, catVar, MAX_GOALS, uid } from '../lib/data'
import { capital, fmtLong, fmtShort, isoWeek, MONTH_KEYS, monthGrid, monthName, startDay, today, WD_MIN, weekday, WD_SHORT } from '../lib/dates'
import { HOLIDAYS, holidayOn } from '../lib/holidays'
import type { Go } from '../lib/route'
import { useStore, type DayRequest } from '../store'
import type { CalEvent, Category, CustomDay } from '../types'

export function YearView({ go }: { go: Go }) {
  const { state, openDay } = useStore()
  const [hidden, setHidden] = useState<Set<Category>>(new Set())
  const [peek, setPeek] = useState<Peek | null>(null)
  const toggle = (c: Category) => setHidden((h) => { const n = new Set(h); if (!n.delete(c)) n.add(c); return n })
  const onPeek = useCallback((date: string | null, e?: PointerEvent) => {
    if (!date || !e || e.pointerType !== 'mouse') return setPeek(null)
    const r = e.currentTarget.getBoundingClientRect()
    setPeek({ date, x: r.left + r.width / 2, top: r.top, bottom: r.bottom })
  }, [])
  const index = useMemo(() => {
    const map: Index = {}
    for (const e of state.events) if (!hidden.has(e.category)) (map[e.date] ??= { events: [], days: [] }).events.push(e)
    for (const d of state.days) (map[d.date] ??= { events: [], days: [] }).days.push(d)
    return map
  }, [state.events, state.days, hidden])

  return (
    <>
      <Header title="2027" sub="365 días, del viernes 1 de enero al viernes 31 de diciembre">
        <button className="btn btn-main" onClick={() => openDay({ date: startDay(), eventId: null })}><Plus size={16} />Añadir fecha</button>
      </Header>
      <Goals />
      <YearRhythm go={go} />
      <section aria-label="Calendario anual" >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted">
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-holiday/20" />Festivo nacional</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-holiday" />Local o según comunidad</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-birthday/20" />Cumpleaños</li>
        </ul>
        <div role="group" aria-label="Eventos visibles" className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button key={c.id} aria-pressed={!hidden.has(c.id)} style={catVar(c.id)} onClick={() => toggle(c.id)}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition active:scale-95 ${hidden.has(c.id) ? 'text-muted line-through opacity-60 hover:bg-hover' : 'bg-raise hover:bg-hover'}`}>
              <i className="size-1.5 rounded-full bg-(--c)" />{c.name}
            </button>
          ))}
        </div>
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-8 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {MONTH_KEYS.map((key) => <MiniMonth key={key} month={key} index={index} go={go} openDay={openDay} onPeek={onPeek} />)}
        </div>
      </section>
      {peek && <PeekCard peek={peek} entry={index[peek.date]} />}
      <Dates />
    </>
  )
}

type Index = Record<string, { events: CalEvent[]; days: CustomDay[] }>

interface Peek { date: string; x: number; top: number; bottom: number }

/** Avance del día bajo el ratón. Solo aparece si hay algo que contar. */
function PeekCard({ peek, entry }: { peek: Peek; entry?: Index[string] }) {
  const h = holidayOn(peek.date)
  if (!h && !entry) return null
  const above = peek.bottom > window.innerHeight - 190
  const x = Math.min(Math.max(peek.x, 130), window.innerWidth - 130)
  return (
    <div aria-hidden className="pointer-events-none fixed z-10 w-60 -translate-x-1/2" style={above ? { left: x, bottom: window.innerHeight - peek.top + 6 } : { left: x, top: peek.bottom + 4 }}>
      <div className="rise rounded-lg bg-raise p-3.5 shadow-xl">
        <p className="display mb-1.5 text-base">{capital(fmtLong(peek.date))}</p>
        {h && <p className="font-medium text-holiday">{h.name}</p>}
        {entry?.days.map((d) => <p key={d.id} className={`font-medium ${d.kind === 'cumple' ? 'text-birthday' : 'text-holiday'}`}>{d.name}</p>)}
        {entry?.events.toSorted((a, b) => a.start.localeCompare(b.start)).slice(0, 5).map((e) => (
          <p key={e.id} className="flex items-baseline gap-2 py-0.5" style={catVar(e.category)}>
            <i className="size-1.5 shrink-0 -translate-y-px rounded-full bg-(--c)" /><span className="min-w-0 flex-1 truncate">{e.title}</span><span className="text-xs text-muted tabular-nums">{e.start}</span>
          </p>
        ))}
        {entry && entry.events.length > 5 && <p className="text-xs text-muted">y {entry.events.length - 5} más</p>}
      </div>
    </div>
  )
}

const MiniMonth = memo(function MiniMonth({ month, index, go, openDay, onPeek }: { onPeek: (d: string | null, e?: PointerEvent) => void; month: string; index: Index; go: Go; openDay: (d: DayRequest) => void }) {
  const now = today()
  return (
    <div>
      <h2><button className="-mx-1.5 mb-1.5 display rounded px-1.5 py-0.5 text-2xl transition-colors hover:text-gilt" onClick={() => go({ view: 'mes', month })}>{monthName(month)}</button></h2>
      <div className="grid grid-cols-7 text-center text-xs text-muted" aria-hidden>
        {WD_MIN.map((d) => <span key={d} className="pb-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7">
        {monthGrid(month).flat().map((d, i) => {
          if (!d) return <span key={i} />
          const h = holidayOn(d)
          const { events = [], days = [] } = index[d] ?? {}
          const local = days.some((x) => x.kind === 'local') || (h && !h.common)
          const birthday = days.some((x) => x.kind === 'cumple')
          const tone = d === now ? 'bg-accent text-on-accent font-semibold'
            : h?.common ? 'bg-holiday/20 text-holiday font-semibold'
            : local ? 'border border-holiday text-holiday font-semibold'
            : birthday ? 'bg-birthday/20 text-birthday font-semibold'
            : weekday(d) > 4 ? 'text-muted' : ''
          const names = [h?.name, ...days.map((x) => x.name), ...events.map((x) => x.title)].filter(Boolean).join(', ')
          return (
            <button key={d} onPointerEnter={(e) => onPeek(d, e)} onPointerLeave={() => onPeek(null)} aria-label={`${fmtLong(d)}${names ? `: ${names}` : ''}`} onClick={() => openDay({ date: d })}
              className="group/day relative flex h-9 items-start justify-center rounded pt-0.5 text-xs tabular-nums">
              <span className={`flex size-6 items-center justify-center rounded-md transition group-hover/day:scale-110 group-hover/day:ring-1 group-hover/day:ring-gilt ${tone}`}>{Number(d.slice(8))}</span>
              <span className="absolute bottom-1.5 flex gap-0.5">
                {events.slice(0, 3).map((e) => <i key={e.id} style={catVar(e.category)} className="size-1 rounded-full bg-(--c)" />)}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
})

function Goals() {
  const { state, update } = useStore()
  const { goals } = state
  const mean = goals.length ? Math.round(goals.reduce((a, g) => a + g.progress, 0) / goals.length) : 0
  return (
    <section aria-label="Metas principales" className="mb-10">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Metas principales de 2027</h2>
        {goals.length > 0 && <span className="text-muted tabular-nums">{mean} % de media</span>}
      </div>
      {!goals.length && <Empty>Elige entre 3 y 5 metas que de verdad quieras cumplir este año.</Empty>}
      <ul className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11.5rem,1fr))]">
        {goals.map((g) => (
          <li key={g.id} className="group panel relative flex flex-col !p-4 transition-transform hover:-translate-y-0.5">
            <p className="display text-4xl leading-none tabular-nums">
              <span className={g.progress === 100 ? 'text-gilt' : ''}>{g.progress}</span><span className="ml-1 text-lg text-muted">%</span>
            </p>
            <button className="icon-btn reveal absolute top-2 right-2" aria-label={`Eliminar meta ${g.title}`}
              onClick={() => update((s) => { s.goals = s.goals.filter((x) => x.id !== g.id) }, 'Meta eliminada')}><Trash2 size={15} /></button>
            <textarea rows={1} aria-label="Meta" value={g.title} className="plain mt-2 mb-1 field-sizing-content flex-1 resize-none font-medium"
              onChange={(e) => update((s) => { s.goals.find((x) => x.id === g.id)!.title = e.target.value.replace(/\n/g, ' ') })} />
            <input type="range" min={0} max={100} step={5} value={g.progress} aria-label={`Progreso de ${g.title}`} className="progress w-full min-w-0" style={{ '--v': `${g.progress}%` } as React.CSSProperties}
              onChange={(e) => update((s) => { s.goals.find((x) => x.id === g.id)!.progress = Number(e.target.value) })} />
          </li>
        ))}
      </ul>
      {goals.length < MAX_GOALS && <div className="max-w-md pt-3"><QuickAdd placeholder="Nueva meta" onAdd={(title) => update((s) => { s.goals.push({ id: uid(), title, progress: 0 }) })} /></div>}
    </section>
  )
}

function Dates() {
  const { state, update, openDay } = useStore()
  const custom = [...state.days].sort((a, b) => a.date.localeCompare(b.date))
  const line = 'flex min-h-9 items-center gap-3'
  const when = (d: string) => <span className="w-24 shrink-0 text-muted tabular-nums" title={`Semana ${isoWeek(d)}`}>{WD_SHORT[weekday(d)]} {fmtShort(d)}</span>
  return (
    <section className="mt-14 grid gap-10 border-t border-line pt-8 md:grid-cols-2">
      <div>
        <h2 className="mb-2 text-base font-semibold">Festivos nacionales</h2>
        <ul>
          {HOLIDAYS.map((h) => (
            <li key={h.date} className={`${line} py-1`}>{when(h.date)}<span>{h.name}{h.note && <span className="block text-xs text-muted">{h.note}</span>}</span></li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="mb-2 text-base font-semibold">Festivos locales y cumpleaños</h2>
        {!custom.length && <Empty>Añade los dos festivos de tu municipio y los cumpleaños que no quieras olvidar.</Empty>}
        <ul>
          {custom.map((d) => (
            <li key={d.id} className={`${line} group`}>
              {when(d.date)}
              <span className="flex-1">{d.name}</span>
              <span className={`text-xs ${d.kind === 'cumple' ? 'text-birthday' : 'text-holiday'}`}>{d.kind === 'cumple' ? 'Cumpleaños' : 'Festivo local'}</span>
              <button className="icon-btn reveal" aria-label={`Eliminar ${d.name}`}
                onClick={() => update((s) => { s.days = s.days.filter((x) => x.id !== d.id) }, 'Fecha eliminada')}><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
        <button className="btn btn-line mt-3" onClick={() => openDay({ date: startDay(), eventId: null })}><Plus size={16} />Añadir fecha</button>
      </div>
    </section>
  )
}

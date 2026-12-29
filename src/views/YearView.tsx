import { Plus, Trash2 } from 'lucide-react'
import { memo, useMemo } from 'react'
import { EditableText, Empty, Header, QuickAdd } from '../components/ui'
import { catVar, MAX_GOALS, uid } from '../lib/data'
import { fmtLong, fmtShort, isoWeek, MONTH_KEYS, monthGrid, monthName, startDay, today, WD_MIN, weekday, WD_SHORT } from '../lib/dates'
import { HOLIDAYS, holidayOn } from '../lib/holidays'
import type { Go } from '../lib/route'
import { useStore, type DayRequest } from '../store'
import type { CalEvent, CustomDay } from '../types'

export function YearView({ go }: { go: Go }) {
  const { state, openDay } = useStore()
  const index = useMemo(() => {
    const map: Index = {}
    for (const e of state.events) (map[e.date] ??= { events: [], days: [] }).events.push(e)
    for (const d of state.days) (map[d.date] ??= { events: [], days: [] }).days.push(d)
    return map
  }, [state.events, state.days])

  return (
    <>
      <Header title="2027" sub="365 días, del viernes 1 de enero al viernes 31 de diciembre">
        <button className="btn btn-main" onClick={() => openDay({ date: startDay(), eventId: null })}><Plus size={16} />Añadir fecha</button>
      </Header>
      <Goals />
      <section aria-label="Calendario anual" className="mt-10">
        <ul className="mb-5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted">
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-holiday/20" />Festivo nacional</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded border border-holiday" />Local o según comunidad</li>
          <li className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-birthday/20" />Cumpleaños</li>
          <li className="flex items-center gap-1.5"><span className="flex gap-0.5"><i className="size-1 rounded-full bg-(--cat-trabajo)" /><i className="size-1 rounded-full bg-(--cat-salud)" /></span>Eventos</li>
        </ul>
        <div className="grid grid-cols-1 gap-x-8 gap-y-8 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {MONTH_KEYS.map((key) => <MiniMonth key={key} month={key} index={index} go={go} openDay={openDay} />)}
        </div>
      </section>
      <Dates />
    </>
  )
}

type Index = Record<string, { events: CalEvent[]; days: CustomDay[] }>

const MiniMonth = memo(function MiniMonth({ month, index, go, openDay }: { month: string; index: Index; go: Go; openDay: (d: DayRequest) => void }) {
  const now = today()
  return (
    <div>
      <h2><button className="-mx-1.5 mb-1.5 rounded px-1.5 py-0.5 text-base font-semibold hover:bg-hover" onClick={() => go({ view: 'mes', month })}>{monthName(month)}</button></h2>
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
            <button key={d} title={names || undefined} aria-label={`${fmtLong(d)}${names ? `: ${names}` : ''}`} onClick={() => openDay({ date: d })}
              className="group/day relative flex h-9 items-start justify-center rounded pt-0.5 text-xs tabular-nums">
              <span className={`flex size-6 items-center justify-center rounded-md group-hover/day:ring-1 group-hover/day:ring-faint ${tone}`}>{Number(d.slice(8))}</span>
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
    <section aria-label="Metas principales" className="panel">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Metas principales de 2027</h2>
        {goals.length > 0 && <span className="text-muted tabular-nums">{mean} % de media</span>}
      </div>
      {!goals.length && <Empty>Elige entre 3 y 5 metas que de verdad quieras cumplir este año.</Empty>}
      <ul className="divide-y divide-line">
        {goals.map((g) => (
          <li key={g.id} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 py-1.5 sm:grid-cols-[1fr_15rem_auto]">
            <EditableText label="Meta" value={g.title} className="font-medium"
              onSave={(title) => update((s) => { s.goals.find((x) => x.id === g.id)!.title = title })} />
            <div className="col-start-1 row-start-2 flex items-center gap-3 sm:col-start-2 sm:row-start-1">
              <input type="range" min={0} max={100} step={5} value={g.progress} aria-label={`Progreso de ${g.title}`} className="progress min-w-0 flex-1" style={{ '--v': `${g.progress}%` } as React.CSSProperties}
                onChange={(e) => update((s) => { s.goals.find((x) => x.id === g.id)!.progress = Number(e.target.value) })} />
              <span className={`w-11 text-right tabular-nums ${g.progress === 100 ? 'font-semibold text-accent' : 'text-muted'}`}>{g.progress} %</span>
            </div>
            <button className="icon-btn reveal" aria-label={`Eliminar meta ${g.title}`}
              onClick={() => update((s) => { s.goals = s.goals.filter((x) => x.id !== g.id) }, 'Meta eliminada')}><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
      {goals.length < MAX_GOALS
        ? <QuickAdd placeholder="Nueva meta" onAdd={(title) => update((s) => { s.goals.push({ id: uid(), title, progress: 0 }) })} />
        : <p className="mt-2 text-xs text-muted">Tienes 5 metas, el máximo. Elimina una para añadir otra.</p>}
    </section>
  )
}

function Dates() {
  const { state, update, openDay } = useStore()
  const custom = [...state.days].sort((a, b) => a.date.localeCompare(b.date))
  const line = 'flex min-h-9 items-center gap-3'
  const when = (d: string) => <span className="w-24 shrink-0 text-muted tabular-nums" title={`Semana ${isoWeek(d)}`}>{WD_SHORT[weekday(d)]} {fmtShort(d)}</span>
  return (
    <section className="mt-12 grid gap-10 border-t border-line pt-8 md:grid-cols-2">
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

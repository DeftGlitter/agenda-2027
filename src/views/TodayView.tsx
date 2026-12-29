import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import { memo, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { byTime } from '../components/DayDialog'
import { GoalBar, GoalDialog } from '../components/Goals'
import { HabitsDialog } from '../components/HabitsDialog'
import { CheckIn, MetricsButton } from '../components/CheckIn'
import { EmojiButton, withEmoji } from '../components/Emoji'
import { PriorityDot, PriorityPicker, PriorityTag, RANK } from '../components/Priority'
import { Stickers } from '../components/Stickers'
import { Check } from '../components/ui'
import { catVar, MAX_GOALS, uid } from '../lib/data'
import { addDays, capital, FIRST_DAY, fmtDay, fmtLong, inYear, LAST_DAY, mondayOf, MONTH_KEYS, monthDays, monthName, startDay, today, WD_MIN, weekday, weekDays } from '../lib/dates'
import { holidayOn } from '../lib/holidays'
import { phraseFor } from '../lib/phrases'
import { goalLabel, yearScores, type Score } from '../lib/score'
import type { Go } from '../lib/route'
import { useStore } from '../store'
import type { Goal, Priority } from '../types'

const Card = ({ title, action, className = '', children }: { title: string; action?: ReactNode; className?: string; children: ReactNode }) => (
  <section aria-label={title} className={`panel min-w-0 !p-3.5 sm:!p-5 ${className}`}>
    <div className="mb-2.5 flex min-h-6 items-center justify-between gap-2"><h2 className="text-base leading-tight font-bold">{title}</h2>{action}</div>
    {children}
  </section>
)

export function TodayView({ day, go }: { day: string; go: Go }) {
  const { state } = useStore()
  const scores = useMemo(() => yearScores(state), [state.habits, state.habitLog, state.tasks]) // eslint-disable-line
  const now = today()
  const special = [holidayOn(day)?.name, ...state.days.filter((d) => d.date === day).map((d) => d.name)].filter(Boolean).join(', ')
  const wait = Math.round((Date.parse(FIRST_DAY) - Date.parse(now)) / 86_400_000)
  const isToday = day === now
  // En el día de inicio manda la fecha real, para que la frase cambie también antes de 2027.
  const phrase = phraseFor(day === startDay() ? now : day)
  return (
    <>
      <p aria-label="Frase del día" className="cover mb-7 max-w-3xl text-xl leading-snug font-semibold text-balance sm:text-2xl">
        <span key={phrase} className="page-fade block"><span aria-hidden className="mr-1 text-gilt">“</span>{phrase}<span aria-hidden className="ml-0.5 text-gilt">”</span></span>
      </p>
      <header className="cover mb-6 flex items-end justify-between gap-3">
        <div>
          <p className="font-medium text-muted">{isToday ? 'Hoy' : wait > 0 ? `${wait === 1 ? 'Falta 1 día' : `Faltan ${wait} días`} para 2027` : 'Tu día'}</p>
          <h1 className="display text-3xl leading-tight sm:text-5xl">{capital(fmtLong(day))}</h1>
          {special && <p className="mt-0.5 font-semibold text-gilt">{special}</p>}
          <div className="mt-1.5 -ml-1"><Stickers date={day} big /></div>
        </div>
        <div className="flex items-center">
          <button className="icon-btn" aria-label="Día anterior" disabled={day <= FIRST_DAY} onClick={() => go({ day: addDays(day, -1) })}><ChevronLeft size={20} /></button>
          {day !== startDay() && <button className="btn !px-2" onClick={() => go({ day: startDay() })}>Hoy</button>}
          <button className="icon-btn" aria-label="Día siguiente" disabled={day >= LAST_DAY} onClick={() => go({ day: addDays(day, 1) })}><ChevronRight size={20} /></button>
        </div>
      </header>
      <div className="grid grid-cols-[2fr_3fr] gap-3 sm:gap-4 lg:grid-cols-12">
        <Card title="Tu día" className="lg:col-span-3"><Ring score={scores.get(day)!} /></Card>
        <Important day={day} />
        <Events day={day} />
        <Card title="¿Cómo estás?" className="col-span-2 lg:col-span-12" action={
          <span className="-my-1 flex items-center"><button className="btn !px-2 !py-1 text-xs text-muted" onClick={() => go({ view: 'bienestar' })}>Ver estadísticas</button><MetricsButton /></span>}>
          <CheckIn date={day} />
        </Card>
        <Goals />
        <Habits day={day} go={go} />
        <Week day={day} scores={scores} go={go} />
        <Card title="Tu 2027, día a día" className="col-span-2 lg:col-span-12"><YearDots scores={scores} day={day} go={go} /></Card>
      </div>
    </>
  )
}

const LENGTH = 2 * Math.PI * 42
function Ring({ score }: { score: Score }) {
  return (
    <div className="flex flex-col items-center">
      <div role="img" aria-label={`${score.pct} % del día completado`} className="relative aspect-square w-full max-w-36">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--hover)" strokeWidth="10" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--gilt)" strokeWidth="10" strokeLinecap="round" strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - score.pct / 100)} opacity={score.pct ? 1 : 0} className="transition-[stroke-dashoffset] duration-700" />
        </svg>
        <span className="display absolute inset-0 flex items-center justify-center text-3xl tabular-nums sm:text-4xl">{score.pct}</span>
      </div>
      <p className="mt-2 text-center text-xs text-muted">{!score.total ? 'Añade tareas o hábitos' : score.done === score.total ? 'Día completo' : `${score.done} de ${score.total} hechas`}</p>
    </div>
  )
}

function Important({ day }: { day: string }) {
  const { state, update } = useStore()
  const [text, setText] = useState('')
  const week = mondayOf(day)
  const tasks = state.tasks.filter((t) => t.day === day).sort((a, b) => RANK[a.priority] - RANK[b.priority])
  const [priority, setPriority] = useState<Priority>('alta')
  const waiting = state.pending.filter((x) => !x.done)
  const loose = state.tasks.filter((t) => t.week === week && !t.day && !t.done)
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    update((s) => { s.tasks.push({ id: uid(), title: text.trim(), priority, done: false, week, day }) })
    setText('')
  }
  return (
    <Card title="Lo importante" className="flex flex-col lg:col-span-5">
      <ul className="space-y-2">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-start gap-2.5">
            <Check checked={t.done} label={t.title} onChange={() => update((s) => { s.tasks.find((x) => x.id === t.id)!.done = !t.done })} />
            <span className={`min-w-0 flex-1 leading-snug font-medium break-words ${t.done ? 'text-muted line-through' : ''}`}>{t.title}</span>
            <span className="max-sm:hidden"><PriorityTag value={t.priority} label={`Prioridad de ${t.title}`} faded={t.done} onChange={(p) => update((s) => { s.tasks.find((x) => x.id === t.id)!.priority = p })} /></span>
            <span className={`mt-0.5 sm:hidden ${t.done ? 'opacity-45' : ''}`}><PriorityDot value={t.priority} /></span>
          </li>
        ))}
        {!tasks.length && <li className="text-muted">¿Qué no puede faltar este día?</li>}
      </ul>
      <form onSubmit={add} className="mt-auto flex items-center gap-1 pt-3">
        <input className="min-w-0 flex-1 border-b border-line bg-transparent py-1" placeholder="Añadir" aria-label="Añadir algo importante" value={text} onChange={(e) => setText(e.target.value)} />
        <EmojiButton className="icon-btn !w-6" onPick={(e) => setText((t) => withEmoji(t, e))} />
        <button className="icon-btn !w-6" aria-label="Guardar en lo importante" disabled={!text.trim()}><Plus size={18} /></button>
      </form>
      <div className="mt-2.5"><PriorityPicker value={priority} onChange={setPriority} /></div>
      {loose.length + waiting.length > 0 && (
        <select aria-label="Traer una tarea" value="" className="mt-1.5 w-full rounded bg-transparent py-1 text-xs text-muted hover:text-ink"
          onChange={(e) => update((s) => {
            const task = s.tasks.find((x) => x.id === e.target.value)
            if (task) task.day = day
            const item = s.pending.find((x) => x.id === e.target.value)
            if (item) {
              s.pending = s.pending.filter((x) => x !== item)
              s.tasks.push({ id: uid(), title: item.text, priority: item.priority, done: false, week, day })
            }
          }, 'Traída a este día')}>
          <option value="">Traer tarea ({loose.length + waiting.length})</option>
          {loose.length > 0 && <optgroup label="De la semana">{loose.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>}
          {waiting.length > 0 && <optgroup label="Cosas pendientes">{waiting.map((t) => <option key={t.id} value={t.id}>{t.text}</option>)}</optgroup>}
        </select>
      )}
    </Card>
  )
}

function Events({ day }: { day: string }) {
  const { state, openDay } = useStore()
  const events = state.events.filter((e) => e.date === day).sort(byTime)
  return (
    <Card title="Eventos" className="col-span-2 lg:col-span-4"
      action={<button className="icon-btn -my-1" aria-label="Añadir evento" onClick={() => openDay({ date: day, eventId: null })}><Plus size={18} /></button>}>
      {!events.length && <p className="text-muted">Sin eventos este día.</p>}
      <ul className="space-y-1.5">
        {events.map((e) => (
          <li key={e.id}>
            <button style={catVar(e.category)} onClick={() => openDay({ date: day, eventId: e.id })}
              className="chip flex w-full items-baseline gap-3 rounded-lg px-3 py-2 text-left transition hover:brightness-95 active:scale-[.98]">
              <span className="w-10 shrink-0 text-xs tabular-nums">{e.start || 'Día'}</span><span className="min-w-0 font-semibold break-words">{e.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Goals() {
  const { state } = useStore()
  const [open, setOpen] = useState<Goal | null | undefined>()
  return (
    <Card title="Objetivos de 2027" className="col-span-2 lg:col-span-12"
      action={state.goals.length < MAX_GOALS && <button className="icon-btn -my-1" aria-label="Añadir objetivo" onClick={() => setOpen(null)}><Plus size={18} /></button>}>
      {!state.goals.length && <p className="text-muted">Añade entre 3 y 5 metas para verlas cada día.</p>}
      <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
        {state.goals.map((g) => (
          <li key={g.id}>
            <button className="group flex w-full items-baseline justify-between gap-3 text-left" aria-label={`Editar meta ${g.title}`} onClick={() => setOpen(g)}>
              <span className="min-w-0 font-semibold">{g.title} <Pencil size={12} className="reveal ml-1 inline text-muted" /></span>
              <span className="shrink-0 text-xs text-muted tabular-nums">{goalLabel(g)}</span>
            </button>
            <GoalBar goal={g} />
          </li>
        ))}
      </ul>
      {open !== undefined && <GoalDialog goal={open} onClose={() => setOpen(undefined)} />}
    </Card>
  )
}

function Habits({ day, go }: { day: string; go: Go }) {
  const { state, update } = useStore()
  const days = weekDays(mondayOf(day))
  const [editing, setEditing] = useState(false)
  const toggle = (id: string, d: string) => update((s) => {
    const log = (s.habitLog[id] ??= [])
    const at = log.indexOf(d)
    if (at < 0) log.push(d)
    else log.splice(at, 1)
  })
  const cols = 'grid grid-cols-[minmax(0,1fr)_repeat(7,1.75rem)] items-center sm:grid-cols-[minmax(0,1fr)_repeat(7,2.25rem)]'
  return (
    <Card title="Hábitos" className="col-span-2 lg:col-span-7" action={
      <span className="-my-1 flex items-center">
        <button className="btn !px-2 !py-1 text-xs text-muted" onClick={() => go({ view: 'mes', month: day.slice(0, 7) })}>Ver el mes</button>
        <button className="btn !px-2 !py-1 text-xs" onClick={() => setEditing(true)}><Pencil size={13} />Editar</button>
      </span>}>
      <div className={`${cols} text-center text-xs text-muted`} aria-hidden>
        <span />{days.map((d, i) => <span key={d} className={d === day ? 'font-bold text-ink' : ''}>{WD_MIN[i]}</span>)}
      </div>
      {state.habits.map((h) => {
        const log = new Set(state.habitLog[h.id])
        return (
          <div key={h.id} className={cols}>
            <span className="line-clamp-2 pr-2 text-[0.8125rem] leading-tight font-medium sm:text-sm break-words" title={h.name}>{h.name}</span>
            {days.map((d) => inYear(d) ? (
              <span key={d} className={`flex h-10 items-center justify-center ${d === day ? 'bg-tint' : ''}`}>
                <Check checked={log.has(d)} label={`${h.name}, ${fmtLong(d)}`} onChange={() => toggle(h.id, d)} />
              </span>
            ) : <span key={d} />)}
          </div>
        )
      })}
      {!state.habits.length && <button className="btn btn-line mt-2" onClick={() => setEditing(true)}><Plus size={16} />Añadir hábitos</button>}
      {editing && <HabitsDialog onClose={() => setEditing(false)} />}
    </Card>
  )
}

function Week({ day, scores, go }: { day: string; scores: Map<string, Score>; go: Go }) {
  const days = weekDays(mondayOf(day))
  return (
    <Card title="Esta semana" className="col-span-2 flex flex-col lg:col-span-5" action={<button className="btn -my-1 !px-2 !py-1 text-xs text-muted" onClick={() => go({ view: 'semana', week: mondayOf(day) })}>Ver la semana</button>}>
      <div className="flex min-h-40 flex-1 gap-2">
        {days.map((d, i) => {
          const s = scores.get(d)
          const pct = s?.pct ?? 0
          const on = d === day
          return (
            <button key={d} disabled={!s} onClick={() => go({ day: d })} aria-pressed={on} title={s ? `${fmtDay(d)}: ${pct} %` : undefined}
              aria-label={`${fmtLong(d)}: ${pct} % completado`} className="group/bar flex min-w-0 flex-1 flex-col items-center disabled:opacity-40">
              <span className="relative flex w-full flex-1 items-end pt-5">
                <span className={`relative w-full rounded-t-[4px] transition-all duration-500 ${on ? 'bg-gilt' : pct ? 'bg-accent' : 'bg-line'} group-hover/bar:brightness-110`} style={{ height: pct ? `${pct}%` : 3 }}>
                  <span className={`absolute inset-x-0 -top-5 text-center text-xs font-semibold tabular-nums transition-opacity ${on ? '' : 'opacity-0 group-hover/bar:opacity-100'}`}>{pct}</span>
                </span>
              </span>
              <span className={`mt-1.5 text-xs ${on ? 'font-bold' : 'text-muted'}`}>{WD_MIN[i]}</span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}

const level = (s: Score) => (!s.done ? 'var(--hover)' : `color-mix(in oklab, var(--gilt) ${s.pct >= 80 ? 100 : s.pct >= 50 ? 68 : 38}%, var(--raise))`)

/** Un cuadrito por día: columnas de semanas y filas de lunes a domingo. */
const YearDots = memo(function YearDots({ scores, day, go }: { scores: Map<string, Score>; day: string; go: Go }) {
  const active = [...scores.values()].filter((s) => s.done).length
  return (
    <>
      <div className="grid grid-cols-4 gap-x-3 gap-y-3 sm:grid-cols-6 xl:grid-cols-12">
        {MONTH_KEYS.map((m) => {
          const days = monthDays(m)
          return (
            <div key={m}>
              <p className="mb-1 text-xs text-muted">{monthName(m).slice(0, 3)}</p>
              <div className="grid grid-flow-col grid-cols-6 grid-rows-7">
                {days.map((d, i) => {
                  const s = scores.get(d)!
                  return (
                    <button key={d} tabIndex={-1} title={`${fmtDay(d)}: ${s.pct} %`} aria-label={`${fmtLong(d)}, ${s.pct} %`} onClick={() => go({ day: d })}
                      style={i ? undefined : { gridRowStart: weekday(d) + 1 }} className="group/dot p-px">
                      <span className={`block aspect-square rounded-[2px] transition-transform group-hover/dot:scale-125 ${d === day ? 'outline-2 outline-ink' : ''}`} style={{ background: level(s) }} />
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{active === 1 ? '1 día con algo hecho' : `${active} días con algo hecho`}</span>
        <span className="flex items-center gap-1">Menos{[0, 30, 60, 90].map((p) => <i key={p} className="size-2.5 rounded-[2px]" style={{ background: level({ done: p, total: 100, pct: p }) }} />)}Más</span>
      </div>
    </>
  )
})

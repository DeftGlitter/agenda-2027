import { ArrowRight, ChevronLeft, ChevronRight, ListPlus, Pause, Play, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import { PriorityDot } from '../components/Priority'
import { EmojiButton } from '../components/Emoji'
import { Check, EditableText, Empty, Header, money, Progress } from '../components/ui'
import { emptyMonth, emptyWeek, monthOf, uid, weekOf } from '../lib/data'
import { addDays, FIRST_WEEK, fmtShort, isDate, isoWeek, LAST_WEEK, MONTH_KEYS, monthDays, monthName, weekLabel } from '../lib/dates'
import type { Go } from '../lib/route'
import { useStore } from '../store'
import { TopThree } from './WeekView'

export function InboxView({ monday, go }: { monday: string; go: Go }) {
  return (
    <>
      <Header title="Revisión y notas" />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Notes monday={monday} />
        <WeeklyReview monday={monday} go={go} />
      </div>
      <Balance monday={monday} />
    </>
  )
}

function Notes({ monday }: { monday: string }) {
  const { state, update } = useStore()
  const [text, setText] = useState('')
  const add = () => {
    if (!text.trim()) return
    const d = new Date()
    const createdAt = new Date(+d - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
    update((s) => { s.notes.unshift({ id: uid(), text: text.trim(), createdAt }) })
    setText('')
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); add() }
  }
  return (
    <section>
      <h2 className="mb-2 text-base font-semibold">Bandeja de entrada</h2>
      <textarea className="field !rounded-xl !p-3" rows={3} value={text} placeholder="Apunta lo que tengas en la cabeza" aria-label="Nota nueva"
        onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
      <div className="mt-1.5 flex items-center justify-between">
        <span className="text-xs text-muted">Intro guarda, Mayús + Intro añade una línea</span>
        <span className="flex items-center gap-1"><EmojiButton onPick={(e) => setText((t) => (t && !/\s$/.test(t) ? `${t} ${e}` : t + e))} />
        <button className="btn btn-main" disabled={!text.trim()} onClick={add}>Guardar nota</button></span>
      </div>
      <ul className="mt-4 space-y-2">
        {!state.notes.length && <li><Empty>La bandeja está vacía.</Empty></li>}
        {state.notes.map((n) => (
          <li key={n.id} className="group rise rounded-lg bg-raise px-3.5 pt-2.5 pb-1.5 shadow-(--shadow)">
            <textarea className="plain field-sizing-content resize-none" rows={1} value={n.text} aria-label="Nota"
              onChange={(e) => update((s) => { s.notes.find((x) => x.id === n.id)!.text = e.target.value })}
              onBlur={() => { if (!n.text.trim()) update((s) => { s.notes = s.notes.filter((x) => x.id !== n.id) }) }} />
            <div className="flex items-center gap-1 text-xs text-muted">
              <span className="flex-1">{isDate(n.createdAt.slice(0, 10)) && `${fmtShort(n.createdAt.slice(0, 10))}, ${n.createdAt.slice(11, 16)}`}</span>
              <button className="btn reveal !px-2 !py-1" onClick={() => update((s) => {
                const title = n.text.trim().replace(/\s+/g, ' ')
                if (title) s.tasks.push({ id: uid(), title, priority: 'media', done: false, week: monday, day: '' })
                s.notes = s.notes.filter((x) => x.id !== n.id)
              }, `Convertida en tarea de la semana ${isoWeek(monday)}`)}><ListPlus size={14} />Convertir en tarea</button>
              <button className="icon-btn reveal !size-7" aria-label="Eliminar nota"
                onClick={() => update((s) => { s.notes = s.notes.filter((x) => x.id !== n.id) }, 'Nota eliminada')}><Trash2 size={14} /></button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

const TOTAL = 15 * 60

function Timer() {
  const [left, setLeft] = useState(TOTAL)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  useEffect(() => {
    if (endsAt === null) return
    const tick = () => {
      const rest = Math.max(0, Math.round((endsAt - Date.now()) / 1000))
      setLeft(rest)
      if (!rest) setEndsAt(null)
    }
    const t = setInterval(tick, 500)
    return () => clearInterval(t)
  }, [endsAt])
  const running = endsAt !== null
  return (
    <div className="flex items-center gap-1">
      <span role="timer" aria-label="Tiempo restante" className={`display text-3xl tabular-nums ${left === 0 ? 'text-holiday' : ''}`}>
        {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
      </span>
      <button className="icon-btn" disabled={!left} aria-label={running ? 'Pausar temporizador' : 'Iniciar temporizador'}
        onClick={() => setEndsAt(running ? null : Date.now() + left * 1000)}>{running ? <Pause size={16} /> : <Play size={16} />}</button>
      {left < TOTAL && <button className="icon-btn" aria-label="Reiniciar temporizador" onClick={() => { setEndsAt(null); setLeft(TOTAL) }}><RotateCcw size={15} /></button>}
    </div>
  )
}

function WeeklyReview({ monday, go }: { monday: string; go: Go }) {
  const { state, update } = useStore()
  const { review } = state.weeks[monday] ?? emptyWeek()
  const next = addDays(monday, 7)
  const hasNext = monday < LAST_WEEK
  const all = state.tasks.filter((t) => t.week === monday)
  const pending = all.filter((t) => !t.done)
  const patch = (id: string, p: object, undo?: string) => update((s) => { Object.assign(s.tasks.find((t) => t.id === id)!, p) }, undo)
  const area = (f: 'worked' | 'adjust', placeholder: string) => (
    <textarea className="field" rows={3} value={review[f]} placeholder={placeholder} aria-label={f === 'worked' ? 'Qué funcionó' : 'Qué ajustar'}
      onChange={(e) => update((s) => { weekOf(s, monday).review[f] = e.target.value })} />
  )
  const step = (i: number, minutes: number, title: string, body: ReactNode) => (
    <li className="flex gap-3 border-t border-line py-4">
      <span className="pt-0.5"><Check checked={review.steps[i]} label={`Paso hecho: ${title}`} onChange={() => update((s) => { weekOf(s, monday).review.steps[i] = !review.steps[i] })} /></span>
      <div className="min-w-0 flex-1">
        <h3 className={`mb-1.5 flex justify-between gap-2 font-semibold ${review.steps[i] ? 'text-muted' : ''}`}>{title}<span className="font-normal text-muted">{minutes} min</span></h3>
        {body}
      </div>
    </li>
  )
  return (
    <section className="panel">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Revisión semanal de 15 min</h2>
          <div className="-ml-2 flex items-center text-muted">
            <button className="icon-btn" aria-label="Revisar semana anterior" disabled={monday <= FIRST_WEEK} onClick={() => go({ week: addDays(monday, -7) })}><ChevronLeft size={16} /></button>
            <span>{weekLabel(monday)}</span>
            <button className="icon-btn" aria-label="Revisar semana siguiente" disabled={!hasNext} onClick={() => go({ week: next })}><ChevronRight size={16} /></button>
          </div>
        </div>
        <Timer />
      </div>
      <Progress label="Pasos de la revisión" value={(review.steps.filter(Boolean).length / review.steps.length) * 100} />
      <ol className="mt-3">
        {step(0, 2, 'Vacía la bandeja', <p className="text-muted">{state.notes.length
          ? `Tienes ${state.notes.length} ${state.notes.length === 1 ? 'nota' : 'notas'}: conviértelas en tareas o elimínalas.` : 'No quedan notas por revisar.'}</p>)}
        {step(1, 4, '¿Qué funcionó?', <>
          {all.length > 0 && <p className="mb-2 text-muted">Completaste {all.length - pending.length} de {all.length} tareas.</p>}
          {area('worked', 'Lo que salió bien y quieres repetir')}</>)}
        {step(2, 4, '¿Qué hay que ajustar?', area('adjust', 'Lo que te frenó y un cambio concreto para probar'))}
        {step(3, 3, 'Tareas arrastradas', !pending.length ? <p className="text-muted">No queda nada pendiente de esta semana.</p> : <>
          <ul>
            {pending.map((t) => (
              <li key={t.id} className="flex items-center gap-3">
                <Check checked={false} label={`Completar ${t.title}`} onChange={() => patch(t.id, { done: true }, 'Tarea completada')} />
                <PriorityDot value={t.priority} />
                <EditableText label="Tarea" value={t.title} onSave={(title) => patch(t.id, { title })} />
                <button className="icon-btn" disabled={!hasNext} title="Pasar a la semana siguiente" aria-label={`Pasar ${t.title} a la semana siguiente`}
                  onClick={() => patch(t.id, { week: next, day: '' }, 'Tarea pasada a la semana siguiente')}><ArrowRight size={16} /></button>
                <button className="icon-btn" aria-label={`Eliminar ${t.title}`}
                  onClick={() => update((s) => { s.tasks = s.tasks.filter((x) => x.id !== t.id) }, 'Tarea eliminada')}><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
          {hasNext && <button className="btn btn-line mt-2" onClick={() => update((s) => {
            s.tasks.forEach((t) => { if (t.week === monday && !t.done) Object.assign(t, { week: next, day: '' }) })
          }, 'Tareas pasadas a la semana siguiente')}>Pasar todas a la semana siguiente</button>}
        </>)}
        {step(4, 2, 'Prepara la semana siguiente', hasNext
          ? <div className="[&_li]:!bg-tint [&_li]:!shadow-none [&_ol]:!grid-cols-1"><TopThree monday={next} title="" /></div>
          : <p className="text-muted">Es la última semana del año. Repasa tus metas en la visión anual.</p>)}
      </ol>
    </section>
  )
}

function Balance({ monday }: { monday: string }) {
  const { state, update } = useStore()
  // El jueves decide a qué mes pertenece la semana que se está revisando.
  const [month, setMonth] = useState(() => {
    const key = addDays(monday, 3).slice(0, 7)
    return MONTH_KEYS.includes(key) ? key : MONTH_KEYS[0]
  })
  const i = MONTH_KEYS.indexOf(month)
  const { budget: b, balance, projects } = state.months[month] ?? emptyMonth()
  // Una tarea cuenta en el mes de su día o, si no tiene, en el del jueves de su semana.
  const tasks = state.tasks.filter((t) => (t.day || addDays(t.week, 3)).startsWith(month))
  const days = monthDays(month)
  const marks = state.habits.reduce((a, h) => a + (state.habitLog[h.id] ?? []).filter((d) => d.startsWith(month)).length, 0)
  const spent = b.expenses.reduce((a, x) => a + x.spent, 0)
  const stats: [string, string][] = [
    ['Tareas hechas', `${tasks.filter((t) => t.done).length} de ${tasks.length}`],
    ['Proyectos cerrados', `${projects.filter((p) => p.done).length} de ${projects.length}`],
    ['Hábitos cumplidos', state.habits.length ? `${Math.round((marks / (state.habits.length * days.length)) * 100)} %` : '0 %'],
    ['Gastado', money(spent)],
    ['Ahorrado', b.goal ? `${money(b.saved)} de ${money(b.goal)}` : money(b.saved)],
  ]
  return (
    <section className="panel mt-6">
      <div className="flex items-center gap-1">
        <h2 className="mr-auto text-base font-semibold">Balance de {monthName(month).toLowerCase()}</h2>
        <button className="icon-btn" aria-label="Balance del mes anterior" disabled={i === 0} onClick={() => setMonth(MONTH_KEYS[i - 1])}><ChevronLeft size={17} /></button>
        <button className="icon-btn" aria-label="Balance del mes siguiente" disabled={i === 11} onClick={() => setMonth(MONTH_KEYS[i + 1])}><ChevronRight size={17} /></button>
      </div>
      <dl className="my-4 flex flex-wrap gap-x-10 gap-y-3">
        {stats.map(([name, value]) => (
          <div key={name}><dt className="text-xs text-muted">{name}</dt><dd className="display text-2xl tabular-nums">{value}</dd></div>
        ))}
      </dl>
      <div className="grid gap-4 md:grid-cols-3">
        {([['highlight', 'Lo mejor del mes'], ['lesson', 'Lo que he aprendido'], ['focus', 'Foco del mes siguiente']] as const).map(([f, name]) => (
          <label key={f}><span className="mb-1 block text-muted">{name}</span>
            <textarea className="field" rows={3} value={balance[f]} onChange={(e) => update((s) => { monthOf(s, month).balance[f] = e.target.value })} /></label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="text-muted">Valoración del mes</span>
        <div role="radiogroup" aria-label="Valoración del mes" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} role="radio" aria-checked={balance.rating === n} aria-label={`${n} de 5`}
              onClick={() => update((s) => { monthOf(s, month).balance.rating = balance.rating === n ? 0 : n })}
              className={`size-8 rounded-md border font-medium tabular-nums ${balance.rating === n ? 'border-accent bg-accent text-on-accent' : 'border-line hover:bg-hover'}`}>{n}</button>
          ))}
        </div>
      </div>
    </section>
  )
}

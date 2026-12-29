import { ArrowRight, GripVertical, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from 'react'
import { CalendarBar } from '../components/CalendarBar'
import { CheckList } from '../components/CheckList'
import { byTime } from '../components/DayDialog'
import { Check, EditableText, Empty, Progress, QuickAdd } from '../components/ui'
import { catVar, emptyWeek, PRIORITIES, uid, weekOf } from '../lib/data'
import { addDays, FIRST_WEEK, fmtLong, fmtShort, fromMin, inYear, isoWeek, LAST_WEEK, mondayOf, startDay, today, toMin, WD_SHORT, weekday, WEEKDAYS, weekDays, weekLabel } from '../lib/dates'
import { holidayOn } from '../lib/holidays'
import type { Go, Route } from '../lib/route'
import { useStore } from '../store'
import type { CalEvent, Priority } from '../types'

export function WeekView({ route, go }: { route: Route; go: Go }) {
  const { openDay } = useStore()
  const monday = route.week
  const base = startDay()
  return (
    <>
      <CalendarBar title={weekLabel(monday)} sub={`Semana ${isoWeek(monday)}`} route={route} go={go}
        onPrev={monday > FIRST_WEEK ? () => go({ week: addDays(monday, -7) }) : undefined}
        onNext={monday < LAST_WEEK ? () => go({ week: addDays(monday, 7) }) : undefined}
        onToday={() => go({ week: mondayOf(base) })}
        onAdd={(e) => openDay({ date: mondayOf(base) === monday ? base : weekDays(monday).find(inYear)!, eventId: null, anchor: e.currentTarget.getBoundingClientRect() })} />
      <Schedule monday={monday} />
      <div className="mt-8"><TopThree monday={monday} title="Top 3 de la semana" /></div>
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
          <li key={i} className="flex items-center gap-2.5 rounded-lg bg-raise py-2 pr-2 pl-3 shadow-(--shadow) transition-transform hover:-translate-y-0.5">
            <span aria-hidden className={`display w-5 text-center text-2xl leading-none ${t.done ? 'text-faint' : 'text-gilt'}`}>{i + 1}</span>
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

const HOUR = 48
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

const TASK = 'application/x-agenda-tarea'
const hasTask = (e: DragEvent) => e.dataTransfer.types.includes(TASK)

interface Drag { id: string | null; date: string; start: number; end: number }
type Mode = 'move' | 'resize' | 'create'

/** Minuto actual del reloj, para la línea de «ahora». */
function useNow() {
  const read = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
  const [min, setMin] = useState(read)
  useEffect(() => { const t = setInterval(() => setMin(read()), 30_000); return () => clearInterval(t) }, [])
  return min
}

function Schedule({ monday }: { monday: string }) {
  const { state, update, openDay, hidden } = useStore()
  const days = weekDays(monday)
  const now = today()
  const clock = useNow()
  const [selected, setSelected] = useState(() => (days.includes(now) ? weekday(now) : Math.max(0, days.findIndex(inYear))))
  const [drag, setDrag] = useState<Drag | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const justDragged = useRef(false)
  const touch = useRef<{ x: number; y: number } | null>(null)

  const events = state.events.filter((e) => days.includes(e.date) && !hidden.has(e.category)).sort(byTime)
  const timed = events.filter((e) => e.start)
  const from = Math.min(8, ...timed.map((e) => Math.floor(toMin(e.start) / 60)))
  const to = Math.max(21, ...timed.map((e) => Math.ceil(Math.max(endOf(e), toMin(e.start) + 30) / 60)))
  const hours = Array.from({ length: to - from }, (_, i) => from + i)
  const shown = timed.map((e) => (drag && drag.id === e.id ? { ...e, date: drag.date, start: fromMin(drag.start), end: fromMin(drag.end) } : e)).sort(byTime)
  /** En móvil solo se ve el día elegido; a partir de tablet, los siete. */
  const col = (i: number) => `min-w-0 flex-1 md:block md:border-l md:border-line/70 ${i === selected ? 'block' : 'hidden'} ${inYear(days[i]) ? '' : 'opacity-40'}`

  /** Día y minuto (redondeado a cuartos) bajo el puntero. */
  const locate = (x: number, y: number) => {
    const cols = [...grid.current!.querySelectorAll<HTMLElement>('[data-day]')]
    const rect = grid.current!.getBoundingClientRect()
    const hit = cols.find((c) => { const r = c.getBoundingClientRect(); return r.width > 0 && x >= r.left && x < r.right })
    return { date: hit?.dataset.day, min: from * 60 + Math.round((((y - rect.top) / HOUR) * 60) / 15) * 15 }
  }

  /** La ficha de un evento nuevo se abre junto a la columna de su día. */
  const columnAnchor = (date: string, y: number) => {
    const r = grid.current!.querySelector(`[data-day="${date}"]`)!.getBoundingClientRect()
    return { left: r.left, right: r.right, top: y - 10, height: 20 }
  }

  /** Mover, estirar o crear con el ratón. En táctil se usa el formulario, para no bloquear el desplazamiento. */
  const begin = (e: PointerEvent, mode: Mode, init: Drag) => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    e.stopPropagation()
    const [x0, y0] = [e.clientX, e.clientY]
    const grab = locate(x0, y0).min - init.start
    const top = Math.min(to * 60, 1425)
    let last: Drag | null = null
    const onMove = (ev: globalThis.PointerEvent) => {
      if (!last && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return
      const at = locate(ev.clientX, ev.clientY)
      const next = { ...(last ?? init) }
      if (mode === 'move') {
        const length = init.end - init.start
        next.start = Math.max(from * 60, Math.min(at.min - grab, top - length))
        next.end = next.start + length
        if (at.date && inYear(at.date)) next.date = at.date
      } else if (mode === 'resize') next.end = Math.max(init.start + 15, Math.min(at.min, top))
      else {
        next.start = Math.max(from * 60, Math.min(init.start, at.min))
        next.end = Math.min(top, Math.max(init.start + 15, at.min))
      }
      last = next
      setDrag(next)
    }
    const finish = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', finish)
      window.removeEventListener('keydown', onKey)
      setDrag(null)
      if (last) {
        // El clic que sigue a un arrastre no debe abrir nada.
        justDragged.current = true
        setTimeout(() => { justDragged.current = false })
      }
    }
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') finish() }
    const onUp = () => {
      const result = last
      finish()
      if (!result) return
      const start = fromMin(result.start)
      const end = fromMin(result.end)
      if (mode === 'create') return openDay({ date: result.date, eventId: null, start, end, anchor: columnAnchor(result.date, y0) })
      if (result.date === init.date && result.start === init.start && result.end === init.end) return
      update((s) => {
        const ev = s.events.find((v) => v.id === init.id)
        if (!ev) return
        ev.date = result.date
        ev.start = start
        if (ev.end || mode === 'resize') ev.end = end
      }, mode === 'move' ? `Pasado al ${fmtShort(result.date)}, ${start}` : `Ahora termina a las ${end}`)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', finish)
    window.addEventListener('keydown', onKey)
  }

  /** Soltar una tarea sobre un día la asigna; sobre una hora, además le reserva un bloque. */
  const dropTask = (e: DragEvent, date: string, timedDrop: boolean) => {
    if (!hasTask(e) || !inYear(date)) return
    e.preventDefault()
    setOver(null)
    const task = state.tasks.find((t) => t.id === e.dataTransfer.getData(TASK))
    if (!task) return
    const start = Math.max(0, Math.min(locate(e.clientX, e.clientY).min, 1380))
    update((s) => {
      s.tasks.find((t) => t.id === task.id)!.day = date
      if (timedDrop) s.events.push({ id: uid(), title: task.title, date, start: fromMin(start), end: fromMin(start + 60), category: 'trabajo', notes: '' })
    }, timedDrop ? `Bloque reservado el ${fmtShort(date)}, ${fromMin(start)}` : `Tarea asignada al ${fmtShort(date)}`)
  }
  const dropZone = (key: string, date: string, timedDrop: boolean) => ({
    onDragOver: (e: DragEvent) => { if (hasTask(e) && inYear(date)) { e.preventDefault(); setOver(key) } },
    onDragLeave: () => setOver(null),
    onDrop: (e: DragEvent) => dropTask(e, date, timedDrop),
  })

  return (
    <section aria-label="Horario de la semana" className="overflow-hidden rounded-xl bg-raise shadow-(--shadow)">
      <div className="grid grid-cols-7 gap-1 p-2 md:hidden">
        {days.map((d, i) => (
          <button key={d} disabled={!inYear(d)} aria-pressed={i === selected} aria-label={fmtLong(d)} onClick={() => setSelected(i)}
            className={`flex flex-col items-center rounded-lg py-1.5 transition-colors disabled:opacity-40 ${i === selected ? 'bg-ink text-bg' : d === now ? 'text-gilt' : holidayOn(d) ? 'text-holiday' : ''}`}>
            <span className="text-xs">{WD_SHORT[i]}</span><span className="display text-xl tabular-nums">{Number(d.slice(8))}</span>
            <i className={`size-1 rounded-full ${events.some((e) => e.date === d) ? 'bg-current' : ''}`} />
          </button>
        ))}
      </div>

      <div className="flex">
        <div className="hidden w-14 shrink-0 flex-col justify-end pr-2 pb-2 text-right text-[0.6875rem] leading-tight text-muted md:flex">todo el día</div>
        {days.map((d, i) => {
          const h = hidden.has('festivos') ? undefined : holidayOn(d)
          const chips: { id: string; text: string; color: string; event?: boolean }[] = [
            ...(h ? [{ id: d, text: h.name, color: 'var(--holiday)' }] : []),
            ...state.days.filter((x) => x.date === d && !hidden.has(x.kind === 'cumple' ? 'cumple' : 'festivos')).map((x) => ({ id: x.id, text: x.name, color: x.kind === 'cumple' ? 'var(--birthday)' : 'var(--holiday)' })),
            ...events.filter((e) => e.date === d && !e.start).map((e) => ({ id: e.id, text: e.title, color: `var(--cat-${e.category})`, event: true })),
          ]
          return (
            <div key={d} {...dropZone(`h${d}`, d, false)} className={`${col(i)} px-2 pb-2 transition-colors md:px-1 ${over === `h${d}` ? 'bg-hover' : ''}`}>
              <button disabled={!inYear(d)} onClick={(e) => openDay({ date: d, anchor: e.currentTarget.getBoundingClientRect() })} aria-label={`Abrir ${fmtLong(d)}`}
                className="mt-1.5 mb-1.5 hidden w-full items-center justify-center gap-1.5 rounded-md py-1 transition-colors hover:bg-hover disabled:hover:bg-transparent md:flex">
                <span className={d === now ? 'font-medium text-gilt' : 'text-muted'}>{WD_SHORT[i]}</span>
                <span className={`flex h-8 min-w-8 items-center justify-center rounded-full text-xl tabular-nums ${d === now ? 'bg-gilt font-bold text-white' : h ? 'font-semibold text-holiday' : 'font-medium'}`}>{Number(d.slice(8))}</span>
                {state.stickers[d]?.slice(0, 2).map((e, k) => <span key={k} className="-mx-0.5 text-lg">{e}</span>)}
              </button>
              {chips.map((c) => (
                <button key={c.id} style={{ '--c': c.color } as React.CSSProperties} title={c.text}
                  onClick={(e) => openDay({ date: d, anchor: e.currentTarget.getBoundingClientRect(), ...(c.event ? { eventId: c.id } : {}) })}
                  className="solid mb-0.5 block h-[21px] w-full truncate rounded-[5px] px-1.5 text-left text-xs font-semibold">{c.text}</button>
              ))}
              {state.tasks.filter((t) => t.day === d).map((t) => (
                <div key={t.id} className="flex items-center gap-1.5 px-1 py-0.5 text-xs" title={t.title}>
                  <Check small checked={t.done} label={`${t.title}, ${WEEKDAYS[i].toLowerCase()}`} onChange={() => update((s) => { s.tasks.find((x) => x.id === t.id)!.done = !t.done })} />
                  <span className={`truncate ${t.done ? 'text-muted line-through' : ''}`}>{t.title}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      <div ref={grid}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => {
          // En móvil, deslizar pasa de un día a otro.
          const [dx, dy] = touch.current ? [e.changedTouches[0].clientX - touch.current.x, e.changedTouches[0].clientY - touch.current.y] : [0, 0]
          const next = selected + (dx < 0 ? 1 : -1)
          if (Math.abs(dx) > 60 && Math.abs(dy) < 45 && days[next] && inYear(days[next])) setSelected(next)
        }}
        className={`flex border-t border-line select-none ${drag ? 'cursor-grabbing' : ''}`}>
        <div className="relative w-14 shrink-0" style={{ height: hours.length * HOUR }}>
          {hours.map((h, i) => i > 0 && !(days.includes(now) && Math.abs(clock - h * 60) < 14) && <span key={h} className="absolute right-2 -translate-y-1/2 text-[0.6875rem] text-muted tabular-nums" style={{ top: i * HOUR }}>{h}:00</span>)}
          {days.includes(now) && clock >= from * 60 && clock <= to * 60 && <span className="absolute right-1.5 -translate-y-1/2 text-[0.6875rem] font-bold text-gilt tabular-nums" style={{ top: ((clock - from * 60) / 60) * HOUR }}>{fromMin(clock)}</span>}
        </div>
        {days.map((d, i) => (
          <div key={d} data-day={d} {...dropZone(`g${d}`, d, true)} className={`${col(i)} relative transition-colors ${over === `g${d}` ? 'bg-hover' : i > 4 ? 'md:bg-weekend' : ''}`}
            onPointerDown={(e) => {
              if (!inYear(d)) return
              const min = from * 60 + Math.floor(((e.clientY - e.currentTarget.getBoundingClientRect().top) / HOUR) * 2) * 30
              begin(e, 'create', { id: null, date: d, start: min, end: min + 30 })
            }}
            onClick={(e) => {
              if (!inYear(d) || justDragged.current) return
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top
              const min = Math.max(0, from * 60 + Math.floor((y / HOUR) * 2) * 30)
              openDay({ date: d, eventId: null, start: fromMin(Math.min(min, 1410)), anchor: columnAnchor(d, e.clientY) })
            }}>
            {hours.map((h, k) => k > 0 && <div key={h} className="pointer-events-none absolute inset-x-0 border-t border-line/50" style={{ top: k * HOUR }} />)}
            {layout(shown.filter((e) => e.date === d)).map(({ e, lane, lanes }) => {
              const start = toMin(e.start)
              const top = ((start - from * 60) / 60) * HOUR
              const height = Math.max((endOf(e) - start) / 60, 0.5) * HOUR - 2
              const active = drag?.id === e.id
              const init = { id: e.id, date: e.date, start, end: endOf(e) }
              return (
                <button key={e.id} title={active ? undefined : `${e.start}${e.end ? `–${e.end}` : ''} ${e.title}`}
                  onPointerDown={(ev) => begin(ev, 'move', init)}
                  onClick={(ev) => { ev.stopPropagation(); if (!justDragged.current) openDay({ date: d, eventId: e.id, anchor: ev.currentTarget.getBoundingClientRect() }) }}
                  style={{ ...catVar(e.category), top: top + 1, height, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}
                  className={`chip group/ev absolute flex flex-col items-start justify-start overflow-hidden rounded-[5px] border-l-[3px] border-(--c) px-1.5 py-1 text-left text-xs leading-tight transition-shadow hover:shadow-md ${active ? 'z-[2] cursor-grabbing shadow-xl ring-1 ring-(--c)' : 'cursor-grab'}`}>
                  {active && <span className="whitespace-nowrap tabular-nums">{e.start}{lanes === 1 && `–${fromMin(endOf(e))}`}</span>}
                  <span className={`max-w-full font-medium break-words ${height < 32 ? 'truncate' : ''}`}>{e.title}</span>
                  {height > 55 && lanes === 1 && !active && <span className="tabular-nums">{e.start}{e.end && `–${e.end}`}</span>}
                  <span aria-hidden onPointerDown={(ev) => begin(ev, 'resize', init)} className="absolute inset-x-0 bottom-0 flex h-2 cursor-ns-resize justify-center opacity-0 group-hover/ev:opacity-100">
                    <i className="h-0.5 w-6 rounded-full bg-(--c)" />
                  </span>
                </button>
              )
            })}
            {drag && !drag.id && drag.date === d && (
              <div className="pointer-events-none absolute inset-x-0.5 rounded-md border border-gilt bg-raise/80 px-2 py-1 text-xs font-medium tabular-nums"
                style={{ top: ((drag.start - from * 60) / 60) * HOUR + 1, height: ((drag.end - drag.start) / 60) * HOUR - 2 }}>{fromMin(drag.start)}–{fromMin(drag.end)}</div>
            )}
            {d === now && clock >= from * 60 && clock <= to * 60 && (
              <div className="pointer-events-none absolute inset-x-0 z-[1] border-t-2 border-gilt" style={{ top: ((clock - from * 60) / 60) * HOUR }}>
                <i className="absolute -top-[5px] -left-1 size-2 rounded-full bg-gilt" />
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="border-t border-line px-4 py-2 text-xs text-muted">
        <span className="md:hidden">Pulsa en un hueco para crear un evento.</span>
        <span className="hidden md:inline">Arrastra sobre un hueco para crear un evento, mueve los que ya tienes o estíralos por abajo. También puedes soltar aquí una tarea para reservarle una hora.</span>
      </p>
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
      {tasks.length > 0 && <div className="mb-2"><Progress label="Tareas hechas" value={(tasks.filter((t) => t.done).length / tasks.length) * 100} /></div>}
      {!tasks.length && <Empty>No hay tareas esta semana.</Empty>}
      <ul>
        {tasks.map((t) => (
          <li key={t.id} className="group flex flex-wrap items-center gap-x-3 border-b border-line py-1 last:border-0 sm:flex-nowrap">
            <span draggable title="Arrastra la tarea a un día o a una hora" className="reveal -mr-2 -ml-3 cursor-grab text-muted max-md:hidden"
              onDragStart={(e) => {
                e.dataTransfer.setData(TASK, t.id)
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setDragImage(e.currentTarget.closest('li')!, 12, 16)
              }}><GripVertical size={15} /></span>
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
      <QuickAdd emoji placeholder="Nueva tarea" onAdd={(title) => update((s) => { s.tasks.push({ id: uid(), title, priority, done: false, week: monday, day: '' }) })}>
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

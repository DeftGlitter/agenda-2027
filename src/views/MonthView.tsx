import { Pencil, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CalendarBar } from '../components/CalendarBar'
import { CheckList } from '../components/CheckList'
import { byTime } from '../components/DayDialog'
import { HabitsDialog } from '../components/HabitsDialog'
import { Stickers } from '../components/Stickers'
import { EditableText, Empty, money, MoneyField, Progress, QuickAdd } from '../components/ui'
import { emptyMonth, MAX_HABITS, monthOf, uid } from '../lib/data'
import { addDays, capital, fmtLong, fmtShort, inYear, isoWeek, MONTH_KEYS, monthDays, monthGrid, monthName, startDay, today, WD_MIN, WD_SHORT, weekday, mondayOf } from '../lib/dates'
import { holidayOn } from '../lib/holidays'
import type { Go, Route } from '../lib/route'
import { useStore } from '../store'

export function MonthView({ route, go }: { route: Route; go: Go }) {
  const { state, openDay } = useStore()
  const { month } = route
  const i = MONTH_KEYS.indexOf(month)
  const data = state.months[month] ?? emptyMonth()
  const base = startDay()
  const [selected, setSelected] = useState(base.startsWith(month) ? base : `${month}-01`)
  const move = (n: number) => { const m = MONTH_KEYS[i + n]; if (m) go({ month: m }) }
  return (
    <>
      <CalendarBar title={monthName(month)} light="2027" route={route} go={go}
        onPrev={i > 0 ? () => move(-1) : undefined} onNext={i < 11 ? () => move(1) : undefined}
        onToday={() => { setSelected(base); go({ month: base.slice(0, 7) }) }}
        onAdd={(e) => openDay({ date: selected, eventId: null, anchor: e.currentTarget.getBoundingClientRect() })} />
      <Calendar month={month} go={go} selected={selected} onSelect={setSelected} onMove={move} />
      <DayList date={selected} />
      <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
        <section className="panel">
          <h2 className="mb-1.5 text-base font-semibold">Proyectos activos del mes</h2>
          <CheckList items={data.projects} pick={(s) => monthOf(s, month).projects} placeholder="Nuevo proyecto" empty="Apunta en qué vas a centrarte este mes." />
        </section>
        <Budget month={month} />
      </div>
      <Habits month={month} />
    </>
  )
}

interface Item { id: string; text: string; color: string; time: string; kind: 'fixed' | 'day' | 'event' }

/** Todo lo que se ve en un día, primero lo de día completo. */
function useItems() {
  const { state, hidden } = useStore()
  return (d: string): Item[] => {
    const h = hidden.has('festivos') ? undefined : holidayOn(d)
    return [
      ...(h ? [{ id: h.date, text: h.name, color: 'var(--holiday)', time: '', kind: 'fixed' as const }] : []),
      ...state.days.filter((x) => x.date === d && !hidden.has(x.kind === 'cumple' ? 'cumple' : 'festivos'))
        .map((x) => ({ id: x.id, text: x.name, color: x.kind === 'cumple' ? 'var(--birthday)' : 'var(--holiday)', time: '', kind: 'day' as const })),
      ...state.events.filter((e) => e.date === d && !hidden.has(e.category)).sort(byTime)
        .map((x) => ({ id: x.id, text: x.title, color: `var(--cat-${x.category})`, time: x.start, kind: 'event' as const })),
    ]
  }
}
const colorVar = (c: string) => ({ '--c': c }) as React.CSSProperties

function useWindowHeight() {
  const [h, setH] = useState(window.innerHeight)
  useEffect(() => {
    const on = () => setH(window.innerHeight)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return h
}

function Calendar({ month, go, selected, onSelect, onMove }: { month: string; go: Go; selected: string; onSelect: (d: string) => void; onMove: (n: number) => void }) {
  const { state, update, openDay } = useStore()
  const itemsOf = useItems()
  const now = today()
  const height = useWindowHeight()
  const [dragged, setDragged] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const first = mondayOf(`${month}-01`)
  const rows = monthGrid(month).length
  // La rejilla ocupa la ventana, y en cada día caben tantas líneas como permita su altura.
  const rowHeight = Math.max(104, Math.floor((height - 165) / rows))
  const room = Math.floor((rowHeight - 36) / 22)

  const drop = (date: string) => {
    const item = [...state.events, ...state.days].find((x) => x.id === dragged)
    setDragged(null)
    setOver(null)
    if (!item || item.date === date) return
    update((s) => { [...s.events, ...s.days].find((x) => x.id === item.id)!.date = date }, `Pasado al ${fmtShort(date)}`)
  }
  return (
    <section aria-label="Calendario del mes" className="overflow-hidden rounded-xl bg-raise shadow-(--shadow) select-none"
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
      onTouchEnd={(e) => {
        const [dx, dy] = touch.current ? [e.changedTouches[0].clientX - touch.current.x, e.changedTouches[0].clientY - touch.current.y] : [0, 0]
        if (Math.abs(dx) > 60 && Math.abs(dy) < 45) onMove(dx < 0 ? 1 : -1)
      }}>
      <div className="grid grid-cols-7 border-b border-line text-xs font-medium text-muted">
        {WD_SHORT.map((d) => <span key={d} className="py-2 text-center md:pr-3 md:text-right">{d}</span>)}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: rows * 7 }, (_, i) => {
          const d = addDays(first, i)
          const wd = i % 7
          const line = `${i >= 7 ? 'border-t' : ''} border-line/70 ${wd ? 'md:border-l' : ''}`
          const n = Number(d.slice(8))
          if (!inYear(d)) return <div key={d} className={`${line} flex h-14 justify-center p-1.5 text-faint tabular-nums md:h-(--row) md:justify-end md:pr-3 ${wd > 4 ? 'md:bg-weekend' : ''}`} style={{ '--row': `${rowHeight}px` } as React.CSSProperties}>{n}</div>
          const inside = d.startsWith(month)
          const items = itemsOf(d)
          // Las pegatinas ocupan una línea y media al pie del día.
          const lines = Math.max(2, room - (state.stickers[d] ? 1 : 0))
          const shown = items.length > lines ? items.slice(0, lines - 1) : items
          const red = items.some((x) => x.color === 'var(--holiday)')
          return (
            <div key={d} data-date={d} style={{ '--row': `${rowHeight}px` } as React.CSSProperties}
              onClick={(e) => {
                onSelect(d)
                if (window.innerWidth >= 768) openDay({ date: d, anchor: e.currentTarget.getBoundingClientRect() })
              }}
              onDragOver={(e) => { if (dragged) { e.preventDefault(); setOver(d) } }} onDrop={(e) => { e.preventDefault(); drop(d) }}
              className={`${line} group/cell relative flex h-14 min-w-0 cursor-pointer flex-col items-center gap-px p-1 transition-colors md:h-(--row) md:items-stretch md:px-1.5 md:hover:bg-hover/50 ${over === d ? 'bg-hover ring-2 ring-gilt ring-inset' : wd > 4 ? 'md:bg-weekend' : ''} ${inside ? '' : 'opacity-45'}`}>
              <div className="flex shrink-0 items-center justify-between md:mb-0.5">
                {wd === 0 || d === first
                  ? <button className="hidden rounded px-1 text-[0.6875rem] text-muted opacity-0 transition-opacity group-hover/cell:opacity-100 hover:text-accent focus-visible:opacity-100 md:block" aria-label={`Ver semana ${isoWeek(d)}`} onClick={(e) => { e.stopPropagation(); go({ view: 'semana', week: d }) }}>Semana {isoWeek(d)}</button>
                  : <span className="hidden md:block" />}
                <button aria-label={`${fmtLong(d)}${items.length ? `: ${items.map((x) => x.text).join(', ')}` : ''}`}
                  className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-[0.9375rem] tabular-nums ${d === now ? 'bg-gilt font-bold text-white' : d === selected ? 'max-md:bg-ink max-md:font-semibold max-md:text-bg' : ''} ${d !== now && !(d === selected) && red ? 'font-semibold text-holiday' : d !== now && red ? 'font-semibold md:text-holiday' : wd > 4 && d !== now ? 'text-muted' : ''}`}>
                  {n}{n === 1 && !inside && <span className="ml-1 hidden md:inline">{fmtShort(d).split(' ')[1]}</span>}
                </button>
              </div>
              {shown.map((x) => (
                <span key={x.id} style={colorVar(x.color)} title={`${x.time ? `${x.time} ` : ''}${x.text}`} draggable={x.kind !== 'fixed'}
                  onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.text); setDragged(x.id) }}
                  onDragEnd={() => { setDragged(null); setOver(null) }}
                  onClick={(e) => { if (x.kind === 'event') { e.stopPropagation(); openDay({ date: d, eventId: x.id, anchor: e.currentTarget.getBoundingClientRect() }) } }}
                  className={`item hidden h-[21px] shrink-0 items-center gap-1.5 rounded-[5px] px-1.5 text-xs md:flex ${x.time ? 'transition-colors hover:bg-hover' : 'solid font-semibold'} ${x.kind !== 'fixed' ? 'cursor-grab active:cursor-grabbing' : ''} ${dragged === x.id ? 'opacity-40' : ''}`}>
                  {x.time && <i className="size-2 shrink-0 rounded-full bg-(--c)" />}
                  <span className="min-w-0 flex-1 truncate font-medium">{x.text}</span>
                  {x.time && <span className="hidden shrink-0 text-[0.6875rem] text-muted tabular-nums xl:inline">{x.time}</span>}
                </span>
              ))}
              {items.length > shown.length && <span className="hidden px-1.5 text-xs font-medium text-muted md:block">{items.length - shown.length} más</span>}
              {state.stickers[d] && <span aria-hidden className="pointer-events-none absolute max-md:top-0 max-md:right-0 max-md:text-sm md:right-2 md:bottom-1 md:text-2xl">{state.stickers[d].slice(0, window.innerWidth < 768 ? 1 : 4).join('')}</span>}
              <span className="flex gap-0.5 md:hidden">
                {items.slice(0, 4).map((x) => <i key={x.id} className="size-1.5 rounded-full" style={{ background: x.color }} />)}
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** En el móvil, la agenda del día elegido aparece bajo el calendario. */
function DayList({ date }: { date: string }) {
  const { openDay } = useStore()
  const items = useItems()(date)
  return (
    <section aria-label="Día elegido" className="mt-5 md:hidden">
      <div className="mb-1 flex items-center justify-between gap-2"><h2 className="text-base font-semibold">{capital(fmtLong(date))}</h2><Stickers date={date} /></div>
      {!items.length && <Empty>Nada previsto. Pulsa + para añadir algo.</Empty>}
      <ul className="divide-y divide-line">
        {items.map((x) => (
          <li key={x.id}>
            <button style={colorVar(x.color)} onClick={() => openDay(x.kind === 'event' ? { date, eventId: x.id } : { date })} className="flex w-full items-center gap-3 py-2.5 text-left">
              <i className="h-8 w-1 shrink-0 rounded-full bg-(--c)" /><span className="min-w-0 flex-1 font-medium break-words">{x.text}</span>
              <span className="text-muted tabular-nums">{x.time || 'Todo el día'}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Budget({ month }: { month: string }) {
  const { state, update } = useStore()
  const b = (state.months[month] ?? emptyMonth()).budget
  const spent = b.expenses.reduce((a, x) => a + x.spent, 0)
  const planned = b.expenses.reduce((a, x) => a + x.planned, 0)
  const left = b.income - spent - b.saved
  const set = (field: 'income' | 'goal' | 'saved') => (n: number) => update((s) => { monthOf(s, month).budget[field] = n })
  const setExpense = (id: string, patch: object) => update((s) => { Object.assign(monthOf(s, month).budget.expenses.find((x) => x.id === id)!, patch) })
  return (
    <section className="panel">
      <h2 className="mb-1.5 text-base font-semibold">Presupuesto y ahorro</h2>
      <div className="space-y-0.5">
        {([['income', 'Ingresos'], ['goal', 'Objetivo de ahorro'], ['saved', 'Ya ahorrado']] as const).map(([f, name]) => (
          <div key={f} className="flex items-center justify-between gap-3">
            <span className="text-muted">{name}</span>
            <MoneyField label={name} value={b[f]} onSave={set(f)} className="plain !w-28" />
          </div>
        ))}
      </div>
      {b.goal > 0 && (
        <div className="mt-2">
          <Progress label="Ahorro conseguido" value={(b.saved / b.goal) * 100} />
          <p className="mt-1.5 text-xs text-muted">{b.saved >= b.goal ? 'Objetivo de ahorro cumplido' : `Faltan ${money(b.goal - b.saved)} para el objetivo`}</p>
        </div>
      )}

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem_1.5rem] gap-x-1.5 border-t border-line pt-3 text-xs text-muted">
        <span>Gasto</span><span className="px-0.5 text-right">Previsto</span><span className="px-0.5 text-right">Real</span>
      </div>
      {!b.expenses.length && <Empty>Añade tus categorías de gasto.</Empty>}
      {b.expenses.map((x) => {
        const over = x.spent > x.planned
        return (
          <div key={x.id} className="group grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem_1.5rem] items-center gap-x-1.5 pb-1.5">
            <EditableText label="Categoría de gasto" value={x.name} className="text-ellipsis" onSave={(name) => setExpense(x.id, { name })} />
            <MoneyField label={`Previsto en ${x.name}`} value={x.planned} onSave={(planned) => setExpense(x.id, { planned })} className="plain !mx-0 !px-0.5" />
            <MoneyField label={`Gasto real en ${x.name}`} value={x.spent} onSave={(n) => setExpense(x.id, { spent: n })} className={`plain !mx-0 !px-0.5 ${over ? 'font-semibold !text-holiday' : ''}`} />
            <button className="icon-btn reveal !size-6" aria-label={`Eliminar ${x.name}`}
              onClick={() => update((s) => { const m = monthOf(s, month).budget; m.expenses = m.expenses.filter((e) => e.id !== x.id) }, 'Gasto eliminado')}><X size={14} /></button>
            <div className="col-span-3"><Progress label={`Gastado en ${x.name}`} value={x.planned ? (x.spent / x.planned) * 100 : x.spent ? 100 : 0} over={over} /></div>
          </div>
        )
      })}
      {b.expenses.length > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)_3.75rem_3.75rem_1.5rem] gap-x-1.5 border-t border-line pt-1.5 font-medium tabular-nums">
          <span>Total</span><span className="px-0.5 text-right">{money(planned)}</span><span className="px-0.5 text-right">{money(spent)}</span>
        </div>
      )}
      <QuickAdd placeholder="Nueva categoría" onAdd={(name) => update((s) => { monthOf(s, month).budget.expenses.push({ id: uid(), name, planned: 0, spent: 0 }) })} />
      <p className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-muted">Disponible</span>
        <span className={`display text-3xl tabular-nums ${left < 0 ? 'text-holiday' : ''}`}>{money(left)}</span>
      </p>
    </section>
  )
}

function Habits({ month }: { month: string }) {
  const { state, update } = useStore()
  const days = monthDays(month)
  const [editing, setEditing] = useState(false)
  const now = today()
  const mark = (id: string, d: string, on: boolean) => update((s) => {
    const log = (s.habitLog[id] ??= [])
    const at = log.indexOf(d)
    if (on && at < 0) log.push(d)
    if (!on && at >= 0) log.splice(at, 1)
  })
  // Con el ratón pulsado se pintan (o borran) varios días seguidos del mismo hábito.
  const paint = useRef<{ id: string; on: boolean } | null>(null)
  useEffect(() => {
    const stop = () => setTimeout(() => { paint.current = null })
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    return () => { window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop) }
  }, [])
  /** Racha: días seguidos hasta el último marcado del mes. */
  const streak = (log: Set<string>) => {
    let d = days.findLast((x) => log.has(x))
    let n = 0
    while (d && log.has(d)) { n++; d = addDays(d, -1) }
    return n
  }
  return (
    <section className="panel mt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Hábitos</h2>
        <button className="btn !px-2 !py-1" onClick={() => setEditing(true)}><Pencil size={14} />Editar</button>
      </div>
      {editing && <HabitsDialog onClose={() => setEditing(false)} />}
      <p className="mb-2 text-muted">Marca cada día que cumplas, o arrastra el ratón para marcar varios seguidos.</p>
      {!state.habits.length && <Empty>Empieza con uno o dos hábitos fáciles de mantener.</Empty>}
      {state.habits.length > 0 && (
        <div className="-mx-5 overflow-x-auto px-5 pb-1">
          <table className="w-full border-separate border-spacing-0 select-none">
            <thead>
              <tr className="text-xs text-muted">
                <th className="sticky left-0 z-[1] bg-raise text-left font-normal">Hábito</th>
                {days.map((d) => (
                  <th key={d} className={`px-0 pb-1 text-center font-normal tabular-nums ${d === now ? 'font-semibold text-accent' : ''}`}>
                    <span className="block">{WD_MIN[weekday(d)]}</span>{Number(d.slice(8))}
                  </th>
                ))}
                <th className="pl-3 text-right font-normal">Mes</th><th className="pl-3 text-right font-normal">Racha</th><th />
              </tr>
            </thead>
            <tbody>
              {state.habits.map((h) => {
                const log = new Set(state.habitLog[h.id])
                const count = days.filter((d) => log.has(d)).length
                return (
                  <tr key={h.id} className="group">
                    <td className="sticky left-0 z-[1] w-36 min-w-36 bg-raise pr-2 md:w-44 md:min-w-44">
                      <EditableText label="Hábito" value={h.name} className="!mx-0 !px-0 text-ellipsis" onSave={(name) => update((s) => { s.habits.find((x) => x.id === h.id)!.name = name })} />
                    </td>
                    {days.map((d) => {
                      const on = log.has(d)
                      return (
                        <td key={d} className="p-0 text-center">
                          <button role="checkbox" aria-checked={on} aria-label={`${h.name}, ${fmtLong(d)}`} 
                            onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button === 0) { paint.current = { id: h.id, on: !on }; mark(h.id, d, !on) } }}
                            onPointerEnter={() => { if (paint.current?.id === h.id) mark(h.id, d, paint.current.on) }}
                            onClick={() => { if (!paint.current) mark(h.id, d, !on) }}
                            className="flex h-8 w-full min-w-7 items-center justify-center rounded md:min-w-5">
                            <span className={`flex size-[18px] items-center justify-center rounded-[5px] border text-[11px] font-bold ${on ? 'pop border-gilt bg-gilt text-white' : weekday(d) > 4 ? 'border-line bg-tint hover:border-gilt' : 'border-line hover:border-gilt'}`}>{on && '✓'}</span>
                          </button>
                        </td>
                      )
                    })}
                    <td className="pl-3 text-right whitespace-nowrap tabular-nums">{count}<span className="text-muted">/{days.length}</span></td>
                    <td className="pl-3 text-right whitespace-nowrap tabular-nums">{streak(log)} d</td>
                    <td><button className="icon-btn reveal" aria-label={`Eliminar hábito ${h.name}`}
                      onClick={() => update((s) => { s.habits = s.habits.filter((x) => x.id !== h.id); delete s.habitLog[h.id] }, 'Hábito eliminado')}><Trash2 size={14} /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {state.habits.length < MAX_HABITS
        ? <div className="max-w-md"><QuickAdd placeholder="Nuevo hábito" onAdd={(name) => update((s) => { const id = uid(); s.habits.push({ id, name }); s.habitLog[id] = [] })} /></div>
        : <p className="mt-2 text-xs text-muted">Has llegado al máximo de {MAX_HABITS} hábitos.</p>}
    </section>
  )
}

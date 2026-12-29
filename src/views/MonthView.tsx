import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CheckList } from '../components/CheckList'
import { byTime } from '../components/DayDialog'
import { EditableText, Empty, Header, money, MoneyField, Progress, QuickAdd } from '../components/ui'
import { emptyMonth, MAX_HABITS, monthOf, uid } from '../lib/data'
import { addDays, fmtLong, fmtShort, isoWeek, MONTH_KEYS, monthDays, monthGrid, monthName, startDay, today, WD_MIN, WD_SHORT, weekday, mondayOf } from '../lib/dates'
import { holidayOn } from '../lib/holidays'
import type { Go } from '../lib/route'
import { useStore } from '../store'

export function MonthView({ month, go }: { month: string; go: Go }) {
  const { state, openDay } = useStore()
  const i = MONTH_KEYS.indexOf(month)
  const data = state.months[month] ?? emptyMonth()
  const events = state.events.filter((e) => e.date.startsWith(month))
  return (
    <>
      <Header title={`${monthName(month)} 2027`} sub={`${events.length} ${events.length === 1 ? 'evento' : 'eventos'}`}>
        <button className="icon-btn" aria-label="Mes anterior" disabled={i === 0} onClick={() => go({ month: MONTH_KEYS[i - 1] })}><ChevronLeft size={18} /></button>
        <button className="btn" onClick={() => go({ month: startDay().slice(0, 7) })}>Hoy</button>
        <button className="icon-btn" aria-label="Mes siguiente" disabled={i === 11} onClick={() => go({ month: MONTH_KEYS[i + 1] })}><ChevronRight size={18} /></button>
        <button className="btn btn-main ml-2" onClick={() => openDay({ date: startDay().startsWith(month) ? startDay() : `${month}-01`, eventId: null })}><Plus size={16} />Añadir</button>
      </Header>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Calendar month={month} go={go} />
        <div className="grid content-start gap-6 md:grid-cols-2 xl:grid-cols-1">
          <section className="panel">
            <h2 className="mb-1.5 text-base font-semibold">Proyectos activos del mes</h2>
            <CheckList items={data.projects} pick={(s) => monthOf(s, month).projects} placeholder="Nuevo proyecto" empty="Apunta en qué vas a centrarte este mes." />
          </section>
          <Budget month={month} />
        </div>
      </div>
      <Habits month={month} />
    </>
  )
}

function Calendar({ month, go }: { month: string; go: Go }) {
  const { state, update, openDay } = useStore()
  const now = today()
  const [dragged, setDragged] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const drop = (date: string) => {
    const item = [...state.events, ...state.days].find((x) => x.id === dragged)
    setDragged(null)
    setOver(null)
    if (!item || item.date === date) return
    update((s) => { [...s.events, ...s.days].find((x) => x.id === item.id)!.date = date }, `Pasado al ${fmtShort(date)}`)
  }
  return (
    <section aria-label="Calendario del mes" className="min-w-0 self-start select-none">
      <div className="grid grid-cols-7 text-xs text-muted md:grid-cols-[2rem_repeat(7,minmax(0,1fr))]">
        <span className="hidden md:block" />
        {WD_SHORT.map((d) => <span key={d} className="pb-2 text-center md:pl-2 md:text-left">{d}</span>)}
      </div>
      <div className="border-b border-line">
        {monthGrid(month).map((row) => {
          const first = row.find(Boolean)!
          return (
            <div key={first} className="grid grid-cols-7 border-t border-line md:grid-cols-[2rem_repeat(7,minmax(0,1fr))]">
              <button className="hidden rounded pt-2 text-left align-top text-xs text-muted hover:text-accent md:block" title="Ver la semana"
                aria-label={`Ver semana ${isoWeek(first)}`} onClick={() => go({ view: 'semana', week: mondayOf(first) })}>
                <span className="block h-full">S{isoWeek(first)}</span></button>
              {row.map((d, i) => {
                if (!d) return <div key={i} className="min-h-14 md:min-h-26 xl:min-h-36" />
                const h = holidayOn(d)
                const custom = state.days.filter((x) => x.date === d)
                const events = state.events.filter((e) => e.date === d).sort(byTime)
                const red = h || custom.some((x) => x.kind === 'local')
                const all = [
                  ...(h ? [{ id: h.date, text: h.name, color: 'var(--holiday)', time: '', kind: 'fixed' }] : []),
                  ...custom.map((x) => ({ id: x.id, text: x.name, color: x.kind === 'cumple' ? 'var(--birthday)' : 'var(--holiday)', time: '', kind: 'day' })),
                  ...events.map((x) => ({ id: x.id, text: x.title, color: `var(--cat-${x.category})`, time: x.start, kind: 'event' })),
                ]
                const shown = all.length > 3 ? all.slice(0, 2) : all
                return (
                  <div key={d} data-date={d} onClick={() => openDay({ date: d })}
                    onDragOver={(e) => { if (dragged) { e.preventDefault(); setOver(d) } }} onDrop={(e) => { e.preventDefault(); drop(d) }}
                    className={`group/cell relative flex cursor-pointer transition-colors min-h-14 min-w-0 flex-col items-center gap-0.5 p-1 text-left hover:bg-hover md:min-h-26 xl:min-h-36 md:items-stretch md:border-l md:border-line ${over === d ? 'bg-hover ring-2 ring-gilt ring-inset' : i > 4 ? 'md:bg-tint' : ''}`}>
                    <button aria-label={`${fmtLong(d)}${all.length ? `: ${all.map((x) => x.text).join(', ')}` : ''}`} className={`flex size-7 items-center justify-center rounded-md text-[0.9375rem] font-medium tabular-nums ${d === now ? 'bg-accent font-semibold text-on-accent' : red ? 'font-semibold text-holiday' : i > 4 ? 'text-muted' : ''}`}>{Number(d.slice(8))}</button>
                    <Plus size={14} aria-hidden className="absolute top-2.5 right-2 hidden text-gilt opacity-0 transition-opacity group-hover/cell:opacity-100 md:block" />
                    {shown.map((x) => (
                      <span key={x.id} style={{ '--c': x.color } as React.CSSProperties} title={x.text} draggable={x.kind !== 'fixed'}
                        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.text); setDragged(x.id) }}
                        onDragEnd={() => { setDragged(null); setOver(null) }}
                        onClick={(e) => { if (x.kind === 'event') { e.stopPropagation(); openDay({ date: d, eventId: x.id }) } }}
                        className={`chip hidden ${x.kind !== 'fixed' ? 'cursor-grab transition hover:brightness-95 active:cursor-grabbing' : ''} ${dragged === x.id ? 'opacity-40' : ''} truncate rounded px-1.5 py-0.5 text-xs font-medium md:block`}>
                        {x.time && <span className="mr-1 font-normal tabular-nums">{x.time}</span>}{x.text}
                      </span>
                    ))}
                    {all.length > shown.length && <span className="hidden px-1.5 text-xs text-muted md:block">y {all.length - shown.length} más</span>}
                    <span className="flex gap-0.5 md:hidden">
                      {all.slice(0, 4).map((x) => <i key={x.id} className="size-1.5 rounded-full" style={{ background: x.color }} />)}
                    </span>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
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
      <h2 className="text-base font-semibold">Hábitos</h2>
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
                            <span className={`flex size-[18px] items-center justify-center rounded-[5px] border text-[11px] font-bold ${on ? 'pop border-accent bg-accent text-on-accent' : weekday(d) > 4 ? 'border-line bg-tint hover:border-accent' : 'border-line hover:border-accent'}`}>{on && '✓'}</span>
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
        : <p className="mt-2 text-xs text-muted">Tienes 5 hábitos, el máximo. Elimina uno para añadir otro.</p>}
    </section>
  )
}

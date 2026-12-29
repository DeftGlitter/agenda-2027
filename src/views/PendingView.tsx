import { CalendarCheck, CalendarRange, Trash2 } from 'lucide-react'
import { Check, EditableText, Empty, Header, QuickAdd } from '../components/ui'
import { PriorityPicker, PriorityTag, RANK } from '../components/Priority'
import { EmojiButton, withEmoji } from '../components/Emoji'
import { uid } from '../lib/data'
import { fmtDay, inYear, mondayOf, startDay, weekLabel } from '../lib/dates'
import { useState } from 'react'
import type { Priority } from '../types'
import { useStore } from '../store'

export function PendingView() {
  const { state, update } = useStore()
  const day = startDay()
  const week = mondayOf(day)
  const [priority, setPriority] = useState<Priority>('media')
  const open = state.pending.filter((x) => !x.done).sort((a, b) => RANK[a.priority] - RANK[b.priority])
  const done = state.pending.filter((x) => x.done)
  const late = state.tasks.filter((t) => !t.done && (t.week < week || (t.day && t.day < day))).sort((a, b) => (a.day || a.week).localeCompare(b.day || b.week))
  /** Pasa un pendiente a la semana (o al día) como tarea. */
  const plan = (id: string, toDay: boolean) => update((s) => {
    const item = s.pending.find((x) => x.id === id)!
    s.pending = s.pending.filter((x) => x.id !== id)
    s.tasks.push({ id: uid(), title: item.text, priority: item.priority, done: false, week, day: toDay ? day : '' })
  }, toDay ? `Pasado al ${fmtDay(day)}` : 'Pasado a las tareas de la semana')
  const patch = (id: string, p: object) => update((s) => { Object.assign(s.pending.find((x) => x.id === id)!, p) })
  const row = (x: (typeof open)[number]) => (
    <li key={x.id} className="group flex flex-wrap items-center gap-x-3 border-b border-line py-1 last:border-0 sm:flex-nowrap">
      <Check checked={x.done} label={x.text} onChange={() => patch(x.id, { done: !x.done })} />
      <EditableText label="Pendiente" value={x.text} className={`flex-1 ${x.done ? '!text-muted line-through' : 'font-medium'}`} onSave={(text) => patch(x.id, { text })} />
      <div className="flex shrink-0 items-center max-sm:w-full max-sm:justify-end">
        <span className="mr-1 max-sm:mr-auto max-sm:ml-[30px]"><PriorityTag value={x.priority} label={`Prioridad de ${x.text}`} faded={x.done} onChange={(p) => patch(x.id, { priority: p })} /></span>
        {!x.done && (
          <>
            <button className="btn !px-2 !py-1 text-xs text-muted" onClick={() => plan(x.id, true)}><CalendarCheck size={15} />Hoy</button>
            <button className="btn !px-2 !py-1 text-xs text-muted" onClick={() => plan(x.id, false)}><CalendarRange size={15} />Semana</button>
            <EmojiButton onPick={(e) => patch(x.id, { text: withEmoji(x.text, e) })} />
          </>
        )}
        <button className="icon-btn" aria-label={`Eliminar ${x.text}`} onClick={() => update((s) => { s.pending = s.pending.filter((p) => p.id !== x.id) }, 'Pendiente eliminado')}><Trash2 size={15} /></button>
      </div>
    </li>
  )
  return (
    <div className="mx-auto max-w-3xl">
      <Header title="Cosas pendientes" sub="Todo lo que no tiene fecha todavía. Cuando toque, pásalo a hoy o a la semana." />
      <section className="panel" aria-label="Pendientes">
        <QuickAdd emoji placeholder="Nuevo pendiente" onAdd={(text) => update((s) => { s.pending.unshift({ id: uid(), text, done: false, priority }) })}>
          <div className="order-last w-full"><PriorityPicker value={priority} onChange={setPriority} /></div>
        </QuickAdd>
        <ul className="mt-3">{open.map(row)}</ul>
        {!open.length && <Empty>No tienes nada pendiente.</Empty>}
      </section>
      {late.length > 0 && (
        <section className="panel mt-6" aria-label="Tareas atrasadas">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Tareas atrasadas</h2>
            <button className="btn btn-line !py-1" onClick={() => update((s) => {
              for (const t of s.tasks) if (late.some((l) => l.id === t.id)) Object.assign(t, { week, day })
            }, `Tareas pasadas al ${fmtDay(day)}`)}>Pasar todas a hoy</button>
          </div>
          <ul>
            {late.map((t) => (
              <li key={t.id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                <Check checked={false} label={t.title} onChange={() => update((s) => { s.tasks.find((x) => x.id === t.id)!.done = true }, 'Tarea completada')} />
                <span className="min-w-0 flex-1 font-medium break-words">{t.title}<span className="block text-xs font-normal text-muted">{t.day && inYear(t.day) ? fmtDay(t.day) : weekLabel(t.week)}</span></span>
                <PriorityTag value={t.priority} />
                <button className="btn !px-2 !py-1 text-xs text-muted" onClick={() => update((s) => { Object.assign(s.tasks.find((x) => x.id === t.id)!, { week, day }) }, `Pasada al ${fmtDay(day)}`)}><CalendarCheck size={15} />Hoy</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {done.length > 0 && (
        <details className="mt-6">
          <summary className="rounded px-1 py-1 font-medium text-muted hover:text-ink">Hechas ({done.length})</summary>
          <ul className="mt-1 px-1">{done.map(row)}</ul>
          <button className="btn mt-2 text-muted" onClick={() => update((s) => { s.pending = s.pending.filter((x) => !x.done) }, 'Hechas eliminadas')}>Vaciar hechas</button>
        </details>
      )}
    </div>
  )
}

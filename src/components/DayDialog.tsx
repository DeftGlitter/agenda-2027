import { Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CATEGORIES, catVar, uid } from '../lib/data'
import { capital, FIRST_DAY, fmtLong, fromMin, inYear, LAST_DAY, mondayOf, toMin } from '../lib/dates'
import { holidayOn } from '../lib/holidays'
import type { Go } from '../lib/route'
import { useStore, type DayRequest } from '../store'
import type { CalEvent, Category, DayKind } from '../types'
import { EmojiButton, withEmoji } from './Emoji'
import { Stickers } from './Stickers'
import { Modal } from './ui'

type Kind = 'evento' | DayKind
const KINDS: { id: Kind; name: string }[] = [
  { id: 'evento', name: 'Evento' },
  { id: 'cumple', name: 'Cumpleaños' },
  { id: 'local', name: 'Festivo local' },
]

export const byTime = (a: CalEvent, b: CalEvent) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title)

export function DayDialog({ request, go }: { request: DayRequest; go: Go }) {
  const { state, update, openDay } = useStore()
  const { date, eventId, anchor } = request
  const close = () => openDay(null)
  const editing = state.events.find((e) => e.id === eventId)

  if (eventId !== undefined)
    return (
      <Modal title={editing ? 'Editar evento' : 'Añadir a la agenda'} onClose={close} anchor={anchor}>
        <EventForm request={request} event={editing} onDone={close} />
      </Modal>
    )

  const holiday = holidayOn(date)
  const custom = state.days.filter((d) => d.date === date)
  const events = state.events.filter((e) => e.date === date).sort(byTime)
  const tasks = state.tasks.filter((t) => t.day === date)
  return (
    <Modal title={capital(fmtLong(date))} onClose={close} anchor={anchor}>
      <div className="-mt-1 mb-2 -ml-1.5"><Stickers date={date} /></div>
      <div className="space-y-1">
        {holiday && (
          <p className="font-medium text-holiday">{holiday.name}{holiday.note && <span className="font-normal text-muted"> · {holiday.note}</span>}</p>
        )}
        {custom.map((d) => (
          <div key={d.id} className="flex items-center justify-between">
            <p className={`font-medium ${d.kind === 'cumple' ? 'text-birthday' : 'text-holiday'}`}>{d.name}</p>
            <button className="icon-btn" aria-label={`Eliminar ${d.name}`}
              onClick={() => update((s) => { s.days = s.days.filter((x) => x.id !== d.id) }, 'Fecha eliminada')}><Trash2 size={15} /></button>
          </div>
        ))}
        {events.map((e) => (
          <button key={e.id} style={catVar(e.category)} onClick={() => openDay({ date, eventId: e.id, anchor })}
            className="chip flex w-full items-baseline gap-3 rounded-md px-3 py-2 text-left hover:brightness-95">
            <span className="w-20 shrink-0 text-xs tabular-nums">{e.start ? `${e.start}${e.end ? `–${e.end}` : ''}` : 'Todo el día'}</span>
            <span className="font-medium break-words">{e.title}</span>
          </button>
        ))}
        {tasks.length > 0 && <p className="pt-2 text-muted">Tareas: {tasks.map((t) => t.title).join(', ')}</p>}
        {!holiday && !custom.length && !events.length && !tasks.length && <p className="text-muted">No hay nada previsto.</p>}
      </div>
      <div className="mt-5 flex justify-between gap-2">
        <button className="btn btn-line" onClick={() => { go({ view: 'semana', week: mondayOf(date) }); close() }}>Ver semana</button>
        <button className="btn btn-main" onClick={() => openDay({ date, eventId: null, anchor })}><Plus size={16} />Añadir</button>
      </div>
    </Modal>
  )
}

function EventForm({ request, event, onDone }: { request: DayRequest; event?: CalEvent; onDone: () => void }) {
  const { update, toggleCalendar } = useStore()
  const [kind, setKind] = useState<Kind>('evento')
  const [title, setTitle] = useState(event?.title ?? '')
  const [date, setDate] = useState(event?.date ?? request.date)
  const initialStart = event ? event.start : (request.start ?? '')
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(event ? event.end : request.end ? request.end : initialStart ? fromMin(Math.min(toMin(initialStart) + 60, 1439)) : '')
  const [category, setCategory] = useState<Category>(event?.category ?? 'personal')
  const [notes, setNotes] = useState(event?.notes ?? '')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = title.trim()
    if (!name) return setError('Escribe un nombre.')
    if (!inYear(date)) return setError('Elige una fecha de 2027.')
    // Lo que se acaba de guardar tiene que verse, aunque su calendario estuviera oculto.
    toggleCalendar(kind === 'evento' ? category : kind === 'local' ? 'festivos' : 'cumple', true)
    if (kind !== 'evento') {
      update((s) => { s.days.push({ id: uid(), name, date, kind }) })
      return onDone()
    }
    if (end && !start) return setError('Indica también la hora de inicio.')
    if (end && end <= start) return setError('La hora de fin tiene que ser posterior a la de inicio.')
    const fields = { title: name, date, start, end, category, notes: notes.trim() }
    update((s) => {
      const current = s.events.find((x) => x.id === event?.id)
      if (current) Object.assign(current, fields)
      else s.events.push({ id: uid(), ...fields })
    })
    onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {!event && (
        <div role="radiogroup" aria-label="Tipo" className="flex rounded-lg bg-hover p-0.5">
          {KINDS.map((k) => (
            <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)}
              className={`flex-1 rounded-md px-2 py-1.5 font-medium ${kind === k.id ? 'bg-raise shadow-sm' : 'text-muted'}`}>{k.name}</button>
          ))}
        </div>
      )}
      <div className="flex items-end gap-1">
        <label className="block min-w-0 flex-1"><span className="mb-1 block text-muted">Nombre</span>
          <input data-focus={event ? undefined : true} className="field" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <EmojiButton onPick={(e) => setTitle((t) => withEmoji(t, e))} />
      </div>
      <label className="block"><span className="mb-1 block text-muted">Fecha</span>
        <input type="date" className="field" min={FIRST_DAY} max={LAST_DAY} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      {kind === 'evento' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="mb-1 block text-muted">Inicio</span>
              <input type="time" className="field" value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <label><span className="mb-1 block text-muted">Fin</span>
              <input type="time" className="field" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
          </div>
          <p className="!mt-1.5 text-xs text-muted">Deja las horas vacías si dura todo el día.</p>
          <div role="radiogroup" aria-label="Categoría" className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={category === c.id} style={catVar(c.id)} onClick={() => setCategory(c.id)}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium ${category === c.id ? 'chip' : 'text-muted hover:bg-hover'}`}>
                <span className="size-2 rounded-full bg-(--c)" />{c.name}
              </button>
            ))}
          </div>
          <label className="block"><span className="mb-1 block text-muted">Notas</span>
            <textarea rows={2} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        </>
      )}
      {error && <p role="alert" className="font-medium text-holiday">{error}</p>}
      <div className="flex items-center gap-2">
        {event && (
          <button type="button" className="btn text-holiday" onClick={() => {
            update((s) => { s.events = s.events.filter((x) => x.id !== event.id) }, 'Evento eliminado')
            onDone()
          }}><Trash2 size={15} />Eliminar</button>
        )}
        <button type="button" className="btn ml-auto" onClick={onDone}>Cancelar</button>
        <button className="btn btn-main">Guardar</button>
      </div>
    </form>
  )
}

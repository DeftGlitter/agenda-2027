import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { MAX_HABITS, uid } from '../lib/data'
import { useStore } from '../store'
import { EmojiButton, withEmoji } from './Emoji'
import { Modal } from './ui'

/** Editor de hábitos. Trabaja sobre una copia: nada cambia hasta pulsar «Guardar». */
export function HabitsDialog({ onClose }: { onClose: () => void }) {
  const { state, update } = useStore()
  const [rows, setRows] = useState(() => (state.habits.length ? state.habits.map((h) => ({ ...h })) : [{ id: uid(), name: '' }]))
  const list = useRef<HTMLUListElement>(null)
  const full = rows.length >= MAX_HABITS
  const focusLast = () => requestAnimationFrame(() => {
    const inputs = list.current?.querySelectorAll('input')
    inputs?.[inputs.length - 1]?.focus()
  })
  const add = () => { if (!full) { setRows((r) => [...r, { id: uid(), name: '' }]); focusLast() } }
  const move = (i: number, n: number) => setRows((r) => {
    const next = [...r]
    ;[next[i], next[i + n]] = [next[i + n], next[i]]
    return next
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    // Un nombre vacío conserva el anterior; si la fila era nueva, se descarta.
    const next = rows.map((r) => ({ id: r.id, name: r.name.trim() || state.habits.find((h) => h.id === r.id)?.name || '' })).filter((r) => r.name)
    if (JSON.stringify(next) !== JSON.stringify(state.habits))
      update((s) => {
        for (const h of s.habits) if (!next.some((n) => n.id === h.id)) delete s.habitLog[h.id]
        s.habits = next
        for (const h of next) s.habitLog[h.id] ??= []
      }, 'Hábitos actualizados')
    onClose()
  }
  return (
    <Modal title="Editar hábitos" onClose={onClose}>
      <form onSubmit={submit}>
        <ul ref={list} className="space-y-1.5">
          {rows.map((h, i) => (
            <li key={h.id} className="flex items-center gap-0.5">
              <input className="field mr-1" value={h.name} maxLength={60} placeholder="Escribe un hábito" aria-label={`Hábito ${i + 1}`}
                onChange={(e) => setRows((r) => r.map((x) => (x.id === h.id ? { ...x, name: e.target.value } : x)))} />
              <EmojiButton label={`Emoji para el hábito ${i + 1}`} className="icon-btn !w-7" onPick={(e) => setRows((r) => r.map((x) => (x.id === h.id ? { ...x, name: withEmoji(x.name, e) } : x)))} />
              <button type="button" className="icon-btn !w-7 max-sm:!w-6" aria-label={`Subir hábito ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp size={17} /></button>
              <button type="button" className="icon-btn !w-7 max-sm:!w-6" aria-label={`Bajar hábito ${i + 1}`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ChevronDown size={17} /></button>
              <button type="button" className="icon-btn max-sm:!w-7" aria-label={`Quitar hábito ${i + 1}`} onClick={() => setRows((r) => r.filter((x) => x.id !== h.id))}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
        {!rows.length && <p className="text-muted">No queda ningún hábito.</p>}
        <button type="button" className="btn btn-line mt-3" disabled={full} onClick={add}><Plus size={16} />Añadir hábito</button>
        <p className="mt-3 text-xs text-muted">{full ? `Has llegado al máximo de ${MAX_HABITS} hábitos. ` : ''}Al cambiar el nombre se conservan los días marcados. Al quitar un hábito, se borran.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn-main">Guardar</button>
        </div>
      </form>
    </Modal>
  )
}

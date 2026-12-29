import { X } from 'lucide-react'
import { uid } from '../lib/data'
import type { State, CheckItem } from '../types'
import { useStore } from '../store'
import { Check, EditableText, Empty, QuickAdd } from './ui'

/** Lista sencilla con casillas. `pick` localiza la lista dentro del borrador del estado. */
export function CheckList({ items, pick, placeholder, empty }: { items: CheckItem[]; pick: (s: State) => CheckItem[]; placeholder: string; empty: string }) {
  const { update } = useStore()
  const find = (s: State, id: string) => pick(s).find((x) => x.id === id)!
  return (
    <>
      {!items.length && <Empty>{empty}</Empty>}
      <ul>
        {items.map((it) => (
          <li key={it.id} className="group flex items-center gap-3">
            <Check checked={it.done} label={it.text} onChange={() => update((s) => { find(s, it.id).done = !it.done })} />
            <EditableText label="Editar" value={it.text} className={it.done ? '!text-muted line-through' : ''}
              onSave={(text) => update((s) => { find(s, it.id).text = text })} />
            <button className="icon-btn reveal" aria-label={`Eliminar ${it.text}`}
              onClick={() => update((s) => { const l = pick(s); l.splice(l.findIndex((x) => x.id === it.id), 1) }, 'Elemento eliminado')}><X size={15} /></button>
          </li>
        ))}
      </ul>
      <QuickAdd emoji placeholder={placeholder} onAdd={(text) => update((s) => { pick(s).push({ id: uid(), text, done: false }) })} />
    </>
  )
}

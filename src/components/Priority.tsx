import { PRIORITIES } from '../lib/data'
import type { Priority } from '../types'

export const RANK: Record<Priority, number> = { alta: 0, media: 1, baja: 2 }
/** Fucsia, amarillo y azul eléctrico; iguales en modo claro y oscuro. */
const COLOR: Record<Priority, string> = { alta: 'bg-[#e0007a] text-white', media: 'bg-[#ffd60a] text-[#2b1219]', baja: 'bg-[#1f51ff] text-white' }
const nameOf = (p: Priority) => PRIORITIES.find((x) => x.id === p)!.name

/** Etiqueta de color. Con `onChange` se puede cambiar pulsándola. */
export function PriorityTag({ value, onChange, label, faded }: { value: Priority; onChange?: (p: Priority) => void; label?: string; faded?: boolean }) {
  const look = `shrink-0 rounded-full px-2.5 py-0.5 text-center !text-xs leading-4 font-bold transition ${COLOR[value]} ${faded ? 'opacity-45' : ''}`
  if (!onChange) return <span className={look} title={`Prioridad ${nameOf(value).toLowerCase()}`}>{nameOf(value)}</span>
  return (
    <select aria-label={label} title="Cambiar prioridad" value={value} onChange={(e) => onChange(e.target.value as Priority)}
      className={`${look} w-16 appearance-none [text-align-last:center] hover:brightness-110`}>
      {PRIORITIES.map((p) => <option key={p.id} value={p.id} className="bg-raise text-ink">{p.name}</option>)}
    </select>
  )
}

/** Punto de color para los sitios donde no cabe la etiqueta. */
export const PriorityDot = ({ value }: { value: Priority }) => (
  <i role="img" aria-label={`Prioridad ${nameOf(value).toLowerCase()}`} className={`inline-block size-2 shrink-0 rounded-full ${COLOR[value]}`} />
)

/** Elección de la etiqueta al crear una tarea. */
export function PriorityPicker({ value, onChange }: { value: Priority; onChange: (p: Priority) => void }) {
  return (
    <div role="radiogroup" aria-label="Prioridad de la nueva tarea" className="flex items-center gap-1.5">
      {PRIORITIES.map((p) => (
        <button key={p.id} type="button" role="radio" aria-checked={value === p.id} onClick={() => onChange(p.id)}
          className={`rounded-full px-2.5 py-1 text-xs leading-4 font-bold transition active:scale-95 ${COLOR[p.id]} ${value === p.id ? 'ring-2 ring-ink ring-offset-2 ring-offset-(--raise)' : 'opacity-45 hover:opacity-80'}`}>{p.name}</button>
      ))}
    </div>
  )
}

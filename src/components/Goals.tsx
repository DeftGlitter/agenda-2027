import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { MAX_GOALS, uid } from '../lib/data'
import { goalLabel, goalStep, setGoalValue } from '../lib/score'
import { useStore } from '../store'
import type { Goal } from '../types'
import { EmojiButton, withEmoji } from './Emoji'
import { Modal, parseMoney } from './ui'

/** Barra de avance que se arrastra. */
export function GoalBar({ goal }: { goal: Goal }) {
  const { update } = useStore()
  return (
    <input type="range" min={0} max={goal.target || 100} step={goalStep(goal)} value={goal.target ? goal.current : goal.progress}
      aria-label={`Progreso de ${goal.title}`} aria-valuetext={goalLabel(goal)} className="progress w-full min-w-0"
      style={{ '--v': `${goal.progress}%` } as React.CSSProperties}
      onChange={(e) => update((s) => setGoalValue(s.goals.find((x) => x.id === goal.id)!, Number(e.target.value)))} />
  )
}

/** Crea o edita una meta, en porcentaje o en cantidad («11 de 20 clientes»). */
export function GoalDialog({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const { update } = useStore()
  const text = (n: number) => (n ? String(n).replace('.', ',') : '')
  const [title, setTitle] = useState(goal?.title ?? '')
  const [byAmount, setByAmount] = useState(goal ? goal.target > 0 : true)
  const [current, setCurrent] = useState(goal ? text(goal.target ? goal.current : 0) : '')
  const [target, setTarget] = useState(goal ? text(goal.target) : '')
  const [unit, setUnit] = useState(goal?.unit ?? '')
  const [percent, setPercent] = useState(goal?.progress ?? 0)
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setError('Escribe la meta.')
    const goalTarget = byAmount ? parseMoney(target) : 0
    if (byAmount && !goalTarget) return setError('Indica la cantidad que quieres alcanzar.')
    const next: Goal = { id: goal?.id ?? uid(), title: title.trim(), progress: 0, current: 0, target: goalTarget, unit: byAmount ? unit.trim() : '' }
    setGoalValue(next, byAmount ? Math.min(parseMoney(current), goalTarget) : percent)
    update((s) => {
      const i = s.goals.findIndex((x) => x.id === next.id)
      if (i >= 0) s.goals[i] = next
      else if (s.goals.length < MAX_GOALS) s.goals.push(next)
    })
    onClose()
  }
  return (
    <Modal title={goal ? 'Editar meta' : 'Nueva meta'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-end gap-1"><label className="block min-w-0 flex-1"><span className="mb-1 block text-muted">Meta</span>
          <input data-focus={goal ? undefined : true} className="field" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <EmojiButton onPick={(e) => setTitle((t) => withEmoji(t, e))} /></div>
        <div role="radiogroup" aria-label="Cómo se mide" className="flex rounded-lg bg-hover p-0.5">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" role="radio" aria-checked={byAmount === v} onClick={() => setByAmount(v)}
              className={`flex-1 rounded-md px-2 py-1.5 font-medium ${byAmount === v ? 'bg-raise shadow-sm' : 'text-muted'}`}>{v ? 'Cantidad' : 'Porcentaje'}</button>
          ))}
        </div>
        {byAmount ? (
          <div className="grid grid-cols-3 gap-3">
            {([['Llevo', current, setCurrent, 'decimal'], ['Objetivo', target, setTarget, 'decimal'], ['Unidad', unit, setUnit, 'text']] as const).map(([name, value, set, mode]) => (
              <label key={name}><span className="mb-1 block text-muted">{name}</span>
                <input className="field" inputMode={mode} value={value} placeholder={name === 'Unidad' ? 'km, €' : '0'} onChange={(e) => set(e.target.value)} /></label>
            ))}
          </div>
        ) : (
          <label className="flex items-center gap-3"><span className="text-muted">Avance</span>
            <input type="range" min={0} max={100} step={5} value={percent} className="progress min-w-0 flex-1" style={{ '--v': `${percent}%` } as React.CSSProperties} onChange={(e) => setPercent(Number(e.target.value))} />
            <span className="w-11 text-right tabular-nums">{percent} %</span></label>
        )}
        {error && <p role="alert" className="font-medium text-holiday">{error}</p>}
        <div className="flex items-center gap-2">
          {goal && <button type="button" className="btn text-holiday" onClick={() => { update((s) => { s.goals = s.goals.filter((x) => x.id !== goal.id) }, 'Meta eliminada'); onClose() }}><Trash2 size={15} />Eliminar</button>}
          <button type="button" className="btn ml-auto" onClick={onClose}>Cancelar</button>
          <button className="btn btn-main">Guardar</button>
        </div>
      </form>
    </Modal>
  )
}

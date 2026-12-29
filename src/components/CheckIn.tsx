import { Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { uid } from '../lib/data'
import { MAX_METRICS } from '../lib/wellbeing'
import { useStore } from '../store'
import type { Metric } from '../types'
import { EmojiButton } from './Emoji'
import { Modal, parseMoney } from './ui'

/** Registro diario: valoraciones de 1 a 5 y cantidades. */
export function CheckIn({ date }: { date: string }) {
  const { state, update } = useStore()
  const set = (m: Metric, v: number | null) => update((s) => {
    const log = (s.metricLog[m.id] ??= {})
    if (v === null) delete log[date]
    else log[date] = v
  })
  if (!state.metrics.length) return <p className="text-muted">Pulsa «Editar» para elegir qué quieres seguir.</p>
  return (
    <ul className="grid gap-x-10 gap-y-2.5 sm:grid-cols-2">
      {state.metrics.map((m) => {
        const value = state.metricLog[m.id]?.[date]
        return (
          <li key={m.id} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 leading-tight font-medium"><span className="text-xl">{m.emoji}</span><span className="min-w-0 break-words">{m.name}</span></span>
            {m.kind === 'escala' ? (
              <span role="radiogroup" aria-label={`${m.name}, de 1 (muy bajo) a 5 (muy alto)`} className="flex shrink-0 gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} role="radio" aria-checked={value === n} aria-label={`${m.name}: ${n}`} onClick={() => set(m, value === n ? null : n)}
                    className={`size-8 rounded-full border text-[0.8125rem] font-semibold tabular-nums transition active:scale-90 ${value === n ? 'pop border-gilt bg-gilt text-white' : 'border-line hover:border-gilt'}`}>{n}</button>
                ))}
              </span>
            ) : <Amount metric={m} value={value} onChange={(v) => set(m, v)} />}
          </li>
        )
      })}
    </ul>
  )
}

function Amount({ metric, value, onChange }: { metric: Metric; value?: number; onChange: (v: number | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const step = /^h/i.test(metric.unit) ? 0.5 : /^min/i.test(metric.unit) ? 5 : 1
  const start = /^h/i.test(metric.unit) ? 7 : 0
  const bump = (n: number) => onChange(value === undefined && start ? start : Math.max(0, Math.round(((value ?? 0) + n * step) * 100) / 100))
  return (
    <span className="flex shrink-0 items-center gap-1">
      <button className="icon-btn border border-line" aria-label={`Menos ${metric.name}`} disabled={!value} onClick={() => bump(-1)}><Minus size={15} /></button>
      <input inputMode="decimal" aria-label={metric.name} placeholder="–" value={draft ?? (value === undefined ? '' : String(value).replace('.', ','))}
        className="w-12 rounded bg-transparent py-1 text-center font-semibold tabular-nums hover:bg-hover"
        onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        onBlur={(e) => { if (draft !== null) onChange(e.currentTarget.value.trim() ? parseMoney(e.currentTarget.value) : null); setDraft(null) }} />
      <span className="w-7 text-xs text-muted">{metric.unit}</span>
      <button className="icon-btn border border-line" aria-label={`Más ${metric.name}`} onClick={() => bump(1)}><Plus size={15} /></button>
    </span>
  )
}

export function MetricsButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="btn -my-1 !px-2 !py-1 text-xs" onClick={() => setOpen(true)}><Pencil size={13} />Editar</button>
      {open && <MetricsDialog onClose={() => setOpen(false)} />}
    </>
  )
}

const IDEAS: Omit<Metric, 'id'>[] = [
  { name: 'Estrés', emoji: '😰', kind: 'escala', unit: '', better: 'bajo' },
  { name: 'Energía', emoji: '⚡', kind: 'escala', unit: '', better: 'alto' },
  { name: 'Dolor', emoji: '🤕', kind: 'escala', unit: '', better: 'bajo' },
  { name: 'Concentración', emoji: '🎯', kind: 'escala', unit: '', better: 'alto' },
  { name: 'Agua', emoji: '💧', kind: 'cantidad', unit: 'vasos', better: 'alto' },
  { name: 'Peso', emoji: '⚖️', kind: 'cantidad', unit: 'kg', better: 'neutro' },
]

function MetricsDialog({ onClose }: { onClose: () => void }) {
  const { state, update } = useStore()
  const [rows, setRows] = useState(() => state.metrics.map((m) => ({ ...m })))
  const list = useRef<HTMLUListElement>(null)
  const patch = (id: string, p: Partial<Metric>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const add = (m: Omit<Metric, 'id'>) => setRows((r) => (r.length < MAX_METRICS ? [...r, { id: uid(), ...m }] : r))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = rows.map((r) => ({ ...r, name: r.name.trim() || state.metrics.find((m) => m.id === r.id)?.name || '', unit: r.kind === 'cantidad' ? r.unit.trim() : '' })).filter((r) => r.name)
    update((s) => {
      for (const m of s.metrics) {
        const now = next.find((n) => n.id === m.id)
        // Una escala y una cantidad no son comparables: al cambiar de tipo se empieza de cero.
        if (!now || now.kind !== m.kind) delete s.metricLog[m.id]
      }
      s.metrics = next
    }, 'Datos de seguimiento actualizados')
    onClose()
  }
  const small = 'field !w-auto !px-1.5 !py-1 text-xs'
  return (
    <Modal title="Qué quiero seguir" onClose={onClose}>
      <form onSubmit={submit}>
        <ul ref={list} className="divide-y divide-line">
          {rows.map((m, i) => (
            <li key={m.id} className="py-2.5">
              <div className="flex items-center gap-1.5">
                <EmojiButton className="flex size-9 shrink-0 items-center justify-center rounded-md text-xl hover:bg-hover" label={`Emoji de ${m.name || 'nuevo dato'}`} onPick={(emoji) => patch(m.id, { emoji })}>{m.emoji || '✨'}</EmojiButton>
                <input className="field" maxLength={40} value={m.name} placeholder="Nombre" aria-label={`Dato ${i + 1}`} onChange={(e) => patch(m.id, { name: e.target.value })} />
                <button type="button" className="icon-btn" aria-label={`Quitar dato ${i + 1}`} onClick={() => setRows((r) => r.filter((x) => x.id !== m.id))}><Trash2 size={16} /></button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-10">
                <select className={small} aria-label={`Tipo del dato ${i + 1}`} value={m.kind} onChange={(e) => patch(m.id, { kind: e.target.value as Metric['kind'] })}>
                  <option value="escala">Del 1 al 5</option><option value="cantidad">Cantidad</option>
                </select>
                {m.kind === 'cantidad' && <input className="field !w-16 !px-1.5 !py-1 text-xs" maxLength={8} placeholder="unidad" aria-label={`Unidad del dato ${i + 1}`} value={m.unit} onChange={(e) => patch(m.id, { unit: e.target.value })} />}
                <select className={small} aria-label={`Sentido del dato ${i + 1}`} value={m.better} onChange={(e) => patch(m.id, { better: e.target.value as Metric['better'] })}>
                  <option value="alto">Mejor alto</option><option value="bajo">Mejor bajo</option><option value="neutro">Solo observar</option>
                </select>
              </div>
            </li>
          ))}
        </ul>
        {rows.length < MAX_METRICS && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {IDEAS.filter((x) => !rows.some((r) => r.name === x.name)).map((x) => <button key={x.name} type="button" className="rounded-full bg-hover px-2.5 py-1 text-xs font-medium hover:brightness-95" onClick={() => add(x)}>{x.emoji} {x.name}</button>)}
            <button type="button" className="btn btn-line !py-1 text-xs" onClick={() => {
              add({ name: '', emoji: '✨', kind: 'escala', unit: '', better: 'alto' })
              requestAnimationFrame(() => { const all = list.current?.querySelectorAll<HTMLInputElement>('input[placeholder="Nombre"]'); all?.[all.length - 1]?.focus() })
            }}><Plus size={14} />Otro</button>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">Al quitar un dato o cambiar su tipo, se borra su historial.</p>
        <div className="mt-4 flex justify-end gap-2"><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn btn-main">Guardar</button></div>
      </form>
    </Modal>
  )
}

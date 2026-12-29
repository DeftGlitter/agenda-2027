import { ChevronLeft, ChevronRight, ImagePlus, Plus, Sparkles, Target, Trash2, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { EmojiButton } from '../components/Emoji'
import { Check, Empty, Header, Modal } from '../components/ui'
import { AREAS, MAX_DREAMS, MAX_GOALS, uid } from '../lib/data'
import { shrinkImage, STORAGE_LIMIT } from '../lib/image'
import { useStore } from '../store'
import type { Dream, DreamArea } from '../types'

const areaOf = (id: DreamArea) => AREAS.find((a) => a.id === id)!
const TILT = ['-rotate-[1.2deg]', 'rotate-[0.8deg]', '-rotate-[0.5deg]', 'rotate-[1.3deg]', '-rotate-[0.9deg]']

/** Tablero de visión: fotos y emojis de lo que se quiere conseguir. */
export function DreamsView() {
  const { state, update } = useStore()
  const [area, setArea] = useState<DreamArea | null>(null)
  const [editing, setEditing] = useState<Dream | null | undefined>()
  const [dragged, setDragged] = useState<string | null>(null)
  const { dreams } = state
  const shown = area ? dreams.filter((d) => d.area === area) : dreams
  const done = dreams.filter((d) => d.done).length
  const used = AREAS.filter((a) => dreams.some((d) => d.area === a.id))
  const moveTo = (target: string) => {
    if (!dragged || dragged === target) return
    update((s) => {
      const from = s.dreams.findIndex((d) => d.id === dragged)
      const to = s.dreams.findIndex((d) => d.id === target)
      s.dreams.splice(to, 0, ...s.dreams.splice(from, 1))
    })
  }
  return (
    <>
      <Header title="Mapa de sueños" sub={dreams.length ? `${done} de ${dreams.length} cumplidos` : 'Ponle imagen a lo que quieres vivir'}>
        <button className="btn btn-main" disabled={dreams.length >= MAX_DREAMS} onClick={() => setEditing(null)}><Plus size={16} />Añadir sueño</button>
      </Header>
      {used.length > 1 && (
        <div role="group" aria-label="Filtrar por área" className="mb-6 flex flex-wrap gap-1.5">
          {[null, ...used].map((a) => (
            <button key={a?.id ?? 'todo'} aria-pressed={area === (a?.id ?? null)} onClick={() => setArea(a?.id ?? null)}
              className={`rounded-full px-3 py-1 font-medium transition active:scale-95 ${area === (a?.id ?? null) ? 'bg-accent text-on-accent' : 'bg-raise hover:bg-hover'}`}>{a?.name ?? 'Todos'}</button>
          ))}
        </div>
      )}
      {!dreams.length && (
        <div className="rounded-2xl border-2 border-dashed border-line px-6 py-16 text-center">
          <Sparkles className="mx-auto mb-3 text-gilt" size={30} />
          <Empty>Añade una foto o un emoji de un viaje, una casa, un reto… y tenlo a la vista todo el año.</Empty>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">
        {shown.map((d, i) => {
          const a = areaOf(d.area)
          return (
            <li key={d.id} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', d.title); setDragged(d.id) }}
              onDragEnd={() => setDragged(null)} onDragOver={(e) => { if (dragged) e.preventDefault() }} onDrop={(e) => { e.preventDefault(); moveTo(d.id) }}
              className={`relative rounded-lg bg-raise p-2 pb-3 shadow-(--shadow) transition duration-300 hover:z-[1] hover:scale-[1.03] hover:rotate-0 ${TILT[i % TILT.length]} ${dragged === d.id ? 'opacity-40' : ''}`}>
              <button className="block w-full text-left" aria-label={`Abrir ${d.title}`} onClick={() => setEditing(d)}>
                <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-md" style={{ background: `linear-gradient(150deg, color-mix(in oklab, ${a.color} 30%, var(--raise)), color-mix(in oklab, ${a.color} 62%, var(--raise)))` }}>
                  {d.image ? <img src={d.image} alt="" className="size-full object-cover" draggable={false} /> : <span className="text-6xl sm:text-7xl">{d.emoji || '✨'}</span>}
                  {d.image && d.emoji && <span className="absolute right-2 bottom-1 text-3xl drop-shadow">{d.emoji}</span>}
                  {d.done && <span className="absolute inset-x-0 bottom-0 bg-gilt py-1 text-center text-xs font-bold text-white">Cumplido</span>}
                </span>
                <span className="mt-2.5 block px-1 text-[0.9375rem] leading-snug font-bold break-words">{d.title}</span>
                {d.note && <span className="mt-0.5 line-clamp-3 px-1 text-[0.8125rem] leading-snug text-muted">{d.note}</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {editing !== undefined && <DreamDialog dream={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}

function DreamDialog({ dream, onClose }: { dream: Dream | null; onClose: () => void }) {
  const { state, update, notify } = useStore()
  const [form, setForm] = useState<Dream>(dream ?? { id: uid(), title: '', note: '', emoji: '✨', image: '', area: 'viajes', done: false })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const set = (p: Partial<Dream>) => setForm((f) => ({ ...f, ...p }))
  const index = state.dreams.findIndex((d) => d.id === form.id)

  const onFile = async (f?: File) => {
    if (!f) return
    setBusy(true)
    setError('')
    try { set({ image: await shrinkImage(f) }) } catch (e) { setError(e instanceof Error ? e.message : 'No se puede leer esa imagen.') }
    setBusy(false)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return setError('Ponle un nombre a tu sueño.')
    const others = JSON.stringify({ ...state, dreams: state.dreams.filter((d) => d.id !== form.id) }).length
    if (others + form.image.length > STORAGE_LIMIT) return setError('No queda espacio para más fotos en este navegador. Quita alguna o usa un emoji.')
    const next = { ...form, title: form.title.trim(), note: form.note.trim() }
    update((s) => {
      const i = s.dreams.findIndex((d) => d.id === next.id)
      if (i >= 0) s.dreams[i] = next
      else s.dreams.push(next)
    })
    onClose()
  }
  const move = (n: number) => update((s) => { const [x] = s.dreams.splice(index, 1); s.dreams.splice(index + n, 0, x) })
  const a = areaOf(form.area)
  return (
    <Modal title={dream ? 'Editar sueño' : 'Nuevo sueño'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4">
          <span className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-lg" style={{ background: `color-mix(in oklab, ${a.color} 40%, var(--raise))` }}>
            {form.image ? <img src={form.image} alt="Foto del sueño" className="size-full object-cover" /> : <span className="text-5xl">{form.emoji}</span>}
          </span>
          <div className="flex flex-col items-start gap-1.5">
            <button type="button" className="btn btn-line" disabled={busy} onClick={() => file.current?.click()}><ImagePlus size={16} />{busy ? 'Preparando' : form.image ? 'Cambiar foto' : 'Poner foto'}</button>
            <EmojiButton className="btn btn-line" onPick={(emoji) => set({ emoji })}><span>{form.emoji || '✨'}</span>Elegir emoji</EmojiButton>
            {form.image && <button type="button" className="btn text-muted" onClick={() => set({ image: '' })}><X size={15} />Quitar foto</button>}
          </div>
          <input ref={file} type="file" accept="image/*" className="hidden" aria-label="Foto" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <label className="block"><span className="mb-1 block text-muted">Mi sueño es</span>
          <input data-focus={dream ? undefined : true} className="field" maxLength={90} value={form.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <label className="block"><span className="mb-1 block text-muted">Por qué o cómo</span>
          <textarea rows={2} className="field" value={form.note} onChange={(e) => set({ note: e.target.value })} /></label>
        <div role="radiogroup" aria-label="Área" className="flex flex-wrap gap-1">
          {AREAS.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={form.area === x.id} onClick={() => set({ area: x.id })}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${form.area === x.id ? 'bg-hover font-semibold' : 'text-muted hover:bg-hover'}`}><i className="size-2 rounded-full" style={{ background: x.color }} />{x.name}</button>
          ))}
        </div>
        <div className="flex items-center gap-2.5"><Check checked={form.done} label="Cumplido" onChange={() => set({ done: !form.done })} /><span>Cumplido</span></div>
        {dream && (
          <div className="flex flex-wrap items-center gap-1 border-t border-line pt-3">
            <button type="button" className="btn !px-2 text-muted" disabled={index <= 0} onClick={() => move(-1)}><ChevronLeft size={16} />Antes</button>
            <button type="button" className="btn !px-2 text-muted" disabled={index >= state.dreams.length - 1} onClick={() => move(1)}>Después<ChevronRight size={16} /></button>
            {state.goals.length < MAX_GOALS && !state.goals.some((g) => g.title === dream.title) && (
              <button type="button" className="btn !px-2 text-muted" onClick={() => { update((s) => { s.goals.push({ id: uid(), title: dream.title, progress: 0, current: 0, target: 0, unit: '' }) }); onClose(); notify('Añadido a tus metas de 2027') }}><Target size={16} />Hacerlo meta</button>
            )}
          </div>
        )}
        {error && <p role="alert" className="font-medium text-holiday">{error}</p>}
        <div className="flex items-center gap-2">
          {dream && <button type="button" className="btn text-holiday" onClick={() => { update((s) => { s.dreams = s.dreams.filter((d) => d.id !== dream.id) }, 'Sueño eliminado'); onClose() }}><Trash2 size={15} />Eliminar</button>}
          <button type="button" className="btn ml-auto" onClick={onClose}>Cancelar</button>
          <button className="btn btn-main" disabled={busy}>Guardar</button>
        </div>
      </form>
    </Modal>
  )
}

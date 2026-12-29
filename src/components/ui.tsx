import { Check as CheckIcon, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { Anchor } from '../store'
import { EmojiButton, withEmoji } from './Emoji'

export function Check({ checked, onChange, label, small }: { checked: boolean; onChange: () => void; label: string; small?: boolean }) {
  return (
    <button
      type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={onChange}
      className="-m-1.5 inline-flex shrink-0 items-center justify-center rounded-md p-1.5"
    >
      <span className={`flex items-center justify-center rounded-[5px] border transition-colors ${small ? 'size-4' : 'size-[18px]'} ${checked ? 'pop border-gilt bg-gilt text-white' : 'border-faint hover:border-gilt'}`}>
        {checked && <CheckIcon size={small ? 11 : 13} strokeWidth={3.5} />}
      </span>
    </button>
  )
}

export function Progress({ value, label, over }: { value: number; label: string; over?: boolean }) {
  const v = Math.min(100, Math.max(0, value))
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-hover">
      <div className={`h-full rounded-full transition-[width] duration-500 ${over ? 'bg-holiday' : 'bg-gilt'}`} style={{ width: `${v}%` }} />
    </div>
  )
}

/** Diálogo nativo: gestiona el foco y la tecla Escape sin librerías. */
export function Modal({ title, onClose, children, side, anchor }: { title: string; onClose: () => void; children: ReactNode; side?: boolean; anchor?: Anchor }) {
  const ref = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const [arrow, setArrow] = useState<{ top: number; side: 'left' | 'right' } | null>(null)
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    // showModal enfoca el primer botón (cerrar): se prefiere el campo principal, si lo hay.
    ;(d.querySelector<HTMLElement>('[data-focus]') ?? d).focus()
    // Con sitio suficiente se coloca al lado de lo que se ha pulsado; si no, queda centrado.
    if (anchor && window.innerWidth >= 768) {
      const [w, h, gap] = [d.offsetWidth, d.offsetHeight, 12]
      const fitsRight = anchor.right + gap + w < window.innerWidth - 8
      const left = fitsRight ? anchor.right + gap : anchor.left - gap - w
      if (left > 8) {
        const middle = anchor.top + Math.min(anchor.height / 2, 28)
        const top = Math.max(12, Math.min(middle - 70, window.innerHeight - h - 12))
        Object.assign(d.style, { margin: '0', inset: 'auto', left: `${left}px`, top: `${top}px` })
        setArrow({ top: Math.max(16, Math.min(middle - top, h - 16)), side: fitsRight ? 'left' : 'right' })
      }
    }
    return () => d.close()
  }, []) // eslint-disable-line
  return (
    <dialog
      ref={ref} aria-label={title} tabIndex={-1}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onPointerDown={(e) => { pressedBackdrop.current = e.target === ref.current }}
      onClick={(e) => { if (e.target === ref.current && pressedBackdrop.current) onClose() }}
      className={side
        ? 'cover drawer m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-side'
        : `m-auto max-w-[calc(100vw-2rem)] overflow-visible rounded-xl bg-raise text-ink shadow-2xl ${anchor ? 'popover w-[22rem]' : 'w-[28rem]'}`}
    >
      {side ? children : (
        <>
        {arrow && <i aria-hidden className={`absolute size-3.5 -translate-y-1/2 rotate-45 rounded-[2px] bg-raise ${arrow.side === 'left' ? '-left-[6px]' : '-right-[6px]'}`} style={{ top: arrow.top }} />}
        <div className="relative max-h-[90dvh] overflow-y-auto rounded-xl p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h2 className="display text-2xl">{title}</h2>
            <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}><X size={18} /></button>
          </div>
          {children}
        </div>
        </>
      )}
    </dialog>
  )
}

/** Formulario de una línea para añadir elementos a una lista. */
export function QuickAdd({ placeholder, onAdd, children, emoji }: { emoji?: boolean; placeholder: string; onAdd: (text: string) => void; children?: ReactNode }) {
  const [text, setText] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    onAdd(text.trim())
    setText('')
  }
  return (
    <form onSubmit={submit} className="mt-2 flex flex-wrap gap-2">
      <input className="field min-w-32 flex-1" value={text} placeholder={placeholder} aria-label={placeholder} onChange={(e) => setText(e.target.value)} />
      {emoji && <EmojiButton onPick={(e) => setText((t) => withEmoji(t, e))} />}
      {children}
      <button className="btn btn-line" disabled={!text.trim()}>Añadir</button>
    </form>
  )
}

/** Texto editable en el sitio. Si se deja vacío al salir, recupera el valor anterior. */
export function EditableText({ value, onSave, label, className = '' }: { value: string; onSave: (v: string) => void; label: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      className={`plain ${className}`} aria-label={label} value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
      onBlur={() => {
        if (draft?.trim() && draft.trim() !== value) onSave(draft.trim())
        setDraft(null)
      }}
    />
  )
}

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2, useGrouping: true })
export const money = (n: number) => euros.format(n)

/** Acepta «1200», «1.200», «1200,50» o «1200.50». */
export function parseMoney(text: string) {
  let t = text.replace(/[^\d.,]/g, '')
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  const n = parseFloat(t)
  return isFinite(n) ? Math.round(n * 100) / 100 : 0
}

export function MoneyField({ value, onSave, label, className = 'field' }: { value: number; onSave: (n: number) => void; label: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  const justFocused = useRef(false)
  return (
    <input
      className={`${className} text-right tabular-nums`} inputMode="decimal" aria-label={label} value={draft ?? money(value)}
      onFocus={(e) => {
        // Síncrono: si se seleccionara más tarde, se perderían las primeras teclas.
        flushSync(() => setDraft(value ? String(value).replace('.', ',') : ''))
        e.currentTarget.select()
        justFocused.current = true
      }}
      onMouseUp={(e) => {
        // El clic que da el foco coloca el cursor y deshace la selección.
        if (justFocused.current) e.currentTarget.select()
        justFocused.current = false
      }}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
      onBlur={(e) => {
        const n = parseMoney(e.currentTarget.value)
        if (n !== value) onSave(n)
        setDraft(null)
      }}
    />
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-2 text-muted">{children}</p>

export function Header({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="display text-4xl leading-tight md:text-5xl">{title}</h1>
        {sub && <p className="mt-1 text-muted">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-1">{children}</div>}
    </header>
  )
}

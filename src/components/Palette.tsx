import { CalendarPlus, CornerDownLeft, ListPlus, Search, StickyNote } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { uid } from '../lib/data'
import { fmtShort, isoWeek, mondayOf, startDay, today, WD_SHORT, weekday } from '../lib/dates'
import { HOLIDAYS } from '../lib/holidays'
import { parseQuick, plain } from '../lib/quick'
import type { Go, Route } from '../lib/route'
import { useStore } from '../store'
import { NAV } from './Sidebar'

interface Option { id: string; icon: ReactNode; label: string; hint: string; run: () => void }

/** Barra de escritura rápida: crea eventos en lenguaje natural, busca y navega. */
export function Palette({ route, go, onClose }: { route: Route; go: Go; onClose: () => void }) {
  const { state, update, openDay, toggleCalendar } = useStore()
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => { const d = dialog.current; d?.showModal(); return () => d?.close() }, [])
  useEffect(() => { list.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])

  const options = useMemo<Option[]>(() => {
    const q = text.trim()
    if (!q) return NAV.map(({ id, name, Icon }, i) => ({ id, icon: <Icon size={17} />, label: name, hint: `Tecla ${i + 1}`, run: () => go({ view: id }) }))
    const when = (d: string) => `${WD_SHORT[weekday(d)]} ${fmtShort(d)}`
    const out: Option[] = []
    const e = parseQuick(q)
    const week = route.view === 'semana' || route.view === 'revision' ? route.week : mondayOf(route.view === 'hoy' ? route.day : startDay())
    const event: Option | null = e && {
      id: 'event', icon: <CalendarPlus size={17} />, label: `Crear evento «${e.title}»`, hint: `${when(e.date)}${e.start ? `, ${e.start}–${e.end}` : ', todo el día'}`,
      run: () => {
        const { dated: _, ...fields } = e
        toggleCalendar(e.category, true)
        update((s) => { s.events.push({ id: uid(), notes: '', ...fields }) }, `Evento creado para el ${fmtShort(e.date)}`)
        go({ view: 'semana', week: mondayOf(e.date) })
      },
    }
    if (event && e?.dated) out.push(event)

    const k = plain(q)
    const has = (s: string) => plain(s).includes(k)
    const found: Option[] = [
      ...state.events.filter((x) => has(x.title) || has(x.notes)).sort((a, b) => a.date.localeCompare(b.date))
        .map((x) => ({ id: x.id, icon: <i className="size-2 rounded-full" style={{ background: `var(--cat-${x.category})` }} />, label: x.title, hint: when(x.date), run: () => { go({ view: 'semana', week: mondayOf(x.date) }); openDay({ date: x.date, eventId: x.id }) } })),
      ...[...HOLIDAYS.map((h) => ({ id: h.date, ...h })), ...state.days].filter((x) => has(x.name))
        .map((x) => ({ id: x.id, icon: <i className="size-2 rounded-full bg-holiday" />, label: x.name, hint: when(x.date), run: () => { go({ view: 'mes', month: x.date.slice(0, 7) }); openDay({ date: x.date }) } })),
      ...state.tasks.filter((x) => has(x.title))
        .map((x) => ({ id: x.id, icon: <ListPlus size={17} />, label: x.title, hint: `Tarea, semana ${isoWeek(x.week)}`, run: () => go({ view: 'semana', week: x.week }) })),
      ...state.notes.filter((x) => has(x.text))
        .map((x) => ({ id: x.id, icon: <StickyNote size={17} />, label: x.text, hint: 'Nota', run: () => go({ view: 'revision' }) })),
    ]
    out.push(...found.slice(0, 7))
    if (event && !e?.dated) out.push(event)
    out.push({
      id: 'task', icon: <ListPlus size={17} />, label: `Crear tarea «${q}»`, hint: `Semana ${isoWeek(week)}`,
      run: () => { update((s) => { s.tasks.push({ id: uid(), title: q, priority: 'media', done: false, week, day: '' }) }, 'Tarea creada'); go({ view: 'semana', week }) },
    }, {
      id: 'note', icon: <StickyNote size={17} />, label: `Guardar nota «${q}»`, hint: 'Bandeja',
      run: () => update((s) => { s.notes.unshift({ id: uid(), text: q, createdAt: `${today()}T${new Date().toTimeString().slice(0, 5)}` }) }, 'Nota guardada'),
    })
    return out
  }, [text, state, route, go, update, openDay, toggleCalendar])

  const run = (o?: Option) => { if (o) { onClose(); o.run() } }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); run(options[active]) }
  }
  return (
    <dialog ref={dialog} aria-label="Buscar o crear" onCancel={(e) => { e.preventDefault(); onClose() }}
      onPointerDown={(e) => { if (e.target === dialog.current) onClose() }}
      className="mx-auto mt-[12vh] w-[36rem] max-w-[calc(100vw-2rem)] rounded-xl bg-raise text-ink shadow-2xl">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} className="shrink-0 text-gilt" />
        <input autoFocus role="combobox" aria-expanded aria-controls="palette-list" aria-activedescendant={`option-${active}`} aria-label="Buscar o crear"
          className="w-full bg-transparent py-4 text-lg outline-none" placeholder="Cena con Ana el viernes a las 21:00"
          value={text} onChange={(e) => { setText(e.target.value); setActive(0) }} onKeyDown={onKey} />
      </div>
      <ul ref={list} id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
        {options.map((o, i) => (
          <li key={o.id} id={`option-${i}`} role="option" aria-selected={i === active} onPointerMove={() => setActive(i)} onClick={() => run(o)}
            className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 ${i === active ? 'bg-hover' : ''}`}>
            <span className="flex w-5 shrink-0 justify-center text-muted">{o.icon}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{o.label}</span>
            <span className="shrink-0 text-xs text-muted tabular-nums">{o.hint}</span>
            <CornerDownLeft size={14} className={`shrink-0 text-gilt max-sm:hidden ${i === active ? '' : 'invisible'}`} />
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-5 py-2.5 text-xs text-muted">Escribe día y hora para crear un evento. Añade #trabajo, #salud o #familia para clasificarlo.</p>
    </dialog>
  )
}

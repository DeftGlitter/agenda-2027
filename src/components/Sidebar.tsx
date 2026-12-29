import { CalendarDays, CalendarRange, Cloud, CloudOff, HeartPulse, ListTodo, Download, Eraser, Inbox, LayoutGrid, Moon, Search, Smartphone, Sun, SunMedium, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react'
import { clearDemo } from '../lib/demo'
import { useInstall } from '../lib/install'
import type { Go, Route, View } from '../lib/route'
import { exportBackup, readBackup } from '../lib/storage'
import { useStore } from '../store'
import { STATUS_TEXT, useSync } from '../sync'
import { Calendars } from './Calendars'
import { MiniCalendar } from './MiniCalendar'

export const NAV: { id: View; name: string; short: string; Icon: typeof Inbox }[] = [
  { id: 'hoy', name: 'Hoy', short: 'Hoy', Icon: Sun },
  { id: 'anual', name: 'Visión anual', short: 'Año', Icon: LayoutGrid },
  { id: 'mes', name: 'Vista mensual', short: 'Mes', Icon: CalendarDays },
  { id: 'semana', name: 'Vista semanal', short: 'Semana', Icon: CalendarRange },
  { id: 'pendientes', name: 'Cosas pendientes', short: 'Pendientes', Icon: ListTodo },
  { id: 'bienestar', name: 'Bienestar', short: 'Bienestar', Icon: HeartPulse },
  { id: 'revision', name: 'Revisión y notas', short: 'Notas', Icon: Inbox },
]

function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'light')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const toggle = (e: MouseEvent) => {
    const next = theme === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    root.style.setProperty('--x', `${e.clientX}px`)
    root.style.setProperty('--y', `${e.clientY}px`)
    const apply = () => { root.dataset.theme = next; setTheme(next) }
    // El tema nuevo se extiende desde el botón, si el navegador lo permite.
    if (document.startViewTransition) document.startViewTransition(apply)
    else apply()
    try { localStorage.setItem('agenda2027.theme', next) } catch { /* solo dura esta sesión */ }
  }
  return { theme, toggle }
}

export function Sidebar({ route, go, onNavigate, onSearch, onSync }: { route: Route; go: Go; onNavigate?: () => void; onSearch: () => void; onSync: () => void }) {
  const { state, saved, update, replace, notify, setConfirm } = useStore()
  const { theme, toggle } = useTheme()
  const install = useInstall()
  const sync = useSync()
  const { view } = route
  const file = useRef<HTMLInputElement>(null)

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    try {
      const next = await readBackup(chosen)
      setConfirm({
        title: '¿Importar esta copia?',
        body: `Sustituirá todo lo que hay ahora en la agenda por el contenido de «${chosen.name}»: ${next.events.length} eventos, ${next.tasks.length} tareas y ${next.notes.length} notas.${sync.email ? ' También cambiará en tus otros dispositivos.' : ''}`,
        action: 'Importar copia',
        onConfirm: () => replace(next, 'Copia importada'),
      })
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se ha podido leer el archivo.')
    }
    onNavigate?.()
  }

  const row = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left transition-colors font-medium text-muted hover:bg-hover hover:text-ink'
  const tool = 'flex flex-col items-center gap-1 rounded-md py-2 text-xs font-medium text-muted transition-colors hover:bg-hover hover:text-ink'
  return (
    <div className="flex min-h-full flex-col p-3">
      <p className="px-2.5 pt-2 pb-4"><span className="block text-muted">Agenda</span><span className="display block text-5xl leading-none text-gilt">2027</span></p>
      <button className="mb-3 flex items-center gap-2.5 rounded-md border border-line px-2.5 py-2 text-left text-muted transition-colors hover:bg-hover hover:text-ink" onClick={() => { onNavigate?.(); onSearch() }}>
        <Search size={16} /><span className="flex-1">Buscar o crear</span><kbd className="font-sans text-xs max-md:hidden">Ctrl K</kbd>
      </button>
      <nav aria-label="Vistas" className="space-y-0.5">
        {NAV.map(({ id, name, Icon }) => (
          <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => { go({ view: id }); onNavigate?.() }}
            className={`${row} ${view === id ? 'bg-hover !text-ink' : ''}`}>
            <Icon size={17} className={view === id ? 'text-accent' : ''} />
            <span className="flex-1">{name}</span>
            {id === 'pendientes' && state.pending.some((x) => !x.done) && <span className="text-xs tabular-nums">{state.pending.filter((x) => !x.done).length}</span>}
            {id === 'revision' && state.notes.length > 0 && <span className="text-xs tabular-nums">{state.notes.length}</span>}
          </button>
        ))}
      </nav>
      <div className="mt-5"><MiniCalendar route={route} go={go} onNavigate={onNavigate} /><Calendars /></div>

      <div className="mt-auto pt-5">
        {install && <button className={row} onClick={() => { install(); onNavigate?.() }}><Smartphone size={17} />Instalar app</button>}
        {state.demoAnchor && (
          <button className={row} onClick={() => {
            setConfirm({
              title: '¿Limpiar los datos de ejemplo?',
              body: 'Se quitarán todos los ejemplos, también los que hayas modificado o marcado. Se conserva lo que has creado tú y los hábitos que hayas renombrado.',
              action: 'Limpiar ejemplos',
              onConfirm: () => update(clearDemo, 'Datos de ejemplo eliminados'),
            })
            onNavigate?.()
          }}><Eraser size={17} />Limpiar datos de ejemplo</button>
        )}
        <div className="grid grid-cols-3 gap-1 pt-1">
          <button className={tool} aria-label="Exportar copia" onClick={() => { exportBackup(state); notify('Copia de seguridad exportada'); onNavigate?.() }}><Download size={17} />Exportar</button>
          <button className={tool} aria-label="Importar copia" onClick={() => file.current?.click()}><Upload size={17} />Importar</button>
          <button className={tool} aria-label={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'} onClick={toggle}>{theme === 'dark' ? <SunMedium size={17} /> : <Moon size={17} />}{theme === 'dark' ? 'Claro' : 'Oscuro'}</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Archivo de copia" />
        <button className={`${row} mt-1 !text-xs`} onClick={() => { onNavigate?.(); onSync() }}>
          {sync.status === 'off' ? <CloudOff size={16} className="shrink-0" /> : <Cloud size={16} className={`shrink-0 ${sync.status === 'error' ? 'text-holiday' : 'text-gilt'}`} />}
          <span aria-live="polite">{!saved ? 'No se puede guardar aquí. Exporta una copia para no perder los cambios.' : sync.status === 'off' ? 'Sincronizar dispositivos' : STATUS_TEXT[sync.status]}</span>
        </button>
      </div>
    </div>
  )
}

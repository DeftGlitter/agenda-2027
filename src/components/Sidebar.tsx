import { CalendarDays, CalendarRange, Download, Eraser, Inbox, LayoutGrid, Moon, Sun, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { clearDemo } from '../lib/demo'
import type { Go, View } from '../lib/route'
import { exportBackup, readBackup } from '../lib/storage'
import { useStore } from '../store'

export const NAV: { id: View; name: string; short: string; Icon: typeof Inbox }[] = [
  { id: 'anual', name: 'Visión anual', short: 'Año', Icon: LayoutGrid },
  { id: 'mes', name: 'Vista mensual', short: 'Mes', Icon: CalendarDays },
  { id: 'semana', name: 'Vista semanal', short: 'Semana', Icon: CalendarRange },
  { id: 'revision', name: 'Revisión y notas', short: 'Notas', Icon: Inbox },
]

function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'light')
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try { localStorage.setItem('agenda2027.theme', next) } catch { /* solo dura esta sesión */ }
  }
  return { theme, toggle }
}

export function Sidebar({ view, go, onNavigate }: { view: View; go: Go; onNavigate?: () => void }) {
  const { state, saved, update, replace, notify, setConfirm } = useStore()
  const { theme, toggle } = useTheme()
  const file = useRef<HTMLInputElement>(null)

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0]
    e.target.value = ''
    if (!chosen) return
    try {
      const next = await readBackup(chosen)
      setConfirm({
        title: '¿Importar esta copia?',
        body: `Sustituirá todo lo que hay ahora en la agenda por el contenido de «${chosen.name}»: ${next.events.length} eventos, ${next.tasks.length} tareas y ${next.notes.length} notas.`,
        action: 'Importar copia',
        onConfirm: () => replace(next, 'Copia importada'),
      })
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se ha podido leer el archivo.')
    }
    onNavigate?.()
  }

  const row = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left font-medium text-muted hover:bg-hover hover:text-ink'
  return (
    <div className="flex h-full flex-col p-3">
      <p className="px-2.5 pt-2 pb-5 text-base font-semibold tracking-tight">Agenda 2027</p>
      <nav aria-label="Vistas" className="space-y-0.5">
        {NAV.map(({ id, name, Icon }) => (
          <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => { go({ view: id }); onNavigate?.() }}
            className={`${row} ${view === id ? 'bg-hover !text-ink' : ''}`}>
            <Icon size={17} className={view === id ? 'text-accent' : ''} />
            <span className="flex-1">{name}</span>
            {id === 'revision' && state.notes.length > 0 && <span className="text-xs tabular-nums">{state.notes.length}</span>}
          </button>
        ))}
      </nav>

      <div className="mt-auto space-y-0.5 pt-6">
        {state.demoAnchor && (
          <button className={row} onClick={() => {
            setConfirm({
              title: '¿Limpiar los datos de ejemplo?',
              body: 'Se quitarán todos los ejemplos, también los que hayas modificado o marcado. Lo que has creado tú se conserva.',
              action: 'Limpiar ejemplos',
              onConfirm: () => update(clearDemo, 'Datos de ejemplo eliminados'),
            })
            onNavigate?.()
          }}><Eraser size={17} />Limpiar datos de ejemplo</button>
        )}
        <button className={row} onClick={() => { exportBackup(state); notify('Copia de seguridad exportada'); onNavigate?.() }}><Download size={17} />Exportar copia</button>
        <button className={row} onClick={() => file.current?.click()}><Upload size={17} />Importar copia</button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Archivo de copia" />
        <button className={row} onClick={toggle}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
        </button>
        <p role="status" className={`px-2.5 pt-3 text-xs ${saved ? 'text-muted' : 'font-medium text-holiday'}`}>
          {saved ? 'Guardado en este navegador' : 'No se puede guardar en este navegador. Exporta una copia para no perder los cambios.'}
        </p>
      </div>
    </div>
  )
}

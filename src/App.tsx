import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DayDialog } from './components/DayDialog'
import { NAV, Sidebar } from './components/Sidebar'
import { Modal } from './components/ui'
import { useRoute } from './lib/route'
import { useStore } from './store'
import { InboxView } from './views/InboxView'
import { MonthView } from './views/MonthView'
import { WeekView } from './views/WeekView'
import { YearView } from './views/YearView'

export default function App() {
  const { route, go } = useRoute()
  const { toast, closeToast, confirm, setConfirm, dayRequest } = useStore()
  const [menu, setMenu] = useState(false)
  const main = useRef<HTMLElement>(null)

  useEffect(() => { main.current?.scrollTo(0, 0) }, [route.view])

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 overflow-y-auto border-r border-line bg-side md:block">
        <Sidebar view={route.view} go={go} />
      </aside>
      <div className="flex items-center justify-between border-b border-line px-4 py-1.5 md:hidden">
        <span className="font-semibold">Agenda 2027</span>
        <button className="icon-btn -mr-1.5" aria-label="Abrir menú" onClick={() => setMenu(true)}><Menu size={20} /></button>
      </div>

      <main ref={main} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-9">
          {route.view === 'anual' && <YearView go={go} />}
          {route.view === 'mes' && <MonthView month={route.month} go={go} />}
          {route.view === 'semana' && <WeekView key={route.week} monday={route.week} go={go} />}
          {route.view === 'revision' && <InboxView monday={route.week} go={go} />}
        </div>
      </main>

      <nav aria-label="Vistas" className="grid grid-cols-4 border-t border-line bg-side pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ id, short, Icon }) => (
          <button key={id} aria-current={route.view === id ? 'page' : undefined} onClick={() => go({ view: id })}
            className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${route.view === id ? 'text-accent' : 'text-muted'}`}>
            <Icon size={20} />{short}
          </button>
        ))}
      </nav>

      {menu && (
        <Modal side title="Menú" onClose={() => setMenu(false)}>
          <Sidebar view={route.view} go={go} onNavigate={() => setMenu(false)} />
        </Modal>
      )}
      {dayRequest && <DayDialog key={`${dayRequest.date}/${dayRequest.eventId}`} request={dayRequest} go={go} />}
      {confirm && (
        <Modal title={confirm.title} onClose={() => setConfirm(null)}>
          <p className="text-muted">{confirm.body}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn" onClick={() => setConfirm(null)}>Cancelar</button>
            <button className="btn btn-main" onClick={() => { confirm.onConfirm(); setConfirm(null) }}>{confirm.action}</button>
          </div>
        </Modal>
      )}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-10 flex justify-center px-4 md:bottom-6">
        {toast && (
          <div className="pointer-events-auto flex items-center gap-1 rounded-lg bg-ink py-1.5 pr-1.5 pl-4 text-bg shadow-lg">
            <span className="py-1">{toast.message}</span>
            {toast.undo && <button className="ml-2 rounded px-2 py-1 font-semibold underline underline-offset-2" onClick={toast.undo}>Deshacer</button>}
            <button className="rounded p-1.5" aria-label="Cerrar aviso" onClick={closeToast}><X size={15} /></button>
          </div>
        )}
      </div>
    </div>
  )
}

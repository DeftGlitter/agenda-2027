import { Ellipsis, Menu, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DayDialog } from './components/DayDialog'
import { Scene } from './components/Scene'
import { Palette } from './components/Palette'
import { NAV, Sidebar } from './components/Sidebar'
import { SyncDialog } from './components/SyncDialog'
import { Modal } from './components/ui'
import { addDays, FIRST_WEEK, inYear, LAST_WEEK, MONTH_KEYS, startDay, today, weekDays } from './lib/dates'
import { useRoute, type View } from './lib/route'
import { useStore } from './store'
import { InboxView } from './views/InboxView'
import { MonthView } from './views/MonthView'
import { PendingView } from './views/PendingView'
import { TodayView } from './views/TodayView'
import { WeekView } from './views/WeekView'
import { WellbeingView } from './views/WellbeingView'
import { YearView } from './views/YearView'

/** Vistas a mano en el móvil; el resto está en «Más». */
const MOBILE: View[] = ['hoy', 'mes', 'semana', 'pendientes']

export default function App() {
  const { route, go } = useRoute()
  const { toast, closeToast, confirm, setConfirm, dayRequest, openDay } = useStore()
  const [menu, setMenu] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [palette, setPalette] = useState(false)
  const main = useRef<HTMLElement>(null)

  useEffect(() => { main.current?.scrollTo(0, 0) }, [route.view])

  // La app instalada puede pasar días en segundo plano: al volver, se pone en el día actual.
  const [, setDate] = useState(today)
  const opened = useRef(startDay())
  useEffect(() => {
    const refresh = () => {
      if (document.hidden) return
      setDate(today())
      const now = startDay()
      if (now === opened.current) return
      if (route.view === 'hoy' && route.day === opened.current) go({ day: now })
      opened.current = now
    }
    document.addEventListener('visibilitychange', refresh)
    const t = setInterval(refresh, 60_000)
    return () => { document.removeEventListener('visibilitychange', refresh); clearInterval(t) }
  }, [route, go])

  // Atajos: 1–7 cambian de vista, ←/→ pasan página, N crea un evento, Ctrl+K o / abren la búsqueda.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return setPalette(true) }
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key === '/') { e.preventDefault(); setPalette(true) }
      else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        if (route.view === 'hoy') return openDay({ date: route.day, eventId: null })
        const days = route.view === 'mes' ? [`${route.month}-01`] : weekDays(route.week).filter(inYear)
        const near = !['mes', 'semana', 'revision'].includes(route.view) || startDay().startsWith(route.month) && route.view === 'mes' || days.includes(startDay())
        openDay({ date: near ? startDay() : days[0], eventId: null })
      } else if (/^[1-7]$/.test(e.key)) go({ view: NAV[Number(e.key) - 1].id })
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const n = e.key === 'ArrowRight' ? 1 : -1
        if (route.view === 'mes') { const m = MONTH_KEYS[MONTH_KEYS.indexOf(route.month) + n]; if (m) go({ month: m }) }
        else if (route.view === 'hoy') { const d = addDays(route.day, n); if (inYear(d)) go({ day: d }) }
        else if (route.view === 'semana' || route.view === 'revision') { const w = addDays(route.week, 7 * n); if (w >= FIRST_WEEK && w <= LAST_WEEK) go({ week: w }) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [route, go, openDay])

  /** Cambia con la página para que se repita la animación; la revisión conserva su temporizador. */
  const page = route.view === 'mes' ? route.month : route.view === 'semana' ? route.week : route.view

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 overflow-y-auto cover bg-side md:block">
        <Sidebar route={route} go={go} onSearch={() => setPalette(true)} onSync={() => setSyncing(true)} />
      </aside>
      <div className="cover flex items-center bg-side px-4 py-1.5 md:hidden">
        <span className="flex-1 text-muted">Agenda <span className="display text-xl text-gilt">2027</span></span>
        <button className="icon-btn" aria-label="Buscar o crear" onClick={() => setPalette(true)}><Search size={19} /></button>
        <button className="icon-btn -mr-1.5" aria-label="Abrir menú" onClick={() => setMenu(true)}><Menu size={20} /></button>
      </div>

      <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      {route.view === 'hoy' && <Scene />}
      <main ref={main} className="relative h-full overflow-x-hidden overflow-y-auto">
        <div key={page} className={`page-${route.dir} mx-auto px-4 ${route.view === 'mes' || route.view === 'semana' ? 'max-w-[100rem] py-5 md:px-7 md:py-6' : 'max-w-6xl py-6 md:px-10 md:py-10'}`}>
          {route.view === 'hoy' && <TodayView day={route.day} go={go} />}
          {route.view === 'anual' && <YearView route={route} go={go} />}
          {route.view === 'mes' && <MonthView route={route} go={go} />}
          {route.view === 'semana' && <WeekView key={route.week} route={route} go={go} />}
          {route.view === 'pendientes' && <PendingView />}
          {route.view === 'bienestar' && <WellbeingView />}
          {route.view === 'revision' && <InboxView monday={route.week} go={go} />}
        </div>
      </main>
      </div>

      <nav aria-label="Vistas" className="cover grid grid-cols-5 bg-side pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.filter((n) => MOBILE.includes(n.id)).map(({ id, short, Icon }) => (
          <button key={id} aria-current={route.view === id ? 'page' : undefined} onClick={() => go({ view: id })}
            className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${route.view === id ? 'text-accent' : 'text-muted'}`}>
            <Icon size={20} />{short}
          </button>
        ))}
        <button onClick={() => setMenu(true)} className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${MOBILE.includes(route.view) ? 'text-muted' : 'text-accent'}`}><Ellipsis size={20} />Más</button>
      </nav>

      {menu && (
        <Modal side title="Menú" onClose={() => setMenu(false)}>
          <Sidebar route={route} go={go} onSearch={() => setPalette(true)} onSync={() => setSyncing(true)} onNavigate={() => setMenu(false)} />
        </Modal>
      )}
      {dayRequest && <DayDialog key={`${dayRequest.date}/${dayRequest.eventId}`} request={dayRequest} go={go} />}
      {syncing && <SyncDialog onClose={() => setSyncing(false)} />}
      {palette && <Palette route={route} go={go} onClose={() => setPalette(false)} />}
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
          <div className="rise pointer-events-auto flex items-center gap-1 rounded-lg bg-ink py-1.5 pr-1.5 pl-4 text-bg shadow-lg">
            <span className="py-1">{toast.message}</span>
            {toast.undo && <button className="ml-2 rounded px-2 py-1 font-semibold underline underline-offset-2" onClick={toast.undo}>Deshacer</button>}
            <button className="rounded p-1.5" aria-label="Cerrar aviso" onClick={closeToast}><X size={15} /></button>
          </div>
        )}
      </div>
    </div>
  )
}

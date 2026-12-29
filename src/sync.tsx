import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type * as Cloud from './lib/cloud'
import { clearDemo } from './lib/demo'
import { apply, diff, flatten, HEALTH, isEmpty, unflatten, type Flat } from './lib/flat'
import { KEY, SYNC_KEY } from './lib/storage'
import { useStore } from './store'

type Status = 'off' | 'connecting' | 'saving' | 'synced' | 'offline' | 'error'
interface Base { uid: string; health: boolean; flat: Flat }
interface Sync {
  status: Status
  email: string | null
  health: boolean
  error: string
  /** Descarga Firebase; hasta que alguien quiere sincronizar no se contacta con Google. */
  prepare: () => Promise<void>
  ready: boolean
  enter: () => Promise<void>
  leave: () => Promise<void>
  setHealth: (on: boolean) => Promise<void>
  wipe: () => Promise<void>
}

const Context = createContext<Sync | null>(null)
const readBase = (): Base | null => {
  try {
    const b = JSON.parse(localStorage.getItem(SYNC_KEY) ?? 'null')
    return b && typeof b.uid === 'string' && b.flat && typeof b.flat === 'object' ? b : null
  } catch { return null }
}
const message = (code: string) =>
  /permission-denied/.test(code) ? 'Esta cuenta no tiene acceso a la sincronización. Entra con la cuenta autorizada.'
  : /popup-blocked/.test(code) ? 'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes y vuelve a intentarlo.'
  : /unauthorized-domain/.test(code) ? 'Falta autorizar esta web en Firebase, en Authentication, Configuración, Dominios autorizados.'
  : /operation-not-allowed|configuration-not-found/.test(code) ? 'Falta activar el acceso con Google en Firebase Authentication.'
  : /network/.test(code) ? 'No hay conexión. Inténtalo cuando vuelvas a tener internet.'
  : 'No se ha podido sincronizar. Inténtalo de nuevo en unos minutos.'
const codeOf = (e: unknown) => String((e as { code?: string })?.code ?? e)

export function SyncProvider({ children }: { children: ReactNode }) {
  const { state, receive, latest, notify } = useStore()
  const [cloud, setCloud] = useState<typeof Cloud | null>(null)
  const [user, setUser] = useState<{ uid: string; email: string | null } | null>(null)
  const [status, setStatus] = useState<Status>(() => (readBase() ? 'connecting' : 'off'))
  const [health, setHealthState] = useState(() => readBase()?.health ?? false)
  const [error, setError] = useState('')
  const base = useRef<Base | null>(null)
  const sending = useRef(false)
  /** Tras borrar la nube se ignoran los avisos que queden: parecerían una cuenta nueva. Se reabre al volver a entrar. */
  const closed = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const setBase = useCallback((b: Base | null) => {
    base.current = b
    try {
      if (b) localStorage.setItem(SYNC_KEY, JSON.stringify(b))
      else localStorage.removeItem(SYNC_KEY)
    } catch { /* sin espacio: se recalculará con el próximo aviso del servidor */ }
  }, [])

  const prepare = useCallback(async () => {
    try { setCloud(await import('./lib/cloud')) } catch { setError(message('network')) }
  }, [])
  // Si este dispositivo ya estaba conectado, se retoma al abrir.
  useEffect(() => { if (readBase()) void prepare() }, [prepare])
  useEffect(() => cloud?.watchUser((u) => {
    setUser(u && { uid: u.uid, email: u.email })
    if (!u) { closed.current = false; setStatus('off') }
  }), [cloud])

  /** Envía lo que ha cambiado aquí. La referencia solo avanza cuando el servidor lo confirma. */
  const push = useCallback(async () => {
    clearTimeout(timer.current)
    const from = base.current
    if (!cloud || !from || sending.current) return
    const changes = diff(from.flat, flatten(latest(), from.health))
    if (isEmpty(changes)) return setStatus(navigator.onLine ? 'synced' : 'offline')
    sending.current = true
    setStatus(navigator.onLine ? 'saving' : 'offline')
    try {
      await cloud.send(from.uid, changes)
      sending.current = false
      const now = base.current as Base | null
      if (now?.uid === from.uid) { setBase({ ...now, flat: apply(now.flat, changes) }); void push() }
    } catch (e) {
      sending.current = false
      setStatus('error')
      setError(message(codeOf(e)))
    }
  }, [cloud, latest, setBase])

  const onRemote = useCallback((uid: string, r: Cloud.Remote) => {
    const here = latest()
    const known = base.current
    if (closed.current || (!known && sending.current)) return
    if (!r.ready) {
      if (known) {
        // La nube se vació desde otro dispositivo: aquí se conserva todo y se deja de sincronizar.
        closed.current = true
        setBase(null)
        notify('La copia en la nube se ha borrado. Tu agenda sigue en este dispositivo.')
        return void cloud?.leave()
      }
      // Primera vez: la agenda de este dispositivo pasa a ser la de la cuenta.
      sending.current = true
      const flat = flatten(here, false)
      cloud?.send(uid, flat, true).then(() => { sending.current = false; setBase({ uid, health: false, flat }); void push() },
        (e) => { sending.current = false; setStatus('error'); setError(message(codeOf(e))) })
      return
    }
    setHealthState(r.health)
    // Se pasa por la validación de la app: así una pieza desconocida nunca se toma por borrada.
    const clean = (f: Flat, health: boolean) => flatten(unflatten(f, here, health), health)
    const remote = clean(r.flat, r.health)
    let merged: Flat
    let local = here
    if (known) {
      const ref = known.health === r.health ? known.flat : { ...known.flat, [HEALTH]: {} }
      merged = apply(remote, diff(ref, flatten(here, r.health)))
      if (here.demoExtras && !merged.ajustes?.demoExtras) {
        // Los ejemplos se limpiaron en otro dispositivo: aquí también sobran los de Bienestar.
        const copy = structuredClone(here)
        clearDemo(copy)
        local = { ...here, metricLog: copy.metricLog }
      }
    } else {
      // Dispositivo nuevo en una cuenta con agenda: se suman sus cosas, sin los ejemplos, y manda la nube.
      try { localStorage.setItem(`${KEY}.antes-de-sincronizar`, JSON.stringify(here)) } catch { /* copia opcional */ }
      const own = structuredClone(here)
      clearDemo(own)
      local = own
      const mine = flatten(own, r.health)
      merged = { ...remote }
      for (const [doc, keys] of Object.entries(mine)) merged[doc] = { ...keys, ...remote[doc] }
    }
    setBase({ uid, health: r.health, flat: remote })
    const next = unflatten(merged, local, r.health)
    if (!isEmpty(diff(flatten(here, true), flatten(next, true)))) receive(next)
    setError('')
    void push()
  }, [cloud, latest, notify, push, receive, setBase])

  const uid = user?.uid
  useEffect(() => {
    if (!cloud || !uid) return
    const saved = readBase()
    base.current = saved?.uid === uid ? saved : null
    sending.current = false
    setStatus('connecting')
    return cloud.listen(uid, (r) => onRemote(uid, r), (code) => {
      setError(message(code))
      setStatus('error')
      if (/permission-denied/.test(code)) { if (!readBase()) void cloud.leave() }
    })
  }, [cloud, uid, onRemote])

  // Se agrupan los cambios para no escribir en cada tecla; al salir de la app se envía lo pendiente.
  useEffect(() => {
    if (!uid) return
    timer.current = setTimeout(() => void push(), 1200)
    return () => clearTimeout(timer.current)
  }, [state, uid, push])
  useEffect(() => {
    const flush = () => void push()
    const onHide = () => { if (document.hidden) flush() }
    const offline = () => setStatus((s) => (s === 'off' ? s : 'offline'))
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('online', flush)
    window.addEventListener('offline', offline)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('online', flush)
      window.removeEventListener('offline', offline)
    }
  }, [push])

  const guarded = useCallback((job: () => Promise<void>) => async () => {
    setError('')
    try { await job() } catch (e) {
      const code = codeOf(e)
      if (!/popup-closed|cancelled-popup/.test(code)) setError(message(code))
    }
  }, [])
  const value = useMemo<Sync>(() => ({
    status, health, error, prepare, ready: !!cloud, email: user?.email ?? null,
    enter: guarded(async () => { await cloud?.enter() }),
    leave: guarded(async () => { await push(); await cloud?.leave() }),
    setHealth: (on) => guarded(async () => { if (cloud && uid) await cloud.setHealth(uid, on) })(),
    wipe: guarded(async () => { if (cloud && uid) {
      closed.current = true
      try { await cloud.wipe(uid) } catch (e) { closed.current = false; throw e }
      setBase(null)
      await cloud.leave()
    } }),
  }), [status, health, error, prepare, cloud, user, uid, guarded, push, setBase])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useSync() {
  const s = useContext(Context)
  if (!s) throw new Error('useSync necesita SyncProvider')
  return s
}
export const STATUS_TEXT: Record<Status, string> = {
  off: 'Guardado en este dispositivo', connecting: 'Conectando con la nube', saving: 'Sincronizando',
  synced: 'Sincronizado', offline: 'Sin conexión: se subirá al volver', error: 'La sincronización tiene un problema',
}

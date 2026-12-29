import { useSyncExternalStore } from 'react'

interface InstallEvent extends Event { prompt: () => Promise<unknown> }

let pending: InstallEvent | null = null
const listeners = new Set<() => void>()
const set = (e: InstallEvent | null) => { pending = e; listeners.forEach((l) => l()) }

/** Se llama al arrancar: el navegador puede ofrecer la instalación antes de que React pinte. */
export function setupApp() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as InstallEvent) })
  window.addEventListener('appinstalled', () => set(null))
  // Pide que el sistema no borre los datos cuando ande justo de espacio.
  navigator.storage?.persist?.().catch(() => {})
  if (import.meta.env.PROD && 'serviceWorker' in navigator)
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
}

/** Función para instalar la app, o null si el navegador no lo ofrece o ya está instalada. */
export function useInstall() {
  const event = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => pending)
  return event && (() => { set(null); void event.prompt() })
}

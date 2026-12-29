import { Cloud, LogOut, Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { useStore } from '../store'
import { STATUS_TEXT, useSync } from '../sync'
import { Check, Modal } from './ui'

export function SyncDialog({ onClose }: { onClose: () => void }) {
  const { setConfirm } = useStore()
  const sync = useSync()
  const { prepare } = sync
  // Se descarga antes de pulsar «Entrar»: si no, el navegador bloquearía la ventana de Google.
  useEffect(() => { void prepare() }, [prepare])
  return (
    <Modal title="Sincronizar dispositivos" onClose={onClose}>
      {!sync.email ? (
        <>
          <p className="leading-relaxed text-muted">Entra con la misma cuenta de Google en el móvil y en la tablet, y verás la misma agenda en los dos. Lo que tengas en este dispositivo no se pierde: se une a lo que haya en la cuenta.</p>
          <p className="mt-2 text-xs text-muted">Por ahora solo puede sincronizar la cuenta autorizada. Sin entrar, la agenda sigue funcionando igual en este dispositivo.</p>
          <button className="btn btn-main mt-5 w-full !py-2.5" disabled={!sync.ready} onClick={() => void sync.enter()}><Cloud size={17} />{sync.ready ? 'Entrar con Google' : 'Preparando'}</button>
        </>
      ) : (
        <>
          <p className="font-medium break-words">{sync.email}</p>
          <p role="status" className="mt-0.5 text-muted">{STATUS_TEXT[sync.status]}</p>
          <div className="mt-5 flex items-start gap-3 border-t border-line pt-4">
            <span className="pt-0.5"><Check checked={sync.health} label="Sincronizar también Bienestar" onChange={() => void sync.setHealth(!sync.health)} /></span>
            <p><span className="font-medium">Sincronizar también Bienestar</span><span className="mt-0.5 block text-xs text-muted">Ánimo, ansiedad, salud y lo demás que apuntes. Si lo desactivas, se borra de la nube y cada dispositivo conserva lo suyo.</span></p>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-line pt-4">
            <button className="btn text-holiday" onClick={() => {
              onClose()
              setConfirm({ title: '¿Borrar la agenda de la nube?', body: 'Se borra la copia de tu cuenta y se cierra la sesión. Cada dispositivo conserva la agenda que tiene ahora, pero dejarán de sincronizarse.', action: 'Borrar de la nube', onConfirm: () => void sync.wipe() })
            }}><Trash2 size={15} />Borrar de la nube</button>
            <button className="btn btn-line" onClick={() => void sync.leave()}><LogOut size={15} />Cerrar sesión</button>
          </div>
        </>
      )}
      {sync.error && <p role="alert" className="mt-4 font-medium text-holiday">{sync.error}</p>}
    </Modal>
  )
}

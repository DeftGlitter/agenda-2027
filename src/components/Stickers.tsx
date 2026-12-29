import { SmilePlus } from 'lucide-react'
import { MAX_STICKERS } from '../lib/data'
import { fmtDay } from '../lib/dates'
import { useStore } from '../store'
import { EmojiButton } from './Emoji'

/** Pegatinas de un día: se añaden con el selector y se quitan pulsándolas. */
export function Stickers({ date, big }: { date: string; big?: boolean }) {
  const { state, update } = useStore()
  const own = state.stickers[date] ?? []
  return (
    <div className="flex items-center gap-1" role="group" aria-label={`Pegatinas del ${fmtDay(date)}`}>
      {own.map((e, i) => (
        <button key={`${e}${i}`} type="button" title="Quitar pegatina" aria-label={`Quitar pegatina ${e}`}
          className={`pop transition hover:scale-110 hover:-rotate-6 ${big ? 'text-3xl' : 'text-2xl'}`}
          onClick={() => update((s) => { const l = (s.stickers[date] ?? []).filter((_, k) => k !== i); if (l.length) s.stickers[date] = l; else delete s.stickers[date] }, 'Pegatina quitada')}>{e}</button>
      ))}
      {own.length < MAX_STICKERS && (
        <EmojiButton label="Añadir pegatina" onPick={(e) => update((s) => { (s.stickers[date] ??= []).push(e) })}><SmilePlus size={big ? 22 : 18} /></EmojiButton>
      )}
    </div>
  )
}

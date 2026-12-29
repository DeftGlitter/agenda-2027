import { Smile } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'

const GROUPS: { icon: string; name: string; list: string }[] = [
  { icon: '😊', name: 'Caras', list: '😀 😄 😁 😂 🥹 😊 😇 🙂 😉 😍 🥰 😘 😋 😎 🤓 🥳 🤩 😌 😴 🤔 😐 😕 😟 😢 😭 😤 😡 🤯 😱 😰 🤒 🤕 🤗 🫠 🫶 👍 👎 👏 🙌 🙏 💪 ✌️ 🤞 👋' },
  { icon: '⭐', name: 'Símbolos', list: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💖 💘 💯 ⭐ 🌟 ✨ ⚡ 🔥 💥 ✅ ❌ ❗ ❓ ⏰ ⏳ 📌 📍 🔔 🎯 🏆 🥇 🏅 🎉 🎊 🎁 🎈 🎀 👑 💎 🍀 🌈 ♻️' },
  { icon: '🏃', name: 'Salud y deporte', list: '🏃 🚶 🚴 🏊 🏋️ 🤸 🧘 ⚽ 🏀 🎾 🏓 🏐 ⛷️ 🥾 🧗 🥊 🛌 😴 💧 🥗 🍎 🥦 💊 🩺 🦷 🧠 🫀 ❤️‍🩹 🚭 ⚖️' },
  { icon: '🏠', name: 'Vida diaria', list: '🏠 🏡 🛋️ 🛁 🧹 🧺 🧽 🛒 🍽️ 🍳 ☕ 🍵 🍕 🍰 🎂 🍷 🍻 👶 👨‍👩‍👧 👵 🐶 🐱 🪴 🌻 💐 📦 🔧 🔑 🚗 💡 👕 💇 🪪 💌 📱' },
  { icon: '💼', name: 'Trabajo y estudio', list: '💼 💻 🖥️ 📈 📉 📊 📅 🗓️ 📝 ✏️ 📎 📁 📚 📖 🎓 🧑‍💻 🤝 📞 ✉️ 🧾 💶 💰 💳 🏦 🐖 🚀 ⚙️ 🧪 🗣️ 🏢' },
  { icon: '✈️', name: 'Viajes y ocio', list: '✈️ 🚆 🚌 ⛵ 🏖️ 🏝️ 🏔️ ⛺ 🌋 🗺️ 🧳 📷 🎬 🎵 🎤 🎸 🎹 🎨 🎮 🎲 🎭 🎟️ 🕺 💃 📺 🧩 🧵 🌍 🗽 🗼' },
  { icon: '☀️', name: 'Naturaleza', list: '☀️ 🌤️ ☁️ 🌧️ ⛈️ ❄️ ☃️ 🌙 🌌 🌊 🌱 🌳 🌲 🌵 🌸 🌹 🌷 🍁 🍂 🎃 🎄 🐣 🦋 🐝 🐢 🐬 🦊 🐻 🐼 🦄' },
]

/** Pone el emoji delante del texto; si ya empezaba por uno, lo sustituye. */
export const withEmoji = (text: string, emoji: string) =>
  `${emoji} ${text.replace(/^(?:\p{Extended_Pictographic}[\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]*)+\s*/u, '')}`

/** Botón que abre el selector de emojis por encima de todo, también dentro de los diálogos. */
export function EmojiButton({ onPick, label = 'Elegir emoji', children, className = 'icon-btn' }: { onPick: (emoji: string) => void; label?: string; children?: ReactNode; className?: string }) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const [group, setGroup] = useState(0)
  const [open, setOpen] = useState(false)
  const place = () => {
    const [p, r] = [panel.current!, button.current!.getBoundingClientRect()]
    const [w, h] = [Math.min(320, window.innerWidth - 16), 300]
    p.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8))}px`
    p.style.top = `${r.bottom + 6 + h < window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)}px`
  }
  return (
    <>
      <button ref={button} type="button" className={className} aria-label={label} title={label} popoverTarget={id} onClick={(e) => { e.stopPropagation(); place() }}>{children ?? <Smile size={18} />}</button>
      <div ref={panel} id={id} popover="auto" role="dialog" aria-label="Emojis" onToggle={(e) => setOpen(e.newState === 'open')} onClick={(e) => e.stopPropagation()}
        className="fixed inset-auto m-0 h-[300px] w-80 max-w-[calc(100vw-1rem)] rounded-xl bg-raise p-2 text-ink shadow-2xl">
        {open && (
          <>
            <div className="mb-1.5 flex justify-between border-b border-line pb-1.5">
              {GROUPS.map((g, i) => (
                <button key={g.name} type="button" title={g.name} aria-label={g.name} aria-pressed={i === group} onClick={() => setGroup(i)}
                  className={`flex size-9 items-center justify-center rounded-lg text-lg transition ${i === group ? 'bg-hover' : 'opacity-60 hover:opacity-100'}`}>{g.icon}</button>
              ))}
            </div>
            <div className="grid max-h-[232px] grid-cols-8 overflow-y-auto">
              {GROUPS[group].list.split(' ').map((e) => (
                <button key={e} type="button" onClick={() => { panel.current?.hidePopover(); onPick(e) }}
                  className="flex aspect-square items-center justify-center rounded-lg text-xl transition hover:scale-125 hover:bg-hover">{e}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}

import { memo } from 'react'

/** Pseudoaleatorio con semilla: el paisaje es siempre el mismo. */
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const stars = (() => {
  const r = random(27)
  return Array.from({ length: 46 }, () => ({ x: r() * 1600, y: r() * 420, r: 0.7 + r() * 1.5, o: 0.25 + r() * 0.6 }))
})()
/** Fila de pinos, cada uno con tres pisos de ramas. */
const forest = (seed: number, base: number, min: number, max: number, step: number) => {
  const r = random(seed)
  let d = ''
  for (let x = -20; x < 1640; x += step * (0.6 + r() * 0.8)) {
    const h = min + r() * (max - min)
    for (const [top, bottom, w] of [[0, 0.45, 0.15], [0.24, 0.72, 0.22], [0.5, 1, 0.29]])
      d += `M${x.toFixed(0)} ${(base - h + h * top).toFixed(0)}L${(x + h * w).toFixed(0)} ${(base - h + h * bottom).toFixed(0)}H${(x - h * w).toFixed(0)}Z`
  }
  return `${d}M-20 ${base - 14}H1640V920H-20Z`
}
const back = forest(5, 850, 50, 105, 34)
const front = forest(11, 900, 70, 150, 52)

/** Paisaje de fondo de la pantalla Hoy. */
export const Scene = memo(function Scene() {
  return (
    <svg aria-hidden viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className="scene page-fade absolute inset-0 size-full">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#12382b" /><stop offset=".45" stopColor="#3b5c3c" /><stop offset=".78" stopColor="#98934f" />
        </linearGradient>
        <radialGradient id="glow" cx=".5" cy=".74" r=".42"><stop offset="0" stopColor="#f5cf74" stopOpacity=".55" /><stop offset="1" stopColor="#f5cf74" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#sky)" />
      <rect width="1600" height="900" fill="url(#glow)" />
      {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff6df" opacity={s.o} />)}
      <path fill="#5c7147" d="M-20 760 160 560 270 660 420 470 590 690 720 590 850 700 1010 500 1130 640 1290 440 1460 650 1540 580 1640 680V900H-20Z" />
      <path fill="#36573e" d="M-20 700 110 610 300 780 470 670 640 800 800 720 960 800 1130 660 1330 790 1480 620 1640 760V900H-20Z" />
      <path fill="#1f4534" d={back} />
      <path fill="#0e2a20" d={front} />
    </svg>
  )
})

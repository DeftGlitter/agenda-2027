import { ChevronLeft, ChevronRight, HeartHandshake, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo, useState, type PointerEvent } from 'react'
import { CheckIn, MetricsButton } from '../components/CheckIn'
import { Header, Progress } from '../components/ui'
import { addDays, capital, clamp, FIRST_DAY, fmtDay, fmtLong, LAST_DAY, MONTH_KEYS, monthDays, monthName, startDay, weekDays, mondayOf } from '../lib/dates'
import { fmtValue, relations, strained, summarize, weekdayPattern, type Summary } from '../lib/wellbeing'
import { useStore } from '../store'
import type { Metric } from '../types'

const join = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`)

const moved = (s: Summary) => `${s.metric.name.toLowerCase()} (${s.trend?.up ? 'sube' : 'baja'})`

export function WellbeingView() {
  const { state } = useStore()
  const [day, setDay] = useState(startDay())
  const [month, setMonth] = useState<string | null>(startDay().slice(0, 7))
  const i = month ? MONTH_KEYS.indexOf(month) : -1
  const { days, summaries, related, patterns, habits } = useMemo(() => {
    const days = month ? monthDays(month) : MONTH_KEYS.flatMap(monthDays)
    const previous = month && MONTH_KEYS.indexOf(month) > 0 ? monthDays(MONTH_KEYS[MONTH_KEYS.indexOf(month) - 1]) : []
    const marked = Object.values(state.habitLog).flat().filter((d) => days.includes(d)).sort()
    // Se cuenta hasta hoy (o hasta el último día marcado), no los días que aún no han llegado.
    const until = [startDay(), marked[marked.length - 1] ?? ''].sort()[1]
    const passed = days.filter((d) => d <= until)
    return {
      days,
      summaries: state.metrics.map((m) => summarize(state, m, days, previous)),
      related: relations(state, days),
      patterns: state.metrics.map((m) => weekdayPattern(state, m, days)).filter((x) => x !== null).slice(0, 3),
      habits: state.habits.map((h) => ({ ...h, n: passed.filter((d) => state.habitLog[h.id]?.includes(d)).length, of: passed.length })).filter((h) => h.of).sort((a, b) => b.n - a.n),
    }
  }, [state, month])
  const total = Math.max(0, ...summaries.map((s) => s.n))
  const good = summaries.filter((s) => s.trend?.tone === 'good').map(moved)
  const bad = summaries.filter((s) => s.trend?.tone === 'bad').map(moved)
  const worry = strained(state, days[days.length - 1])
  const period = month ? monthName(month).toLowerCase() : '2027'

  return (
    <>
      <Header title="Bienestar" sub="Apunta cómo estás y descubre qué te sienta bien" />
      <section className="panel" aria-label="Registro del día">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="-ml-2 flex items-center">
            <button className="icon-btn" aria-label="Día anterior" disabled={day <= FIRST_DAY} onClick={() => setDay(addDays(day, -1))}><ChevronLeft size={17} /></button>
            <h2 className="text-base font-semibold">{capital(fmtLong(day))}</h2>
            <button className="icon-btn" aria-label="Día siguiente" disabled={day >= LAST_DAY} onClick={() => setDay(clamp(addDays(day, 1), FIRST_DAY, LAST_DAY))}><ChevronRight size={17} /></button>
          </div>
          <MetricsButton />
        </div>
        <CheckIn date={day} />
      </section>

      <div className="mt-9 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="-ml-2 flex items-center">
          <button className="icon-btn" aria-label="Mes anterior" disabled={i <= 0} onClick={() => setMonth(MONTH_KEYS[i - 1])}><ChevronLeft size={18} /></button>
          <h2 className="text-2xl font-bold tracking-tight">{month ? monthName(month) : 'Todo 2027'}</h2>
          <button className="icon-btn" aria-label="Mes siguiente" disabled={!month || i >= 11} onClick={() => setMonth(MONTH_KEYS[i + 1])}><ChevronRight size={18} /></button>
        </div>
        <div role="radiogroup" aria-label="Periodo" className="flex rounded-lg bg-hover p-0.5">
          {([['Mes', true], ['Año', false]] as const).map(([name, isMonth]) => (
            <button key={name} role="radio" aria-checked={!!month === isMonth} onClick={() => setMonth(isMonth ? (month ?? startDay().slice(0, 7)) : null)}
              className={`rounded-md px-4 py-1 font-medium transition ${!!month === isMonth ? 'bg-raise shadow-sm' : 'text-muted'}`}>{name}</button>
          ))}
        </div>
      </div>

      <section className="panel" aria-label="Interpretación">
        <h3 className="mb-1 text-base font-semibold">Qué dicen tus datos</h3>
        {total < 5 ? (
          <p className="text-muted">{total ? `Llevas ${total} ${total === 1 ? 'día apuntado' : 'días apuntados'} en ${period}.` : `Aún no hay nada apuntado en ${period}.`} Con 8 días verás tendencias, y con más, qué hábitos coinciden con tus mejores días.</p>
        ) : (
          <>
            <p className="text-lg leading-snug font-medium">
              {good.length > 0 && <>Van a mejor: {join(good)}. </>}{bad.length > 0 && <>Van a peor: {join(bad)}. </>}
              {!good.length && !bad.length && 'Te mantienes estable, sin cambios claros. '}
            </p>
            <ul className="mt-4 space-y-3">
              {related.map((r) => (
                <li key={r.id} className="flex gap-3">
                  <span className="text-xl leading-tight">{r.emoji}</span>
                  <p className="leading-snug">{r.text} <span className="text-xs whitespace-nowrap text-muted">{r.detail}</span></p>
                </li>
              ))}
              {patterns.map((t) => <li key={t} className="flex gap-3"><span className="text-xl leading-tight">📅</span><p className="leading-snug">{t}</p></li>)}
            </ul>
            {!related.length && <p className="mt-2 text-muted">Todavía no aparece una relación clara entre tus hábitos y cómo te sientes. Sigue apuntando unos días más.</p>}
          </>
        )}
        {worry.length > 0 && (
          <p className="mt-4 flex gap-3 rounded-lg bg-tint p-3 leading-snug"><HeartHandshake size={20} className="shrink-0 text-accent" />
            <span>Tus últimos registros de {join(worry.map((m) => m.name.toLowerCase()))} indican una temporada difícil. Si te está pesando, hablarlo con alguien de confianza o con un profesional puede ayudarte.</span></p>
        )}
        <p className="mt-4 text-xs text-muted">Que dos cosas coincidan no significa que una cause la otra. Es una orientación a partir de lo que apuntas, no un diagnóstico.</p>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaries.map((s) => <MetricCard key={s.metric.id} summary={s} days={days} yearly={!month} />)}
        {habits.length > 0 && (
          <section className="panel" aria-label="Constancia en los hábitos">
            <h3 className="mb-2 text-base font-semibold">Constancia en los hábitos</h3>
            <ul className="space-y-2.5">
              {habits.map((h) => (
                <li key={h.id}><p className="mb-1 flex justify-between gap-2"><span className="truncate">{h.name}</span><span className="shrink-0 text-muted tabular-nums">{Math.round((h.n / h.of) * 100)} %</span></p>
                  <Progress label={h.name} value={(h.n / h.of) * 100} /></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}

function MetricCard({ summary: { metric, n, mean, trend }, days, yearly }: { summary: Summary; days: string[]; yearly: boolean }) {
  const { state } = useStore()
  const Arrow = trend?.up ? TrendingUp : TrendingDown
  const color = trend?.tone === 'good' ? 'var(--cat-personal)' : trend?.tone === 'bad' ? 'var(--holiday)' : 'var(--muted)'
  return (
    <section className="panel" aria-label={metric.name}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold"><span className="text-xl">{metric.emoji}</span>{metric.name}</h3>
        <p className="text-right"><span className="display text-2xl tabular-nums">{n ? fmtValue(metric, mean) : '–'}</span><span className="block text-xs text-muted">{metric.kind === 'escala' ? 'media sobre 5' : 'de media al día'}</span></p>
      </div>
      <LineChart metric={metric} log={state.metricLog[metric.id] ?? {}} days={days} yearly={yearly} />
      <p className="mt-2 flex min-h-5 items-center gap-1.5 text-[0.8125rem] text-muted">
        {trend ? <><Arrow size={16} className="shrink-0" style={{ color }} />
          <span>{trend.up ? 'Sube' : 'Baja'} de {fmtValue(metric, trend.from)} a {fmtValue(metric, trend.to)} {trend.against === 'mitad' ? 'en la segunda mitad' : 'frente al mes anterior'}</span></>
          : n >= 8 ? 'Sin cambios claros' : n ? `${n} ${n === 1 ? 'día apuntado' : 'días apuntados'}` : 'Sin datos todavía'}
      </p>
    </section>
  )
}

const [W, H, L, R, T, B] = [300, 112, 22, 8, 8, 18]

/** Evolución de un dato; en el año, media de cada semana. */
function LineChart({ metric, log, days, yearly }: { metric: Metric; log: Record<string, number>; days: string[]; yearly: boolean }) {
  const [hover, setHover] = useState<number | null>(null)
  const points = useMemo(() => {
    if (!yearly) return days.flatMap((d, i) => (d in log ? [{ x: i / (days.length - 1), v: log[d], label: fmtDay(d) }] : []))
    const mondays = [...new Set(days.map(mondayOf))]
    return mondays.flatMap((m, i) => {
      const v = weekDays(m).filter((d) => d in log).map((d) => log[d])
      return v.length ? [{ x: i / (mondays.length - 1), v: v.reduce((a, b) => a + b, 0) / v.length, label: `Semana del ${fmtDay(m)}` }] : []
    })
  }, [days, log, yearly])
  const values = points.map((p) => p.v)
  // Las cantidades parten de cero salvo que se muevan en un rango estrecho y alto (peso, por ejemplo).
  const top = metric.kind === 'escala' ? 5 : Math.max(1, ...values)
  const low = metric.kind === 'escala' ? 1 : values.length && Math.min(...values) > top * 0.6 ? Math.floor(Math.min(...values) * 0.95) : 0
  const px = (x: number) => L + x * (W - L - R)
  const py = (v: number) => T + (1 - (v - low) / (top - low || 1)) * (H - T - B)
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    if (points.length) setHover(points.reduce((b, p, i) => (Math.abs(px(p.x) - x) < Math.abs(px(points[b].x) - x) ? i : b), 0))
  }
  const h = hover !== null ? points[hover] : undefined
  const nf = (n: number) => fmtValue({ ...metric, unit: '' }, n)
  return (
    <div className="relative mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label={`Evolución de ${metric.name}: ${points.length ? points.map((p) => `${p.label}, ${fmtValue(metric, p.v)}`).join('; ') : 'sin datos'}`}
        onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
        {[top, (top + low) / 2, low].map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={py(v)} y2={py(v)} stroke="var(--line)" strokeWidth="1" /><text x={L - 5} y={py(v) + 3} textAnchor="end" fontSize="9" fill="var(--muted)">{nf(v)}</text></g>
        ))}
        {(yearly ? [['ene', 0], ['jul', 0.5], ['dic', 1]] as const : [['1', 0], [String(Math.round(days.length / 2)), (Math.round(days.length / 2) - 1) / (days.length - 1)], [String(days.length), 1]] as const).map(([t, x]) => (
          <text key={t} x={px(x)} y={H - 4} textAnchor={x === 0 ? 'start' : x === 1 ? 'end' : 'middle'} fontSize="9" fill="var(--muted)">{t}</text>
        ))}
        <path d={points.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)} ${py(p.v).toFixed(1)}`).join('')} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.length < 12 && points.map((p) => <circle key={p.label} cx={px(p.x)} cy={py(p.v)} r="3" fill="var(--accent)" />)}
        {h && <><line x1={px(h.x)} x2={px(h.x)} y1={T} y2={H - B} stroke="var(--faint)" strokeWidth="1" /><circle cx={px(h.x)} cy={py(h.v)} r="5" fill="var(--gilt)" stroke="var(--raise)" strokeWidth="2" /></>}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 -translate-y-full rounded-md bg-ink px-2 py-1 text-xs whitespace-nowrap text-bg" style={{ left: `${Math.min(80, Math.max(20, (px(h.x) / W) * 100))}%` }}>
          <span className="font-semibold">{fmtValue(metric, h.v)}</span> · {h.label}
        </div>
      )}
    </div>
  )
}

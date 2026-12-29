import { useCallback, useEffect, useState } from 'react'
import { FIRST_WEEK, inYear, isDate, LAST_WEEK, mondayOf, MONTH_KEYS, startDay } from './dates'

export type View = 'hoy' | 'anual' | 'mes' | 'semana' | 'pendientes' | 'suenos' | 'bienestar' | 'revision'
export interface Route { view: View; day: string; month: string; week: string; /** Sentido de la animación al pasar página. */ dir: 'next' | 'prev' | 'fade' }

const VIEWS: View[] = ['hoy', 'anual', 'mes', 'semana', 'pendientes', 'suenos', 'bienestar', 'revision']

/** Calcula hacia dónde se pasa la página; si nada cambia, conserva el mismo objeto. */
function turn(previous: Route, next: Route): Route {
  if (next.view === previous.view && next.day === previous.day && next.month === previous.month && next.week === previous.week) return previous
  const [a, b] = next.view === 'mes' ? [previous.month, next.month] : next.view === 'hoy' ? [previous.day, next.day] : [previous.week, next.week]
  return { ...next, dir: next.view !== previous.view || a === b ? 'fade' : b > a ? 'next' : 'prev' }
}

/** La ruta vive en el hash (#/semana/2027-01-04): funcionan «atrás» y los marcadores. */
function parse(previous: Route): Route {
  const [, view, param = ''] = location.hash.split('/')
  const next = { ...previous, view: VIEWS.includes(view as View) ? (view as View) : 'hoy' }
  if (next.view === 'hoy' && isDate(param) && inYear(param)) next.day = param
  if (next.view === 'mes' && MONTH_KEYS.includes(param)) next.month = param
  if ((next.view === 'semana' || next.view === 'revision') && isDate(param) && param >= FIRST_WEEK && param <= LAST_WEEK)
    next.week = mondayOf(param)
  return turn(previous, next)
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() =>
    parse({ view: 'hoy', day: startDay(), month: startDay().slice(0, 7), week: mondayOf(startDay()), dir: 'fade' }))

  useEffect(() => {
    const onHash = () => setRoute(parse)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback((patch: Partial<Route>) => {
    const next = turn(route, { ...route, ...patch })
    const param = next.view === 'mes' ? `/${next.month}` : ['anual', 'pendientes', 'suenos', 'bienestar'].includes(next.view) ? '' : next.view === 'hoy' ? `/${next.day}` : `/${next.week}`
    setRoute(next)
    location.hash = `/${next.view}${param}`
  }, [route])

  return { route, go }
}
export type Go = ReturnType<typeof useRoute>['go']

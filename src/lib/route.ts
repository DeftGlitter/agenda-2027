import { useCallback, useEffect, useState } from 'react'
import { FIRST_WEEK, isDate, LAST_WEEK, mondayOf, MONTH_KEYS, startDay } from './dates'

export type View = 'anual' | 'mes' | 'semana' | 'revision'
export interface Route { view: View; month: string; week: string; /** Sentido de la animación al pasar página. */ dir: 'next' | 'prev' | 'fade' }

const VIEWS: View[] = ['anual', 'mes', 'semana', 'revision']

/** Calcula hacia dónde se pasa la página; si nada cambia, conserva el mismo objeto. */
function turn(previous: Route, next: Route): Route {
  if (next.view === previous.view && next.month === previous.month && next.week === previous.week) return previous
  const [a, b] = next.view === 'mes' ? [previous.month, next.month] : [previous.week, next.week]
  return { ...next, dir: next.view !== previous.view || a === b ? 'fade' : b > a ? 'next' : 'prev' }
}

/** La ruta vive en el hash (#/semana/2027-01-04): funcionan «atrás» y los marcadores. */
function parse(previous: Route): Route {
  const [, view, param = ''] = location.hash.split('/')
  const next = { ...previous, view: VIEWS.includes(view as View) ? (view as View) : 'anual' }
  if (next.view === 'mes' && MONTH_KEYS.includes(param)) next.month = param
  if ((next.view === 'semana' || next.view === 'revision') && isDate(param) && param >= FIRST_WEEK && param <= LAST_WEEK)
    next.week = mondayOf(param)
  return turn(previous, next)
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() =>
    parse({ view: 'anual', month: startDay().slice(0, 7), week: mondayOf(startDay()), dir: 'fade' }))

  useEffect(() => {
    const onHash = () => setRoute(parse)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback((patch: Partial<Route>) => {
    const next = turn(route, { ...route, ...patch })
    const param = next.view === 'mes' ? `/${next.month}` : next.view === 'anual' ? '' : `/${next.week}`
    setRoute(next)
    location.hash = `/${next.view}${param}`
  }, [route])

  return { route, go }
}
export type Go = ReturnType<typeof useRoute>['go']

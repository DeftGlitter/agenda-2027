import { useCallback, useEffect, useState } from 'react'
import { FIRST_WEEK, isDate, LAST_WEEK, mondayOf, MONTH_KEYS, startDay } from './dates'

export type View = 'anual' | 'mes' | 'semana' | 'revision'
export interface Route { view: View; month: string; week: string }

const VIEWS: View[] = ['anual', 'mes', 'semana', 'revision']

/** La ruta vive en el hash (#/semana/2027-01-04): funcionan «atrás» y los marcadores. */
function parse(previous: Route): Route {
  const [, view, param = ''] = location.hash.split('/')
  const next = { ...previous, view: VIEWS.includes(view as View) ? (view as View) : 'anual' }
  if (next.view === 'mes' && MONTH_KEYS.includes(param)) next.month = param
  if ((next.view === 'semana' || next.view === 'revision') && isDate(param) && param >= FIRST_WEEK && param <= LAST_WEEK)
    next.week = mondayOf(param)
  return next
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() =>
    parse({ view: 'anual', month: startDay().slice(0, 7), week: mondayOf(startDay()) }))

  useEffect(() => {
    const onHash = () => setRoute(parse)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback((patch: Partial<Route>) => {
    const next = { ...route, ...patch }
    const param = next.view === 'mes' ? `/${next.month}` : next.view === 'anual' ? '' : `/${next.week}`
    setRoute(next)
    location.hash = `/${next.view}${param}`
  }, [route])

  return { route, go }
}
export type Go = ReturnType<typeof useRoute>['go']

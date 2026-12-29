import type { Category, Priority, State } from '../types'
import { emptyMonth, emptyState, emptyWeek, uid } from './data'
import { addDays, clamp, inYear, mondayOf, monthDays, startDay } from './dates'

const isDemo = (x: { id: string }) => x.id.startsWith('demo-')

/** Lunes sobre el que se construyen los ejemplos, para que se vean nada más abrir. */
export const demoMonday = () => clamp(mondayOf(startDay()), '2027-01-04', '2027-12-20')

/** Genera los ejemplos. Es determinista: el mismo lunes produce siempre los mismos datos. */
export function buildDemo(monday: string): State {
  const s = emptyState()
  s.demoAnchor = monday
  let n = 0
  const id = () => `demo-${++n}`
  const day = (offset: number) => addDays(monday, offset)

  s.goals = [
    { id: id(), title: 'Conseguir 20 clientes', progress: 25, current: 5, target: 20, unit: '' },
    { id: id(), title: 'Ahorrar para el fondo de emergencia', progress: 40, current: 2400, target: 6000, unit: '€' },
    { id: id(), title: 'Correr una media maratón', progress: 38, current: 8, target: 21, unit: 'km' },
    { id: id(), title: 'Leer 20 libros', progress: 10, current: 2, target: 20, unit: '' },
  ]

  const ev = (date: string, start: string, end: string, title: string, category: Category, notes = '') => {
    if (inYear(date)) s.events.push({ id: id(), date, start, end, title, category, notes })
  }
  ev(day(0), '09:30', '10:30', 'Planificación del equipo', 'trabajo')
  ev(day(0), '18:30', '19:30', 'Entrenamiento de carrera', 'salud')
  ev(day(1), '10:00', '11:30', 'Reunión con cliente', 'trabajo', 'Llevar la propuesta actualizada.')
  ev(day(1), '17:00', '18:00', 'Tutoría del colegio', 'familia')
  ev(day(2), '14:00', '16:00', 'Comida en familia', 'familia')
  ev(day(3), '09:00', '11:00', 'Bloque de trabajo profundo', 'trabajo')
  ev(day(3), '10:30', '11:15', 'Llamada con proveedor', 'trabajo')
  ev(day(3), '18:30', '19:30', 'Entrenamiento de carrera', 'salud')
  ev(day(4), '12:00', '13:00', 'Revisión de resultados', 'trabajo')
  ev(day(4), '20:30', '22:00', 'Cena con amigos', 'personal')
  ev(day(5), '10:00', '12:00', 'Ruta por la sierra', 'personal')
  ev(day(8), '16:30', '17:15', 'Dentista', 'salud')
  ev(day(10), '11:00', '12:00', 'Demo del proyecto', 'trabajo')
  ev('2027-02-14', '21:00', '23:00', 'Cena especial', 'personal')
  ev('2027-03-10', '09:00', '14:00', 'Jornada de formación', 'trabajo')
  ev('2027-04-18', '09:30', '12:00', 'Carrera de 10 km', 'salud')
  ev('2027-05-20', '10:00', '11:00', 'Cita con la gestoría (Renta)', 'personal')
  ev('2027-06-22', '', '', 'Fin de curso', 'familia')
  ev('2027-07-19', '', '', 'Empiezan las vacaciones', 'familia')
  ev('2027-09-14', '09:30', '11:00', 'Arranque del último cuatrimestre', 'trabajo')
  ev('2027-10-24', '09:00', '12:00', 'Media maratón', 'salud')
  ev('2027-11-26', '', '', 'Entrega final del proyecto', 'trabajo')
  ev('2027-12-18', '14:00', '18:00', 'Comida de Navidad', 'familia')

  s.days = [
    { id: id(), name: 'Cumpleaños de Laura', date: '2027-02-09', kind: 'cumple' },
    { id: id(), name: 'Fiesta local', date: '2027-05-17', kind: 'local' },
    { id: id(), name: 'Cumpleaños de papá', date: '2027-09-03', kind: 'cumple' },
  ]

  const task = (title: string, priority: Priority, week: string, dayOffset: number | null = null, done = false) =>
    s.tasks.push({ id: id(), title, priority, week, done, day: dayOffset === null ? '' : addDays(week, dayOffset) })
  task('Enviar la propuesta al cliente', 'alta', monday, 1)
  task('Preparar el informe mensual', 'alta', monday, 4)
  task('Llamar a dos clientes', 'alta', monday, 0, true)
  task('Entrenar 30 minutos', 'media', monday, 0)
  task('Renovar el seguro del coche', 'media', monday)
  task('Actualizar el portfolio', 'media', monday, 3)
  task('Pedir cita en el dentista', 'baja', monday, 0, true)
  task('Ordenar las fotos del móvil', 'baja', monday)
  const previous = addDays(monday, -7)
  task('Comparar tarifas de luz', 'media', previous)
  task('Devolver los libros de la biblioteca', 'baja', previous)
  task('Cerrar las cuentas del mes', 'alta', previous, null, true)

  const week = (s.weeks[monday] = emptyWeek())
  week.top = [
    { text: 'Cerrar la propuesta de consultoría', done: false },
    { text: 'Salir a correr dos días', done: true },
    { text: 'Dejar listo el presupuesto del mes', done: false },
  ]
  week.menu = ['Lentejas', 'Salmón al horno', 'Arroz con verduras', 'Pollo al curry', 'Tortilla y ensalada', 'Pasta fresca', 'Cocido']
  week.shopping = [
    { id: id(), text: 'Fruta y verdura', done: false },
    { id: id(), text: 'Salmón', done: false },
    { id: id(), text: 'Café', done: true },
    { id: id(), text: 'Pilas AA', done: false },
  ]
  const past = (s.weeks[previous] = emptyWeek())
  past.review.worked = 'Reservar las mañanas para lo importante y dejar el correo para después de comer.'
  past.review.adjust = 'Demasiadas reuniones seguidas: dejar 15 minutos entre una y otra.'

  const key = day(3).slice(0, 7)
  const month = (s.months[key] = emptyMonth())
  month.projects = [
    { id: id(), text: 'Web de la consultoría', done: false },
    { id: id(), text: 'Informe anual', done: false },
    { id: id(), text: 'Pintar el salón', done: false },
  ]
  month.budget = {
    income: 2400, goal: 400, saved: 250,
    expenses: [
      { id: id(), name: 'Vivienda', planned: 850, spent: 850 },
      { id: id(), name: 'Alimentación', planned: 400, spent: 165 },
      { id: id(), name: 'Transporte', planned: 120, spent: 45 },
      { id: id(), name: 'Ocio', planned: 200, spent: 215 },
    ],
  }
  month.balance = {
    highlight: 'He retomado el deporte con constancia.',
    lesson: 'Planificar el domingo me ahorra tiempo entre semana.',
    focus: 'Conseguir los dos primeros clientes.',
    rating: 4,
  }

  const marked = monthDays(key).filter((d) => d <= day(4))
  ;['Hacer ejercicio', 'Leer 20 minutos', 'Beber 2 litros de agua', 'Meditar', 'Dormir 8 horas'].forEach((name, i) => {
    const habit = { id: id(), name }
    s.habits.push(habit)
    s.habitLog[habit.id] = marked.filter((_, d) => (d * (i + 2) + i) % 5 !== 0)
  })

  s.notes = [
    { id: id(), text: 'Idea: ofrecer una sesión inicial gratuita de 30 minutos.', createdAt: `${day(1)}T10:12` },
    { id: id(), text: 'Preguntar a Marta por el restaurante del otro día.', createdAt: `${day(0)}T19:40` },
    { id: id(), text: 'Mirar trenes a Valencia para el puente de mayo.', createdAt: `${day(0)}T08:55` },
  ]
  s.pending = [
    { id: id(), text: '📦 Devolver el paquete de la tienda', done: false, priority: 'media' },
    { id: id(), text: '🪪 Renovar el DNI', done: false, priority: 'alta' },
    { id: id(), text: '💡 Cambiar la bombilla del pasillo', done: false, priority: 'baja' },
    { id: id(), text: '📚 Donar los libros que ya no leo', done: true, priority: 'baja' },
  ]
  s.dreams = [
    { id: id(), title: 'Ver auroras boreales', note: 'Una semana en Noruega, en invierno.', emoji: '🌌', image: '', area: 'viajes', done: false },
    { id: id(), title: 'Una casa con jardín', note: 'Con sitio para una mesa larga.', emoji: '🏡', image: '', area: 'hogar', done: false },
    { id: id(), title: 'Vivir de mi propio proyecto', note: 'Primero, 20 clientes.', emoji: '🚀', image: '', area: 'trabajo', done: false },
    { id: id(), title: 'Cruzar la meta de una media maratón', note: 'Octubre de 2027.', emoji: '🏅', image: '', area: 'salud', done: false },
    { id: id(), title: 'Aprender a tocar el piano', note: '', emoji: '🎹', image: '', area: 'crecer', done: false },
    { id: id(), title: 'Más domingos con la familia', note: 'Una comida juntos cada mes.', emoji: '🫶', image: '', area: 'relaciones', done: true },
  ]
  s.stickers = { '2027-01-01': ['🎉'], '2027-01-06': ['👑'], [day(3)]: ['💪'], [day(5)]: ['🏔️', '☀️'], '2027-02-14': ['💘'], '2027-10-24': ['🏅'] }
  // Tres semanas con un patrón reconocible: más ejercicio y descanso, menos ansiedad.
  const training = [30, 0, 45, 0, 30, 60, 0, 40, 0, 35, 0, 50, 60, 0, 45, 0, 40, 30, 0, 60, 45, 0, 50, 30]
  const from = key < day(0).slice(0, 7) ? day(0) : `${key}-01`
  s.metricLog = { animo: {}, salud: {}, ansiedad: {}, ejercicio: {}, dormir: {} }
  training.forEach((minutes, i) => {
    const d = addDays(from, i)
    if (!inYear(d) || i % 9 === 8) return
    const calm = (minutes > 0 ? 1 : 0) + (i > 11 ? 1 : 0)
    s.metricLog.ejercicio[d] = minutes
    s.metricLog.dormir[d] = 6 + calm * 0.5 + (i % 3) * 0.5
    s.metricLog.ansiedad[d] = Math.max(1, 4 - calm - (i % 5 === 0 ? 1 : 0))
    s.metricLog.animo[d] = Math.min(5, 3 + calm - (i % 4 === 1 ? 1 : 0))
    s.metricLog.salud[d] = Math.min(5, 3 + (i % 3 === 0 ? 1 : 0) + (minutes > 40 ? 1 : 0))
  })
  s.demoExtras = true
  return s
}

/**
 * Quita los ejemplos y conserva lo que haya creado el usuario. Los elementos se reconocen
 * por su id; los campos sueltos solo se vacían si siguen teniendo el valor de ejemplo.
 */
export function clearDemo(s: State) {
  if (!s.demoAnchor) return
  const demo = buildDemo(s.demoAnchor)
  s.goals = s.goals.filter((x) => !isDemo(x))
  s.events = s.events.filter((x) => !isDemo(x))
  s.days = s.days.filter((x) => !isDemo(x))
  s.tasks = s.tasks.filter((x) => !isDemo(x))
  s.notes = s.notes.filter((x) => !isDemo(x))
  s.pending = s.pending.filter((x) => !isDemo(x))
  s.dreams = s.dreams.filter((x) => !isDemo(x))
  if (s.demoExtras) {
    for (const [d, own] of Object.entries(demo.stickers)) if (own.join() === s.stickers[d]?.join()) delete s.stickers[d]
    for (const [m, log] of Object.entries(demo.metricLog))
      for (const [d, v] of Object.entries(log)) if (s.metricLog[m]?.[d] === v) delete s.metricLog[m][d]
    s.demoExtras = false
  }
  // Un hábito de ejemplo renombrado ya es del usuario: se queda, sin las marcas inventadas.
  s.habits = s.habits.flatMap((h) => {
    if (!isDemo(h)) return [h]
    const log = s.habitLog[h.id] ?? []
    delete s.habitLog[h.id]
    if (demo.habits.some((d) => d.name === h.name)) return []
    const fake = Object.values(demo.habitLog).find((marks) => marks.every((d) => log.includes(d))) ?? []
    const own = { id: uid(), name: h.name }
    s.habitLog[own.id] = log.filter((d) => !fake.includes(d))
    return [own]
  })

  for (const [key, d] of Object.entries(demo.weeks)) {
    const w = s.weeks[key]
    if (!w) continue
    w.top = w.top.map((t, i) => (t.text === d.top[i].text ? { text: '', done: false } : t))
    w.menu = w.menu.map((m, i) => (m === d.menu[i] ? '' : m))
    w.shopping = w.shopping.filter((x) => !isDemo(x))
    if (w.review.worked === d.review.worked) w.review.worked = ''
    if (w.review.adjust === d.review.adjust) w.review.adjust = ''
  }
  for (const [key, d] of Object.entries(demo.months)) {
    const m = s.months[key]
    if (!m) continue
    m.projects = m.projects.filter((x) => !isDemo(x))
    m.budget.expenses = m.budget.expenses.filter((x) => !isDemo(x))
    for (const f of ['income', 'goal', 'saved'] as const) if (m.budget[f] === d.budget[f]) m.budget[f] = 0
    for (const f of ['highlight', 'lesson', 'focus'] as const) if (m.balance[f] === d.balance[f]) m.balance[f] = ''
    if (m.balance.rating === d.balance.rating) m.balance.rating = 0
  }
  s.demoAnchor = null
}

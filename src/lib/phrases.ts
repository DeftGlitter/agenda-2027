/** Frases propias, una por día. Con más de cien, cada una tarda más de tres meses en repetirse. */
const PHRASES = `Empieza por lo pequeño: lo grande se construye así.
Hoy no tienes que hacerlo perfecto, solo hacerlo.
Un paso corto en la buena dirección vale más que mil planes.
Lo que haces cada día pesa más que lo que haces de vez en cuando.
Date permiso para ir despacio, pero no para rendirte.
La constancia llega donde el talento se cansa.
Tu yo de mañana te va a agradecer lo que hagas hoy.
Respira. Un día difícil no es una vida difícil.
Avanzar también es saber descansar.
Haz una cosa importante antes de que el día te distraiga.
No esperes las ganas: empieza y vendrán detrás.
Lo que hoy te cuesta, mañana será costumbre.
Cuida tu energía: es con lo que construyes todo lo demás.
Decir que no a algo es decir que sí a lo que te importa.
Cada mañana trae una página en blanco. Escribe algo que te guste.
Eres más fuerte que la excusa de hoy.
No compares tu primer capítulo con el final de nadie.
Hazlo con miedo, pero hazlo.
Un rato de calma también es productivo.
Lo sencillo, hecho todos los días, se vuelve extraordinario.
Celebra lo que ya has avanzado, aunque quede camino.
Si te caes siete veces, la octava ya sabes cómo levantarte.
Tu ritmo también es un buen ritmo.
Elige una meta y dale diez minutos. Empieza ahí.
La disciplina es una forma de quererte.
Hoy puede ser el día que recuerdes como el comienzo.
Suelta lo que no depende de ti y sujeta fuerte lo que sí.
Las cosas buenas también necesitan tiempo para crecer.
Trátate como tratarías a tu mejor amigo.
No hace falta ver toda la escalera para subir el primer escalón.
Menos prisa y más intención.
Lo intentaste ayer, lo mejoras hoy.
Aquello que aplazas pesa más que hacerlo.
Tu esfuerzo cuenta aunque nadie lo esté mirando.
Rodéate de gente que te haga crecer.
Un error es información, no una sentencia.
Pon el cuerpo en marcha y la cabeza le seguirá.
Hoy es un buen día para cumplir una promesa que te hiciste.
Donde pones tu atención, crece algo.
Quédate con lo que funciona y cambia lo demás.
La valentía a veces es solo volver a intentarlo.
Ordena tu mañana y ordenarás tu día.
Agradece algo pequeño antes de pedir algo grande.
El progreso silencioso también es progreso.
No tienes que poder con todo a la vez.
Aprende algo hoy, por mínimo que sea.
Los grandes cambios empiezan en días normales, como este.
Confía en el proceso, sobre todo cuando aún no se nota.
Hazte la vida más fácil: decide menos y actúa más.
Lo que repites te define. Elige bien qué repetir.
Mereces el tiempo que te dedicas.
Si hoy solo puedes un poco, un poco es suficiente.
Cambia el «tengo que» por el «elijo».
Deja espacio para que te pase algo bueno.
Termina una cosa antes de empezar otra.
Tus límites también te protegen.
Sigue: estás más cerca que ayer.
Pide ayuda cuando la necesites. También es avanzar.
Un buen día empieza por una decisión pequeña.
Lo valioso rara vez es urgente. Hazle un hueco.
No busques motivación, busca un motivo.
Mira cuánto has cambiado desde la última vez que dudaste.
La paciencia es trabajo que todavía no se ve.
Hoy, menos ruido y más de lo que te importa.
Todo lo que ahora dominas un día te pareció imposible.
Haz sitio para la alegría en la agenda.
Un «todavía no» no es un «nunca».
Dormir bien también es trabajar en tus metas.
Las dudas se resuelven caminando.
Sé amable con quien fuiste: te trajo hasta aquí.
Prueba otra vez, con lo que ahora sabes.
La suerte te encuentra más fácilmente en movimiento.
Tu tiempo es tu vida. Gástalo a conciencia.
No todo tiene que salir hoy. Algo, sí.
Lo que te ilusiona merece un sitio en tu día.
Empieza donde estás, con lo que tienes.
La calma es una forma de fuerza.
Convierte una preocupación en una tarea y hazla.
Nadie llega lejos sin hacer pausas.
Ganar el día es cumplir con lo que de verdad importaba.
Hazlo fácil de empezar y será fácil de seguir.
Hay días para correr y días para sostenerse. Ambos cuentan.
Que el resultado no te robe el camino.
Eres capaz de aprender lo que hoy no sabes.
Una conversación a tiempo cambia una semana entera.
No abandones por lentitud algo que solo necesita tiempo.
El mejor momento para volver a empezar es ahora.
Cierra pestañas, también las de la cabeza.
Tus hábitos trabajan por ti incluso en los días flojos.
Atrévete a hacerlo mal la primera vez.
Mueve el cuerpo, despeja la mente, sigue adelante.
Lo que hoy siembras no se ve mañana, pero crece.
Escucha tu cansancio antes de que grite.
Hoy también puedes sorprenderte.
La claridad llega después del primer paso.
Pequeñas victorias, grandes temporadas.
Haz algo hoy por la persona que quieres ser.
Si no salió, prueba otro camino, no otra meta.
Sonríe a lo conseguido y vuelve a lo pendiente.
No necesitas más tiempo, sino menos distracciones.
La confianza se construye cumpliendo lo que te dices.
Un día a la vez, y este es el que cuenta.
Que lo urgente no te haga olvidar lo importante.
Todo gran año está hecho de días como hoy.
Vuelve a lo básico: agua, aire, descanso y un paso.
Tu historia sigue. Escribe hoy una buena línea.
Insiste con cariño y descansa sin culpa.
Mira lejos, camina cerca.`.split('\n')

export const phraseFor = (iso: string) => PHRASES[Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86_400_000) % PHRASES.length]

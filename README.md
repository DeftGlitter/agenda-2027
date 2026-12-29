# Agenda 2027

Agenda personal y profesional para 2027. React, Vite, Tailwind CSS y TypeScript, sin servidor: los datos se guardan en el `localStorage` del navegador.

## Arrancar

Necesitas Node.js 22.12 o posterior.

```bash
npm install && npm run dev -- --open
```

Se abre en <http://localhost:5173>. `npm run build` genera la versión final en `dist/` y `npm run preview` la sirve.

## Instalar en el móvil

Abre la web publicada en Chrome (Android) y pulsa **Instalar app** en el menú de la agenda, o «Añadir a pantalla de inicio» en el del navegador. Después funciona sin conexión. Usa los datos del navegador con el que la instalaste.

### APK para Android

`android/` abre la web publicada a pantalla completa (Trusted Web Activity), así que los cambios de la web llegan sin reinstalar. Con el SDK de Android y Gradle 8.13:

```bash
cd android && AGENDA_KEYSTORE=/ruta/agenda-2027.keystore AGENDA_KEYSTORE_PASSWORD=... gradle assembleRelease
```

El APK firmado está en `public/agenda-2027.apk` y se descarga de <https://deftglitter.github.io/agenda-2027/agenda-2027.apk>. **Actions → Publicar release con el APK → Run workflow** lo publica además como release.

La clave de firma no está en el repositorio. Para publicar una versión nueva del APK hay que usar la misma clave y subir `versionCode`. La barra de dirección desaparece cuando `https://deftglitter.github.io/.well-known/assetlinks.json` contiene la huella de esa clave.

## Atajos

| Acción | Cómo |
| --- | --- |
| Buscar o crear («Cena con Ana el viernes a las 21:00») | `Ctrl K`, `⌘ K` o `/` |
| Cambiar de vista | `1` a `7` |
| Día, semana o mes anterior / siguiente | `←` `→` |
| Evento nuevo | `N` |
| Mover, estirar o crear eventos | Arrastrar en la semana; en el mes, a otro día |
| Reservar hora para una tarea | Arrastrarla al horario |
| Marcar varios días de un hábito | Arrastrar sobre las casillas |

Los gestos de arrastre son para ratón; en táctil se usan los formularios.

## Tus datos

- Se guardan solos en cada cambio, por navegador y por dirección: si cambias de navegador, de equipo o de puerto, la agenda aparecerá con los datos de ejemplo.
- **Exportar copia** descarga un JSON con todo; **Importar copia** sustituye el contenido actual por el de un JSON exportado.
- Borrar los datos de navegación borra también la agenda. Exporta una copia de vez en cuando.

## Sincronizar dispositivos

Opcional, con Firebase (Google Auth y Firestore). Hasta que alguien pulsa **Sincronizar dispositivos** no se contacta con Google. La agenda se guarda por piezas en `users/{uid}/agenda`, de modo que dos dispositivos pueden cambiar cosas distintas sin pisarse; si cambian la misma, queda la última. Bienestar solo se sube si se activa.

La configuración de `src/lib/cloud.ts` es pública por diseño: el acceso lo deciden las reglas de Firestore, que se gestionan en la consola de Firebase. Para probar con el emulador (auth en 9099, Firestore en 8085), compila con `VITE_EMULATOR=1`.

## Estructura

```
src/
  types.ts            Modelo de datos
  store.tsx           Estado, guardado automático y deshacer
  sync.tsx            Sincronización entre dispositivos
  lib/flat.ts         Agenda por piezas y sus diferencias
  lib/cloud.ts        Firebase; se descarga solo si hace falta
  lib/dates.ts        Calendario de 2027 (semanas de lunes a domingo, ISO 8601)
  lib/holidays.ts     Festivos nacionales
  lib/demo.ts         Datos de ejemplo y su limpieza
  lib/storage.ts      localStorage, exportar, importar y validación
  lib/quick.ts        Escritura rápida en lenguaje natural
  lib/install.ts      Instalación como app y uso sin conexión
  lib/score.ts        Cumplimiento diario y avance de metas
  lib/wellbeing.ts    Tendencias y relaciones de los datos de bienestar
  lib/phrases.ts      Frase motivadora de cada día
  lib/route.ts        Navegación por hash
  components/         Barra lateral, diálogo de día y piezas comunes
  views/              Hoy, pendientes, bienestar, anual, mensual, semanal, revisión y notas
```

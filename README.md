# Agenda 2027

Agenda personal y profesional para 2027. React, Vite, Tailwind CSS y TypeScript, sin servidor: los datos se guardan en el `localStorage` del navegador.

## Arrancar

Necesitas Node.js 22.12 o posterior.

```bash
npm install && npm run dev -- --open
```

Se abre en <http://localhost:5173>. `npm run build` genera la versión final en `dist/` y `npm run preview` la sirve.

## Tus datos

- Se guardan solos en cada cambio, por navegador y por dirección: si cambias de navegador, de equipo o de puerto, la agenda aparecerá con los datos de ejemplo.
- **Exportar copia** descarga un JSON con todo; **Importar copia** sustituye el contenido actual por el de un JSON exportado.
- Borrar los datos de navegación borra también la agenda. Exporta una copia de vez en cuando.

## Estructura

```
src/
  types.ts            Modelo de datos
  store.tsx           Estado, guardado automático y deshacer
  lib/dates.ts        Calendario de 2027 (semanas de lunes a domingo, ISO 8601)
  lib/holidays.ts     Festivos nacionales
  lib/demo.ts         Datos de ejemplo y su limpieza
  lib/storage.ts      localStorage, exportar, importar y validación
  lib/route.ts        Navegación por hash
  components/         Barra lateral, diálogo de día y piezas comunes
  views/              Anual, mensual, semanal, revisión y notas
```

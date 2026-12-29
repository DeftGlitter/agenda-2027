import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { defineConfig, type Plugin } from 'vite'

/**
 * Genera sw.js con la lista exacta de archivos compilados, para que la app instalada
 * funcione sin conexión. Cada versión usa su propia caché y borra las anteriores.
 */
function offline(): Plugin {
  return {
    name: 'agenda-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const assets = Object.keys(bundle).filter((f) => !f.endsWith('.html')).sort()
      const files = ['./', 'manifest.webmanifest', 'icon-192.png', ...assets]
      const version = createHash('sha256').update(assets.join()).digest('hex').slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const PREFIX = 'agenda2027-'
const CACHE = PREFIX + '${version}'
const FILES = ${JSON.stringify(files)}

self.addEventListener('install', (e) => {
  const requests = FILES.map((f) => new Request(f, { cache: 'reload' }))
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(requests)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  // La página se pide a la red para recibir novedades; lo demás lleva hash y sale de la caché.
  e.respondWith(request.mode === 'navigate'
    ? fetch(request).catch(() => caches.open(CACHE).then((c) => c.match('./', { ignoreVary: true })))
    : caches.open(CACHE).then((c) => c.match(request, { ignoreVary: true })).then((hit) => hit || fetch(request)))
})
`,
      })
    },
  }
}

export default defineConfig({
  // Rutas relativas: la carpeta dist/ funciona en cualquier subdirectorio.
  base: './',
  plugins: [react(), tailwindcss(), offline()],
})

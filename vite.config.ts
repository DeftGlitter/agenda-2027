import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Rutas relativas: la carpeta dist/ funciona en cualquier subdirectorio.
  base: './',
  plugins: [react(), tailwindcss()],
})

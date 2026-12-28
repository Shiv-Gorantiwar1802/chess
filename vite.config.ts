import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Browsers only let the engine use more than one CPU core if the page sends
// these headers. vercel.json has the same ones for the live site.
const crossOriginIsolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { headers: crossOriginIsolationHeaders },
  preview: { headers: crossOriginIsolationHeaders },
})

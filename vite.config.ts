import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base: './' lets the built app run from any sub-path (GitHub Pages, Netlify, local file server)
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { environment: 'node' },
} as never)

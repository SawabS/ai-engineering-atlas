import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves the site from /<repo>/. Override with ATLAS_BASE=/ for a root deploy.
const base = process.env.ATLAS_BASE ?? '/ai-engineering-atlas/'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? base : '/',
  plugins: [react()],
  build: {
    target: 'es2022',
    // concepts and favicons are their own chunks (dynamic imports in src/data/load.ts)
    chunkSizeWarningLimit: 600,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
}))

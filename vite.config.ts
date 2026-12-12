import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves the site from /<repo>/. Override with ATLAS_BASE=/ for a root deploy.
const base = process.env.ATLAS_BASE ?? '/ai-engineering-atlas/'

// `vite preview` resolves the config with command "serve", so it needs the same base as the build.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? base : '/',
  plugins: [react()],
  build: {
    target: 'es2022',
    // concepts and favicons are their own chunks (dynamic imports in src/data/load.ts)
    chunkSizeWarningLimit: 1100,
  },
  // /api is the local Neo4j graph API (npm run graph:api)
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8787' } },
  preview: { port: 4173 },
}))

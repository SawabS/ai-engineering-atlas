import { defineConfig } from 'vite'
// throwaway prototype: imports the app's data model and tokens from the repo, never ships with the app
export default defineConfig({ server: { fs: { allow: ['../..'] } }, build: { target: 'es2022' }, worker: { format: 'es' } })

// Reads NEO4J_* settings from the environment, falling back to the gitignored .env.neo4j.
import { existsSync, readFileSync } from 'node:fs'

export function env(file = '.env.neo4j') {
  const out = {}
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
      if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
    }
  }
  for (const k of Object.keys(process.env)) if (k.startsWith('NEO4J_') || k === 'ATLAS_ORIGINS') out[k] = process.env[k]
  return out
}

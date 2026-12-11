// Local graph API for development: the same handlers as proxy/ (Vercel), on http://127.0.0.1:8787/api/*.
// `npm run dev` proxies /api to it. Reads .env.neo4j.
import { createServer } from 'node:http'
import { handler } from '../../proxy/lib/atlas.mjs'
import { env } from './env.mjs'

const e = env()
const routes = { '/api/graph': handler('graph', e), '/api/path': handler('path', e), '/api/health': handler('health', e) }
const port = Number(process.env.PORT ?? 8787)
createServer((req, res) => {
  const fn = routes[new URL(req.url, 'http://x').pathname]
  if (fn) return fn(req, res)
  res.statusCode = 404
  res.end()
}).listen(port, '127.0.0.1', () => console.log(`graph API on http://127.0.0.1:${port}/api/graph`))

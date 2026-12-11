// Read-only graph API over Neo4j for the Atlas site.
// Only the fixed, parameterised queries below ever run; nothing from the request reaches Cypher as text.
// Credentials stay server side (NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD, NEO4J_DATABASE).
import neo4j from 'neo4j-driver'

const KEY = /^(k:|c-|s:|w:)[a-z0-9.:-]{1,120}$/
const LABEL = { 'k:': 'Category', 'c-': 'Concept', 's:': 'Source', 'w:': 'Website' }

let driver
function db(env) {
  if (!driver) {
    if (!env.NEO4J_URI) throw Object.assign(new Error('NEO4J_URI is not set'), { status: 503 })
    driver = neo4j.driver(env.NEO4J_URI, neo4j.auth.basic(env.NEO4J_USERNAME, env.NEO4J_PASSWORD), {
      maxConnectionPoolSize: 4,
      connectionAcquisitionTimeout: 8000,
      disableLosslessIntegers: true,
    })
  }
  return driver
}

const read = (env, q, params = {}) =>
  db(env).executeQuery(q, params, { database: env.NEO4J_DATABASE || undefined, routing: neo4j.routing.READ })

/** The whole graph in one compact payload: nodes with their properties and degree, and every relationship. */
async function graph(env) {
  const [n, r] = await Promise.all([
    // long text (summaries, bodies) stays out: the site already ships it, keyed by the same slugs
    read(
      env,
      `MATCH (n) WHERE n:Category OR n:Concept OR n:Source OR n:Website
       RETURN n.key AS id, labels(n)[0] AS label, COUNT { (n)--() } AS degree,
         CASE labels(n)[0]
           WHEN 'Category' THEN n { .name, .ci, .num }
           WHEN 'Concept' THEN n { .name, .ci, .code, .level }
           WHEN 'Source' THEN n { .title, .url, .host, .web, .cited }
           ELSE n { .host, .pages } END AS p
       ORDER BY label, id`,
    ),
    read(env, `MATCH (a)-[r:PART_OF|RELATED_TO|CITES|HOSTED_ON]->(b) RETURN type(r) AS t, a.key AS a, b.key AS b, r.web AS web`),
  ])
  const nodes = n.records.map((x) => ({ id: x.get('id'), label: x.get('label'), degree: x.get('degree'), p: x.get('p') }))
  const rels = r.records.map((x) => {
    const out = { t: x.get('t'), a: x.get('a'), b: x.get('b') }
    return x.get('web') ? { ...out, web: true } : out
  })
  return { v: 1, source: 'neo4j', at: new Date().toISOString(), nodes, rels }
}

/** Shortest path between two nodes, as node keys and relationship types (Neo4j shortestPath). */
async function path(env, from, to) {
  if (!KEY.test(from) || !KEY.test(to)) throw Object.assign(new Error('bad key'), { status: 400 })
  const la = LABEL[from.slice(0, 2)]
  const lb = LABEL[to.slice(0, 2)]
  const res = await read(
    env,
    `MATCH (a:${la} {key: $from}), (b:${lb} {key: $to})
     MATCH p = shortestPath((a)-[:PART_OF|RELATED_TO|CITES|HOSTED_ON*..10]-(b))
     RETURN [x IN nodes(p) | x.key] AS nodes, [r IN relationships(p) | type(r)] AS types`,
    { from, to },
  )
  const rec = res.records[0]
  return { from, to, nodes: rec ? rec.get('nodes') : [], types: rec ? rec.get('types') : [] }
}

// The graph is public, read-only and sent without cookies, so any origin may read it. A single `*` also
// keeps the edge cache correct: Vercel's CDN ignores `Vary: Origin`, so a per-origin header would be
// cached for whichever origin asked first and then served to every other one.
// Set ATLAS_ORIGINS (comma separated) to allow only some origins; then disable edge caching for them.
function cors(env, req, res) {
  if (env.ATLAS_ORIGINS) {
    const o = req.headers.origin
    if (o && env.ATLAS_ORIGINS.split(',').map((s) => s.trim()).includes(o)) res.setHeader('Access-Control-Allow-Origin', o)
    res.setHeader('Vary', 'Origin')
  } else res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
  res.setHeader('Access-Control-Max-Age', '86400')
}

function send(res, status, body, cache) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  // the CDN keeps serving the last good copy for a week if Aura is paused or unreachable
  res.setHeader('Cache-Control', cache ? 'public, max-age=300, s-maxage=3600, stale-while-revalidate=604800, stale-if-error=604800' : 'no-store')
  res.end(JSON.stringify(body))
}

/** Node-style handler shared by the Vercel functions and the local dev server. */
export function handler(kind, env = process.env) {
  return async (req, res) => {
    cors(env, req, res)
    if (req.method === 'OPTIONS') return void ((res.statusCode = 204), res.end())
    if (req.method !== 'GET') return send(res, 405, { error: 'method not allowed' })
    const url = new URL(req.url, 'http://x')
    try {
      if (kind === 'graph') return send(res, 200, await graph(env), true)
      if (kind === 'path') return send(res, 200, await path(env, url.searchParams.get('from') ?? '', url.searchParams.get('to') ?? ''), true)
      if (kind === 'health') {
        await db(env).verifyConnectivity()
        return send(res, 200, { ok: true })
      }
      return send(res, 404, { error: 'not found' })
    } catch (e) {
      // never echo driver errors (they can include the host); log them server side
      console.error(kind, e?.code ?? '', e?.message ?? e)
      return send(res, e?.status ?? 502, { error: e?.status === 400 ? 'bad request' : 'graph unavailable' })
    }
  }
}

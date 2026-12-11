/**
 * Client for the read-only graph API in proxy/ (Neo4j AuraDB behind a serverless function).
 * The API base comes from, in order: localStorage "atlas-graph-api" (testing and debugging),
 * the build-time VITE_GRAPH_API, and "/api" under `npm run dev` (scripts/neo4j/serve.mjs).
 * An empty base means "no Neo4j": the built-in canvas graph is used.
 */

export type NodeLabel = 'Category' | 'Concept' | 'Source' | 'Website'
export type RelType = 'PART_OF' | 'RELATED_TO' | 'CITES' | 'HOSTED_ON'

export interface ApiNode {
  id: string
  label: NodeLabel
  degree: number
  p: {
    name?: string
    ci?: number
    num?: string
    code?: string
    level?: string
    title?: string
    url?: string
    host?: string
    web?: boolean
    cited?: number
    pages?: number
  }
}
export interface ApiRel {
  t: RelType
  a: string
  b: string
  web?: boolean
}
export interface ApiGraph {
  v: 1
  source: 'neo4j'
  at: string
  nodes: ApiNode[]
  rels: ApiRel[]
}
export interface ApiPath {
  from: string
  to: string
  nodes: string[]
  types: RelType[]
}

export function graphApi(): string {
  try {
    const o = localStorage.getItem('atlas-graph-api')
    if (o !== null) return o.replace(/\/$/, '')
  } catch {
    /* storage blocked */
  }
  const env = (import.meta.env.VITE_GRAPH_API as string | undefined) ?? ''
  if (env) return env.replace(/\/$/, '')
  return import.meta.env.DEV ? '/api' : ''
}

async function get<T>(url: string, ms: number): Promise<T> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetch(url, { signal: ctl.signal, credentials: 'omit' })
    if (!r.ok) throw new Error(`graph API ${r.status}`)
    return (await r.json()) as T
  } finally {
    clearTimeout(t)
  }
}

let cached: Promise<ApiGraph> | null = null
/** The whole graph from Neo4j, fetched once per page load. */
export function fetchGraph(base = graphApi(), ms = 8000): Promise<ApiGraph> {
  cached ??= get<ApiGraph>(`${base}/graph`, ms).then((g) => {
    if (g?.v !== 1 || !Array.isArray(g.nodes) || !Array.isArray(g.rels)) throw new Error('unexpected graph payload')
    return g
  })
  cached.catch(() => (cached = null))
  return cached
}

/** Neo4j shortestPath between two node keys. */
export function fetchPath(from: string, to: string, base = graphApi()): Promise<ApiPath> {
  return get<ApiPath>(`${base}/path?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, 8000)
}

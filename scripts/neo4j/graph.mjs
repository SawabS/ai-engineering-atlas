// Builds the property graph that goes into Neo4j from data/ (the source of truth).
// Node keys match the app's routes so the browser can map Neo4j nodes back to concepts:
//   (:Category {key:'k:<slug>'})  (:Concept {key:'c-<slug>'})
//   (:Source {key:'s:<sha1(url)[:12]>', url})  (:Website {key:'w:<host>'})
// Relationships: (Concept)-[:PART_OF]->(Category), (Concept)-[:RELATED_TO]->(Concept),
//                (Concept)-[:CITES]->(Source), (Source)-[:HOSTED_ON]->(Website)
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const read = (p) => JSON.parse(readFileSync(ROOT + p, 'utf8'))

// same rules as src/data/model.ts
export const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}
export const sourceKey = (u) => 's:' + createHash('sha1').update(u).digest('hex').slice(0, 12)

export function buildGraph(cats = read('data/categories.json'), concepts = read('data/concepts_final.json')) {
  const nodes = []
  const rels = []
  const K = new Map()
  cats.forEach((k, i) => {
    const key = 'k:' + k.slug
    K.set(k.name, { key, i, n: 0 })
    nodes.push({ key, label: 'Category', props: { name: k.name, slug: k.slug, num: String(i + 1).padStart(2, '0'), ci: i, head: k.head, dim: k.dim } })
  })

  const byName = new Map()
  for (const c of concepts) {
    const k = K.get(c.cat)
    if (!k) throw new Error(`unknown category ${c.cat} on ${c.name}`)
    k.n += 1
    const key = 'c-' + slugify(c.name)
    byName.set(c.name, key)
    nodes.push({
      key,
      label: 'Concept',
      props: { name: c.name, slug: key, code: `${String(k.i + 1).padStart(2, '0')}.${String(k.n).padStart(2, '0')}`, ci: k.i, level: c.level, summary: c.summary },
    })
    rels.push({ type: 'PART_OF', from: key, to: k.key })
  }

  // RELATED_TO is stored once per unordered pair (the app treats links as symmetric)
  const seen = new Set()
  for (const c of concepts) {
    const a = byName.get(c.name)
    for (const n of c.related) {
      const b = byName.get(n)
      if (!b || b === a) continue
      const id = a < b ? a + '|' + b : b + '|' + a
      if (seen.has(id)) continue
      seen.add(id)
      rels.push({ type: 'RELATED_TO', from: a, to: b })
    }
  }

  const S = new Map()
  const W = new Map()
  for (const c of concepts) {
    const a = byName.get(c.name)
    c.sources.forEach((s, rank) => {
      const key = sourceKey(s.u)
      let src = S.get(key)
      if (!src) {
        const h = host(s.u)
        src = { key, label: 'Source', props: { url: s.u, title: s.t, host: h, web: !!s.w, cited: 0 } }
        S.set(key, src)
        nodes.push(src)
        let w = W.get(h)
        if (!w) {
          w = { key: 'w:' + h, label: 'Website', props: { host: h, pages: 0 } }
          W.set(h, w)
          nodes.push(w)
        }
        w.props.pages += 1
        rels.push({ type: 'HOSTED_ON', from: key, to: w.key })
      }
      src.props.cited += 1
      if (s.w) src.props.web = true
      // the title is per citation: the same page can be cited for different reasons
      rels.push({ type: 'CITES', from: a, to: key, props: { title: s.t, rank, web: !!s.w } })
    })
  }
  return { nodes, rels }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const g = buildGraph()
  const count = (xs, f) => xs.reduce((m, x) => ((m[f(x)] = (m[f(x)] ?? 0) + 1), m), {})
  console.log('nodes', g.nodes.length, count(g.nodes, (n) => n.label))
  console.log('rels', g.rels.length, count(g.rels, (r) => r.type))
}

/**
 * The payload GET /api/graph returns (proxy/lib/atlas.mjs), computed without a database.
 * Tests serve it as a mock, and check.mjs compares it with what Neo4j actually returns.
 */
export function apiPayload(g = buildGraph(), at = '2026-01-01T00:00:00.000Z') {
  const degree = new Map()
  for (const r of g.rels) for (const k of [r.from, r.to]) degree.set(k, (degree.get(k) ?? 0) + 1)
  const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]))
  const KEYS = { Category: ['name', 'ci', 'num'], Concept: ['name', 'ci', 'code', 'level'], Source: ['title', 'url', 'host', 'web', 'cited'], Website: ['host', 'pages'] }
  const nodes = g.nodes
    .map((n) => ({ id: n.key, label: n.label, degree: degree.get(n.key) ?? 0, p: pick(n.props, KEYS[n.label]) }))
    .sort((a, b) => (a.label < b.label ? -1 : a.label > b.label ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const rels = g.rels.map((r) => ({ t: r.type, a: r.from, b: r.to, ...(r.props?.web && { web: true }) }))
  return { v: 1, source: 'neo4j', at, nodes, rels }
}

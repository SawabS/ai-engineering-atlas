// Checks that the graph API (Neo4j) returns exactly what data/ describes.
//   node scripts/neo4j/check.mjs [http://127.0.0.1:8787/api]
import { apiPayload } from './graph.mjs'

const base = process.argv[2] ?? 'http://127.0.0.1:8787/api'
const live = await (await fetch(base + '/graph')).json()
const want = apiPayload()
const key = (n) => JSON.stringify([n.id, n.label, n.degree, Object.entries(n.p).sort()])
const rkey = (r) => JSON.stringify([r.t, r.a, r.b, !!r.web])
const diff = (a, b) => [...a].filter((x) => !b.has(x))
const ln = new Set(live.nodes.map(key)), wn = new Set(want.nodes.map(key))
const lr = new Set(live.rels.map(rkey)), wr = new Set(want.rels.map(rkey))
const problems = [...diff(wn, ln).map((x) => 'missing node ' + x), ...diff(ln, wn).map((x) => 'extra node ' + x), ...diff(wr, lr).map((x) => 'missing rel ' + x), ...diff(lr, wr).map((x) => 'extra rel ' + x)]
console.log(`neo4j: ${live.nodes.length} nodes, ${live.rels.length} relationships; data/: ${want.nodes.length} nodes, ${want.rels.length} relationships`)
if (problems.length) {
  console.log(problems.slice(0, 20).join('\n'))
  process.exit(1)
}
console.log('in sync')

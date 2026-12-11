// Loads data/ into Neo4j (AuraDB or a local server). Idempotent: run it again after data/ changes.
//   node scripts/neo4j/load.mjs            load into the database in .env.neo4j
//   node scripts/neo4j/load.mjs --cypher   also write dist-neo4j/atlas.cypher (for Neo4j Browser or cypher-shell)
// Credentials come from the environment or the gitignored .env.neo4j:
//   NEO4J_URI=neo4j+s://<id>.databases.neo4j.io  NEO4J_USERNAME=neo4j  NEO4J_PASSWORD=...  (NEO4J_DATABASE optional)
import { mkdirSync, writeFileSync } from 'node:fs'
import neo4j from 'neo4j-driver'
import { buildGraph } from './graph.mjs'
import { env } from './env.mjs'

const LABELS = ['Category', 'Concept', 'Source', 'Website']
const g = buildGraph()

if (process.argv.includes('--cypher')) {
  const lit = (v) => JSON.stringify(v).replace(/"([a-zA-Z_]+)":/g, '$1:')
  const lines = LABELS.map((l) => `CREATE CONSTRAINT ${l.toLowerCase()}_key IF NOT EXISTS FOR (n:${l}) REQUIRE n.key IS UNIQUE;`)
  for (const n of g.nodes) lines.push(`MERGE (n:${n.label} {key:${lit(n.key)}}) SET n += ${lit(n.props)};`)
  for (const r of g.rels)
    lines.push(`MATCH (a {key:${lit(r.from)}}),(b {key:${lit(r.to)}}) MERGE (a)-[r:${r.type}]->(b)${r.props ? ` SET r += ${lit(r.props)}` : ''};`)
  mkdirSync('dist-neo4j', { recursive: true })
  writeFileSync('dist-neo4j/atlas.cypher', lines.join('\n') + '\n')
  console.log('wrote dist-neo4j/atlas.cypher,', lines.length, 'statements')
}

const { NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD, NEO4J_DATABASE } = env()
if (!NEO4J_URI) {
  console.log('NEO4J_URI is not set (see .env.neo4j.example); nothing loaded')
  process.exit(process.argv.includes('--cypher') ? 0 : 1)
}

const driver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USERNAME, NEO4J_PASSWORD))
const db = { database: NEO4J_DATABASE || undefined }
const chunks = (xs, n = 500) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))
try {
  await driver.verifyConnectivity()
  for (const l of LABELS)
    await driver.executeQuery(`CREATE CONSTRAINT ${l.toLowerCase()}_key IF NOT EXISTS FOR (n:${l}) REQUIRE n.key IS UNIQUE`, {}, db)

  for (const label of LABELS) {
    const rows = g.nodes.filter((n) => n.label === label).map((n) => ({ key: n.key, props: n.props }))
    for (const batch of chunks(rows))
      await driver.executeQuery(`UNWIND $rows AS row MERGE (n:${label} {key: row.key}) SET n = row.props, n.key = row.key`, { rows: batch }, db)
    // drop nodes that are no longer in data/
    await driver.executeQuery(`MATCH (n:${label}) WHERE NOT n.key IN $keys DETACH DELETE n`, { keys: rows.map((r) => r.key) }, db)
  }

  const types = [...new Set(g.rels.map((r) => r.type))]
  for (const type of types) {
    const rows = g.rels.filter((r) => r.type === type).map((r) => ({ from: r.from, to: r.to, props: r.props ?? {} }))
    // replace this relationship type wholesale, so removed links disappear too
    await driver.executeQuery(`MATCH ()-[r:${type}]->() DELETE r`, {}, db)
    for (const batch of chunks(rows))
      await driver.executeQuery(
        `UNWIND $rows AS row MATCH (a {key: row.from}), (b {key: row.to}) CREATE (a)-[r:${type}]->(b) SET r = row.props`,
        { rows: batch },
        db,
      )
  }

  const { records } = await driver.executeQuery(
    'MATCH (n) WITH labels(n)[0] AS l, count(*) AS c RETURN l, c ORDER BY l UNION ALL MATCH ()-[r]->() WITH type(r) AS l, count(*) AS c RETURN l, c ORDER BY l',
    {},
    db,
  )
  console.log(records.map((r) => `${r.get('l')} ${r.get('c')}`).join('\n'))
} finally {
  await driver.close()
}

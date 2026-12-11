import { readFileSync } from 'node:fs'

/** Counts the views must show, derived from data/ so tests follow the content instead of hard-coding it. */
interface Raw {
  cat: string
  name: string
  sources: { u: string }[]
  related: string[]
}
const concepts = JSON.parse(readFileSync(new URL('../data/concepts_final.json', import.meta.url), 'utf8')) as Raw[]
const names = new Set(concepts.map((c) => c.name))
const pairs = new Set<string>()
for (const c of concepts)
  for (const r of c.related) if (names.has(r) && r !== c.name) pairs.add([c.name, r].sort().join('\u0000'))

export const DATA = {
  concepts: concepts.length,
  sources: new Set(concepts.flatMap((c) => c.sources.map((s) => s.u))).size,
  relPairs: pairs.size,
  inChapter: (cat: string) => concepts.filter((c) => c.cat === cat).length,
}

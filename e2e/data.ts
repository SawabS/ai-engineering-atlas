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

const introduced = JSON.parse(readFileSync(new URL('../data/introduced.json', import.meta.url), 'utf8')) as Record<
  string,
  { year: number | null }
>
const year = (c: Raw) => introduced[c.name]?.year ?? null
const degree = new Map<string, number>()
for (const p of pairs) for (const n of p.split('\u0000')) degree.set(n, (degree.get(n) ?? 0) + 1)
const host = (u: string) => new URL(u).hostname.replace(/^www\./, '')

export const DATA = {
  concepts: concepts.length,
  sources: new Set(concepts.flatMap((c) => c.sources.map((s) => s.u))).size,
  relPairs: pairs.size,
  inChapter: (cat: string) => concepts.filter((c) => c.cat === cat).length,
  /** concepts in year order, undated last, ties in data order */
  byYear: concepts
    .map((c, i) => ({ name: c.name, y: year(c), i }))
    .sort((a, b) => (a.y ?? 1e5) - (b.y ?? 1e5) || a.i - b.i)
    .map((c) => c.name),
  inYears: (from: number, to: number) => concepts.filter((c) => (year(c) ?? -1) >= from && (year(c) ?? -1) <= to).length,
  withSources: (n: number) => concepts.filter((c) => c.sources.length === n).length,
  withLinks: (min: number) => concepts.filter((c) => (degree.get(c.name) ?? 0) >= min).length,
  onSite: (h: string) => concepts.filter((c) => c.sources.some((s) => host(s.u) === h)).length,
}

import { chapterMinutes, host, sectionSeconds } from '../data/model'
import type { Atlas, Category, Concept } from '../data/types'

/**
 * Data access for views and future assistant or MCP-backed features.
 * Views ask this service instead of walking the arrays themselves.
 */
export interface SearchHit {
  /** a chapter hit */
  k?: Category
  /** a concept hit */
  c?: Concept
  label: string
  sub: string
  ci: number
  score: number
}

/** A source page and the concepts that cite it. */
export interface SourceInfo {
  url: string
  title: string
  host: string
  /** surfaced by the live web search for at least one concept */
  web: boolean
  concepts: Concept[]
}

/** A website (host) with its cited pages and the concepts that cite them. */
export interface SiteInfo {
  host: string
  sources: SourceInfo[]
  concepts: Concept[]
}

export interface AtlasService {
  readonly data: Atlas
  getConcept(idOrName: string): Concept | undefined
  getCategory(slug: string): Category | undefined
  related(c: Concept): Concept[]
  search(query: string, limit?: number): SearchHit[]
  /** estimated reading time of a chapter at 220 words per minute, in minutes (at least 4) */
  minutes(k: Category): number
  /** estimated reading time of a concept section at 220 words per minute, in seconds (rounded to 5) */
  seconds(c: Concept): number
  /** every community index, in chapter order */
  categoryIndexes(): number[]
  /** a cited page by URL (the title is the first citation's) */
  source(url: string): SourceInfo | undefined
  /** a website by host */
  site(host: string): SiteInfo | undefined
}

/** Ranking from v1's navigator: exact > prefix > word prefix > substring > summary > source. */
function score(hit: Omit<SearchHit, 'score'>, q: string) {
  if (!q) return hit.k ? 2 : hit.c && hit.c.level === 'F' ? 1 : 0
  const n = hit.label.toLowerCase()
  if (n === q) return 100
  if (n.startsWith(q)) return 60
  if (n.split(/[\s/()-]+/).some((w) => w.startsWith(q))) return 40
  if (n.includes(q)) return 30
  if (hit.c && hit.c.summary.toLowerCase().includes(q)) return 10
  if (hit.c && hit.c.sources.some((s) => s.t.toLowerCase().includes(q) || host(s.u).includes(q))) return 6
  return -1
}

export function createAtlasService(data: Atlas): AtlasService {
  const pool: Omit<SearchHit, 'score'>[] = [
    ...data.cats.map((k) => ({
      k,
      label: k.name,
      sub: `Chapter ${k.num} · ${k.items.length} concepts`,
      ci: k.i,
    })),
    ...data.concepts.map((c) => ({ c, label: c.name, sub: c.summary, ci: c.ci })),
  ]
  const sources = new Map<string, SourceInfo>()
  for (const c of data.concepts)
    for (const s of c.sources) {
      let x = sources.get(s.u)
      if (!x) sources.set(s.u, (x = { url: s.u, title: s.t, host: host(s.u), web: false, concepts: [] }))
      if (s.w) x.web = true
      if (!x.concepts.includes(c)) x.concepts.push(c)
    }
  const sites = new Map<string, SiteInfo>()
  for (const x of sources.values()) {
    let w = sites.get(x.host)
    if (!w) sites.set(x.host, (w = { host: x.host, sources: [], concepts: [] }))
    w.sources.push(x)
    for (const c of x.concepts) if (!w.concepts.includes(c)) w.concepts.push(c)
  }
  return {
    data,
    source: (url) => sources.get(url),
    site: (h) => sites.get(h),
    getConcept: (id) => data.bySlug.get(id) ?? data.bySlug.get('c-' + id) ?? data.byName.get(id),
    getCategory: (slug) => data.cats.find((k) => k.slug === slug),
    related: (c) => c.rel,
    minutes: (k) => chapterMinutes(k),
    seconds: (c) => sectionSeconds(c),
    categoryIndexes: () => data.cats.map((k) => k.i),
    search(query, limit = 40) {
      const q = query.trim().toLowerCase()
      return pool
        .map((h) => ({ ...h, score: score(h, q) }))
        .filter((h) => h.score >= 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
    },
  }
}

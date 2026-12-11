import type { CSSProperties } from 'react'
import type { Atlas, Category, Concept, RawCategory, RawConcept } from './types'

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}

/** Derive the in-memory model exactly as v1 did (codes, slugs, symmetric links). */
export function buildAtlas(rawCats: RawCategory[], rawConcepts: RawConcept[]): Atlas {
  const concepts: Concept[] = rawConcepts.map((c, i) => ({
    ...c,
    i,
    slug: 'c-' + slugify(c.name),
    ci: rawCats.findIndex((k) => k.name === c.cat),
    code: '',
    rel: [],
  }))
  const byName = new Map(concepts.map((c) => [c.name, c]))
  const bySlug = new Map(concepts.map((c) => [c.slug, c]))

  const cats: Category[] = rawCats.map((k, i) => {
    const items = concepts.filter((c) => c.ci === i)
    return {
      ...k,
      i,
      num: String(i + 1).padStart(2, '0'),
      items,
      nsrc: items.reduce((a, c) => a + c.sources.length, 0),
    }
  })
  for (const c of concepts) {
    const k = cats[c.ci]
    c.code = k.num + '.' + String(k.items.indexOf(c) + 1).padStart(2, '0')
  }

  const rel = new Map(concepts.map((c) => [c, new Set<Concept>()]))
  for (const c of concepts) {
    for (const n of c.related) {
      const o = byName.get(n)
      if (o && o !== c) {
        rel.get(c)!.add(o)
        rel.get(o)!.add(c)
      }
    }
  }
  for (const c of concepts) c.rel = [...rel.get(c)!].sort((a, b) => a.ci - b.ci || a.i - b.i)

  const relPairs: [Concept, Concept][] = []
  for (const a of concepts) for (const b of a.rel) if (a.i < b.i) relPairs.push([a, b])

  const urls = new Set<string>()
  for (const c of concepts) for (const s of c.sources) urls.add(s.u)

  return { cats, concepts, byName, bySlug, relPairs, sourceCount: urls.size }
}

/** Reading time for a chapter, as in v1 (220 words per minute, at least 4). */
export function chapterMinutes(k: Category) {
  const words = k.items.reduce((a, c) => a + (c.summary + ' ' + c.body).split(/\s+/).length, 0)
  return Math.max(4, Math.round(words / 220))
}

/** CSS custom properties that colour a component by category. */
export const kvars = (i: number) =>
  ({ '--k': `var(--k${i + 1})`, '--kt': `var(--t${i + 1})` }) as CSSProperties

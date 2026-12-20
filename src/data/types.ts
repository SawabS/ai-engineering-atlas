/** Schema for data/concepts_final.json, data/categories.json and data/favs.json. */

export type Level = 'F' | 'C' | 'A'

export const LEVELS: Record<Level, string> = { F: 'Foundation', C: 'Core', A: 'Advanced' }
export const LEVEL_ORDER: Level[] = ['F', 'C', 'A']

/** An official source. `w` marks a link surfaced by the live web search. */
export interface Source {
  t: string
  u: string
  w?: number
}

/** A concept as stored in data/concepts_final.json. */
export interface RawConcept {
  cat: string
  name: string
  level: Level
  summary: string
  body: string
  sources: Source[]
  related: string[]
}

/** A chapter as stored in data/categories.json (generated from data/content/meta.py). */
export interface RawCategory {
  name: string
  slug: string
  head: string
  dim: string
  intro: string
}

export interface Category extends RawCategory {
  /** 0-based index; colour tokens are --k{i+1} and --t{i+1} */
  i: number
  /** "01" .. "09" */
  num: string
  items: Concept[]
  /** total sources across the chapter */
  nsrc: number
}

export interface Concept extends RawConcept {
  /** 0-based index in data order */
  i: number
  /** anchor and route id, "c-<slug>" */
  slug: string
  /** category index */
  ci: number
  /** "04.07" */
  code: string
  /** symmetric related set, sorted by category then data order */
  rel: Concept[]
  /** first appearance, when known */
  intro: Introduced
  /** the websites its sources are on, "www." dropped */
  hosts: string[]
}

export interface Atlas {
  cats: Category[]
  concepts: Concept[]
  byName: Map<string, Concept>
  bySlug: Map<string, Concept>
  /** each cross-link once, a.i < b.i */
  relPairs: [Concept, Concept][]
  /** distinct source URLs */
  sourceCount: number
}

export type Favicons = Record<string, string>

/** When a concept first appeared, from data/introduced.json: a year, the milestone it marks and the page that states it. */
export interface Introduced {
  /** null when no source checked could date it */
  year: number | null
  /** a decade-level date ("c. 1960") */
  approx?: boolean
  what?: string
  source?: Source
}

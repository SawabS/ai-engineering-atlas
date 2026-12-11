import { useSyncExternalStore } from 'react'
import { buildAtlas } from './model'
import type { Atlas, Favicons, RawCategory, RawConcept } from './types'

/**
 * The knowledge base is loaded as static JSON straight from data/ (the pipeline's source of truth).
 * Each dynamic import becomes its own chunk, so favicons (about 230 KB) never block first paint.
 */
let atlasPromise: Promise<Atlas> | null = null
export function loadAtlas(): Promise<Atlas> {
  atlasPromise ??= Promise.all([
    import('../../data/categories.json'),
    import('../../data/concepts_final.json'),
  ]).then(([cats, concepts]) =>
    buildAtlas(cats.default as unknown as RawCategory[], concepts.default as unknown as RawConcept[]),
  )
  return atlasPromise
}

let favs: Favicons = {}
let favPromise: Promise<Favicons> | null = null
const favListeners = new Set<() => void>()

export function loadFavicons(): Promise<Favicons> {
  favPromise ??= import('../../data/favs.json').then((m) => {
    favs = m.default as unknown as Favicons
    favListeners.forEach((f) => f())
    return favs
  })
  return favPromise
}

/** Favicons keyed by host; empty until the chunk arrives, then components re-render. */
export function useFavicons(): Favicons {
  return useSyncExternalStore(
    (f) => {
      favListeners.add(f)
      return () => favListeners.delete(f)
    },
    () => favs,
  )
}

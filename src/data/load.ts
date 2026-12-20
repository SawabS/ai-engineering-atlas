import { useSyncExternalStore } from 'react'
import cats from '../../data/categories.json'
import concepts from '../../data/concepts_final.json'
import introduced from '../../data/introduced.json'
import { buildAtlas } from './model'
import type { Atlas, Favicons, Introduced, RawCategory, RawConcept } from './types'

/**
 * The knowledge base is static JSON straight from data/ (the pipeline's source of truth). It is imported
 * statically into its own chunk (vite.config.ts), so index.html preloads it alongside the app code instead
 * of asking for it only after the app has started. Favicons (about 230 KB) stay a dynamic import that
 * never blocks first paint.
 */
let atlasPromise: Promise<Atlas> | null = null
export function loadAtlas(): Promise<Atlas> {
  atlasPromise ??= Promise.resolve().then(() =>
    buildAtlas(cats as unknown as RawCategory[], concepts as unknown as RawConcept[], introduced as unknown as Record<string, Introduced>),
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

import type { Category, Concept } from '../data/types'
import type { Scene } from './scene'

/** What the rest of the app needs from the graph view (router deep links, the palette, the inspector). */
export interface AtlasGraph {
  /** where the graph came from: Neo4j through the graph API, or built in the browser from data/ */
  readonly kind: 'neo4j' | 'local'
  readonly scene: Scene
  /** add a concept or chapter to the scene (next to a neighbour if one is there), select it and bring it into view */
  show(target: Concept | Category): void
  /** the scene's node key for a concept, chapter, source page or website */
  idFor(kind: 'concept' | 'category' | 'source' | 'site', key: string): string | undefined
  fit(): void
  readColors(): void
  resize(): void
  destroy(): void
}

/** `pending` holds a node asked for before the graph finished loading; it is shown once it has. */
export const graphRef: { current: AtlasGraph | null; pending?: Concept | Category } = { current: null }

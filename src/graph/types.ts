import type { Category, Concept } from '../data/types'

/** A source page as a graph node (Neo4j `:Source`). */
export interface SourceRef {
  url: string
  title: string
  host: string
  web: boolean
}

/** What the pointer is on, or what was clicked: a community hub, a concept, a source page or a website. */
export interface Target {
  hub: boolean
  k?: Category
  c?: Concept
  src?: SourceRef
  /** a website (host) node */
  site?: string
}

export interface GraphHooks {
  /** draw only while the graph view is showing */
  isActive(): boolean
  /** areas covered by floating UI, used to fit and focus */
  covers(): {
    intro: boolean
    pane: boolean
    /** px of a phone sheet over the bottom */
    sheet?: number
    /** px from the top that floating UI covers (the path card) */
    top?: number
    /** px from the bottom that floating UI covers (the legend on wide screens) */
    bottom?: number
  }
  onConcept(n: Target): void
  onHub(n: Target): void
  onSource?(n: Target): void
  onSite?(n: Target): void
  onBackground(): void
  onHover(n: Target | null, clientX: number, clientY: number): void
  onZoom(z: number): void
  /** a hidden community has to be shown again (search picked one of its concepts) */
  onReveal?(ci: number): void
  /** a node was clicked; return true to take the click (picking a path's destination) */
  onPick?(id: string): boolean
}

/** What the views need from a graph renderer: the canvas engine and the Neo4j (NVL) view both implement it. */
export interface AtlasGraph {
  readonly kind: 'canvas' | 'neo4j'
  select(target: Concept | Category | null): void
  focus(target: Concept, zoomIn: boolean | 'pan'): void
  flyTo(c: Concept): void
  /** label of the node that is pulsing, for tests */
  readonly pulsing: string | null
  zoomBy(f: number): void
  fit(now?: boolean): void
  setHidden(hidden: Set<number>): void
  setLabels(on: boolean): void
  setRelationships(partOf: boolean, related: boolean): void
  relayout(): void
  readColors(): void
  resize(): void
  destroy(): void
}

export const graphRef: { current: AtlasGraph | null } = { current: null }

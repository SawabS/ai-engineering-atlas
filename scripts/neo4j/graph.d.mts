import type { ApiGraph } from '../../src/graph/neo4j'

export interface BuiltGraph {
  nodes: { key: string; label: string; props: Record<string, unknown> }[]
  rels: { type: string; from: string; to: string; props?: Record<string, unknown> }[]
}
export function buildGraph(cats?: unknown[], concepts?: unknown[]): BuiltGraph
export function apiPayload(g?: BuiltGraph, at?: string): ApiGraph
export function sourceKey(url: string): string

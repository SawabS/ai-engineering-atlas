/**
 * The graph view, modelled on Neo4j Browser and Bloom (and on the "Overlap" reference page):
 * the canvas shows a query result, not the whole database. A live d3-force layout (as in Neo4j Browser),
 * nodes as captioned circles with a darker ring, relationships as arrows with their type written along
 * the line, drag to pin, click to inspect, double-click to expand or collapse, right-click menus,
 * dismiss and undo, saved queries, per-label styling (colour, size, caption) and a search-first bar.
 *
 * The data model is the one in Neo4j (scripts/neo4j/graph.mjs):
 *   (:Concept)-[:PART_OF]->(:Category), (:Concept)-[:RELATED_TO]->(:Concept),
 *   (:Concept)-[:CITES]->(:Source)-[:HOSTED_ON]->(:Website)
 * A concept also carries its chapter as a label (:RAG:Concept), so it takes the chapter's colour.
 */
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force'
import { LEVELS, type Atlas, type Category, type Concept, type Favicons } from '../data/types'
import { host as hostOf } from '../data/model'
import type { ApiGraph } from './neo4j'

export type Prop = string | number | boolean
export interface GNode extends SimulationNodeDatum {
  id: string
  labels: string[]
  props: Record<string, Prop>
  c?: Concept
  k?: Category
  x: number
  y: number
}
export interface GRel {
  id: string
  type: string
  a: string
  b: string
  props: Record<string, Prop>
}
interface Link extends SimulationLinkDatum<GNode> {
  source: GNode
  target: GNode
  r: GRel
}
export interface Model {
  nodes: Map<string, GNode>
  rels: GRel[]
  adj: Map<string, GRel[]>
  source: 'neo4j' | 'local'
  at?: string
}

/* =====================================================================
   1. Graph model: the same nodes and relationships as Neo4j
   ===================================================================== */
export const ident = (s: string) => s.replace(/[^A-Za-z0-9]+/g, '')
const rnd = () => (Math.random() - 0.5) * 400

function conceptNode(c: Concept, cats: Category[]): GNode {
  return {
    id: c.slug,
    labels: [ident(cats[c.ci].name), 'Concept'],
    props: { name: c.name, code: c.code, level: LEVELS[c.level], summary: c.summary, sources: c.sources.length },
    c,
    x: rnd(),
    y: rnd(),
  }
}
function categoryNode(k: Category): GNode {
  return { id: 'k:' + k.slug, labels: ['Category'], props: { name: k.name, num: k.num, concepts: k.items.length, heading: k.head }, k, x: rnd(), y: rnd() }
}

/** From the Neo4j payload; concept and chapter text comes from data/, which Neo4j was loaded from. */
export function modelFromApi(data: Atlas, api: ApiGraph): Model {
  const nodes = new Map<string, GNode>()
  const bySlug = new Map(data.cats.map((k) => [k.slug, k]))
  for (const n of api.nodes) {
    let N: GNode | null = null
    if (n.label === 'Concept') {
      const c = data.bySlug.get(n.id)
      if (c) N = conceptNode(c, data.cats)
    } else if (n.label === 'Category') {
      const k = bySlug.get(n.id.slice(2))
      if (k) N = categoryNode(k)
    } else if (n.label === 'Source')
      N = { id: n.id, labels: ['Source'], props: { title: n.p.title ?? '', url: n.p.url ?? '', host: n.p.host ?? '', cited: n.p.cited ?? 1, ...(n.p.web && { web: true }) }, x: rnd(), y: rnd() }
    else N = { id: n.id, labels: ['Website'], props: { host: n.p.host ?? '', pages: n.p.pages ?? 1 }, x: rnd(), y: rnd() }
    if (N) nodes.set(N.id, N)
  }
  const rels = api.rels
    .filter((r) => nodes.has(r.a) && nodes.has(r.b))
    .map((r, i): GRel => ({ id: 'r' + i, type: r.t, a: r.a, b: r.b, props: r.web ? { web: true } : {} }))
  return finish(nodes, rels, 'neo4j', api.at)
}

/** The same graph built in the browser from data/, when Neo4j cannot be reached. */
export function modelFromData(data: Atlas): Model {
  const nodes = new Map<string, GNode>()
  const rels: GRel[] = []
  const add = (type: string, a: string, b: string, props: Record<string, Prop> = {}) => rels.push({ id: 'r' + rels.length, type, a, b, props })
  for (const k of data.cats) nodes.set('k:' + k.slug, categoryNode(k))
  for (const c of data.concepts) {
    nodes.set(c.slug, conceptNode(c, data.cats))
    add('PART_OF', c.slug, 'k:' + data.cats[c.ci].slug)
  }
  for (const [a, b] of data.relPairs) add('RELATED_TO', a.slug, b.slug)
  for (const c of data.concepts)
    for (const s of c.sources) {
      const id = 's:' + s.u
      let S = nodes.get(id)
      if (!S) {
        const h = hostOf(s.u)
        S = { id, labels: ['Source'], props: { title: s.t, url: s.u, host: h, cited: 0, ...(s.w && { web: true }) }, x: rnd(), y: rnd() }
        nodes.set(id, S)
        let W = nodes.get('w:' + h)
        if (!W) {
          W = { id: 'w:' + h, labels: ['Website'], props: { host: h, pages: 0 }, x: rnd(), y: rnd() }
          nodes.set(W.id, W)
        }
        ;(W.props.pages as number)++
        add('HOSTED_ON', id, W.id)
      }
      ;(S.props.cited as number)++
      add('CITES', c.slug, id, s.w ? { web: true } : {})
    }
  return finish(nodes, rels, 'local')
}

function finish(nodes: Map<string, GNode>, rels: GRel[], source: Model['source'], at?: string): Model {
  const adj = new Map<string, GRel[]>()
  for (const id of nodes.keys()) adj.set(id, [])
  for (const r of rels) {
    adj.get(r.a)!.push(r)
    adj.get(r.b)!.push(r)
  }
  return { nodes, rels, adj, source, at }
}

export const caption = (N: GNode) => String(N.props.name ?? N.props.title ?? N.props.host ?? N.id)

/* =====================================================================
   2. Styles per label, like Neo4j Browser's GraSS; kept per viewer
   ===================================================================== */
const luma = ([r, g, b]: number[]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255
/** the same hue, richer: more saturated, and a little deeper on light paper */
function vivid([r, g, b]: number[], dark: boolean): number[] {
  r /= 255
  g /= 255
  b /= 255
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  let h = 0
  const l = (mx + mn) / 2
  const d = mx - mn
  let s = d ? d / (1 - Math.abs(2 * l - 1)) : 0
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60
  s = Math.min(0.58, s * 1.3 + 0.1)
  const L = dark ? 0.64 : 0.52
  const C = (1 - Math.abs(2 * L - 1)) * s
  const X = C * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = L - C / 2
  const [a, b2, c] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X]
  return [a, b2, c].map((x) => Math.round((x + m) * 255))
}
export const PAL = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10', 'n11', 'n12'] as const
export const SIZES = [30, 40, 50, 60, 70, 80]
/** chapter i takes --k{i+1}; these are the same Neo4j palette colours under their palette names */
const K2N = ['n8', 'n5', 'n3', 'n1', 'n2', 'n10', 'n4', 'n6', 'n9']
export interface NodeStyle {
  color: string
  size: number
  caption: string
  photo?: boolean
}
export interface RelStyle {
  color: string
  width: number
  caption: string
}
export interface Styles {
  node: Record<string, NodeStyle>
  rel: Record<string, RelStyle>
}
export const RELTYPES = ['PART_OF', 'RELATED_TO', 'CITES', 'HOSTED_ON']
export function defaultStyles(cats: Category[]): Styles {
  const node: Record<string, NodeStyle> = { Category: { color: 'n7', size: 80, caption: 'name' } }
  cats.forEach((k, i) => (node[ident(k.name)] = { color: K2N[i % K2N.length], size: 50, caption: 'name' }))
  node.Concept = { color: 'n12', size: 50, caption: 'name' }
  node.Source = { color: 'n12', size: 30, caption: 'title' }
  node.Website = { color: 'n11', size: 40, caption: 'host', photo: true }
  return {
    node,
    rel: {
      PART_OF: { color: 'n12', width: 1, caption: 'type' },
      RELATED_TO: { color: 'n8', width: 2, caption: 'type' },
      CITES: { color: 'n12', width: 1, caption: 'type' },
      HOSTED_ON: { color: 'n12', width: 1, caption: 'type' },
    },
  }
}
/** caption choices per label, as Neo4j Browser offers the node's properties */
export function captionsFor(kind: 'node' | 'rel', name: string) {
  if (kind === 'rel') return ['type', 'none']
  if (name === 'Category') return ['name', 'num', 'none']
  if (name === 'Source') return ['title', 'host', 'none']
  if (name === 'Website') return ['host', 'none']
  return ['name', 'code', 'level', 'none']
}
const STORE = 'atlas:grass'

/* =====================================================================
   3. Saved queries ("saved Cypher"): each replaces the scene
   ===================================================================== */
export interface Query {
  k: string
  t: string
  c: string
  ids: () => string[]
  exp: () => string[]
}
function queries(m: Model, data: Atlas): Query[] {
  const all = [...m.nodes.values()]
  const of = (label: string) => all.filter((N) => N.labels.includes(label)).map((N) => N.id)
  const ends = (type: string, keep?: (r: GRel) => boolean) => {
    const s = new Set<string>()
    for (const r of m.rels) if (r.type === type && (!keep || keep(r))) s.add(r.a).add(r.b)
    return [...s]
  }
  const rag = data.cats.find((k) => k.name === 'RAG') ?? data.cats[0]
  const chapter = (k: Category) => ['k:' + k.slug, ...k.items.map((c) => c.slug)]
  const sites = () => {
    const top = of('Website')
      .map((id) => m.nodes.get(id)!)
      .sort((a, b) => (b.props.pages as number) - (a.props.pages as number))
      .slice(0, 6)
    const s = new Set(top.map((N) => N.id))
    for (const W of top) for (const r of m.adj.get(W.id)!) if (r.type === 'HOSTED_ON') s.add(r.a)
    return [...s]
  }
  const shared = () => {
    const s = new Set<string>()
    for (const N of all)
      if (N.labels[0] === 'Source' && (N.props.cited as number) > 1) {
        s.add(N.id)
        for (const r of m.adj.get(N.id)!) if (r.type === 'CITES') s.add(r.a)
      }
    return [...s]
  }
  return [
    { k: 'all', t: 'The whole graph', c: 'MATCH (n) RETURN n', ids: () => all.map((N) => N.id), exp: () => [] },
    {
      k: 'chapter',
      t: `The ${rag.name} chapter`,
      c: `MATCH (c:Concept)-[:PART_OF]->(k:Category {name:"${rag.name}"}) RETURN c, k`,
      ids: () => chapter(rag),
      exp: () => ['k:' + rag.slug],
    },
    {
      k: 'chapters',
      t: 'Chapters and their concepts',
      c: 'MATCH (c:Concept)-[:PART_OF]->(k:Category) RETURN c, k',
      ids: () => [...of('Category'), ...of('Concept')],
      exp: () => of('Category'),
    },
    {
      k: 'related',
      t: 'How concepts relate',
      c: 'MATCH (a:Concept)-[:RELATED_TO]->(b:Concept) RETURN a, b',
      ids: () => ends('RELATED_TO'),
      exp: () => [],
    },
    {
      k: 'advanced',
      t: 'Advanced concepts and their chapters',
      c: 'MATCH (c:Concept {level:"Advanced"})-[:PART_OF]->(k:Category) RETURN c, k',
      ids: () => ends('PART_OF', (r) => m.nodes.get(r.a)!.c?.level === 'A'),
      exp: () => [],
    },
    {
      k: 'shared',
      t: 'Pages cited by several concepts',
      c: 'MATCH (c:Concept)-[:CITES]->(s:Source) WITH s, collect(c) AS cs WHERE size(cs) > 1 UNWIND cs AS c RETURN s, c',
      ids: shared,
      exp: () => [],
    },
    {
      k: 'sites',
      t: 'The most-cited websites',
      c: 'MATCH (w:Website)<-[:HOSTED_ON]-(s:Source) WITH w, count(s) AS pages ORDER BY pages DESC LIMIT 6 MATCH (w)<-[:HOSTED_ON]-(s) RETURN w, s',
      ids: sites,
      exp: () => [],
    },
  ]
}

/* =====================================================================
   4. The scene
   ===================================================================== */
export interface Rect {
  x0: number
  y0: number
  x1: number
  y1: number
}
export interface SceneHooks {
  /** draw and listen to keys only while the graph view is showing */
  isActive(): boolean
  /** the part of the window not under floating panels */
  free(): Rect
  /** anything the panels show changed */
  change(): void
  toast(msg: string): void
  /** a node was clicked while picking a path's destination; return true to take the click */
  pick?(id: string): boolean
  /** "Shortest path from here" */
  pathFrom?(id: string): void
  /** "Read" from a node: the concept or chapter in the reader */
  open?(N: GNode): void
}
interface Snap {
  ids: Set<string>
  expanded: Set<string>
  query: string | null
  path: { nodes: string[]; rels: Set<string>; label: string; cypher: string } | null
}
type Item = [string, () => void, string, boolean] | '-'

const RM = matchMedia('(prefers-reduced-motion: reduce)')
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

export class Scene {
  readonly model: Model
  readonly queries: Query[]
  ST: Styles
  readonly DEF: Styles
  readonly HIDE = { node: new Set<string>(), rel: new Set<string>() }
  ids = new Set<string>()
  expanded = new Set<string>()
  sel = new Set<string>()
  selRel: GRel | null = null
  query: string | null = null
  path: Snap['path'] = null
  private hist: Snap[] = []
  private simNodes: GNode[] = []
  private simLinks: Link[] = []
  private deg = new Map<string, number>()
  private sim: Simulation<GNode, Link>
  private pendingFit = false
  private V = { x: 0, y: 0, k: 1, W: 0, H: 0, dpr: 1 }
  private ctx: CanvasRenderingContext2D
  private COL: Record<string, string> = {}
  private probe: HTMLElement
  private hover: GNode | null = null
  private hoverRel: GRel | null = null
  private qHi = ''
  private thumbs = new Map<string, HTMLCanvasElement>()
  private raf = 0
  private favs: Favicons = {}
  private off: (() => void)[] = []

  constructor(
    private cv: HTMLCanvasElement,
    private pop: HTMLElement,
    private menu: HTMLElement,
    model: Model,
    data: Atlas,
    private hooks: SceneHooks,
  ) {
    this.model = model
    this.queries = queries(model, data)
    this.DEF = defaultStyles(data.cats)
    this.ST = this.loadStyles()
    this.ctx = cv.getContext('2d')!
    this.probe = document.createElement('i')
    this.probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'
    cv.parentElement!.append(this.probe)

    this.anchors(data.cats)
    this.sim = forceSimulation<GNode, Link>()
      .velocityDecay(0.42)
      .alphaDecay(0.03)
      .force('charge', forceManyBody<GNode>())
      .force('link', forceLink<GNode, Link>())
      .force('collide', forceCollide<GNode>().strength(0.85))
      .force('x', forceX<GNode>())
      .force('y', forceY<GNode>())
      .on('tick', () => this.redraw())
      .on('end', () => {
        if (this.pendingFit) {
          this.pendingFit = false
          this.fit()
        }
      })
    this.bind()
    this.resize()
  }

  /* ---------- styles ---------- */
  private loadStyles(): Styles {
    let st: Styles | null = null
    try {
      st = JSON.parse(localStorage.getItem(STORE) ?? 'null')
    } catch {
      /* storage blocked */
    }
    const out: Styles = JSON.parse(JSON.stringify(this.DEF))
    if (st?.node) for (const k in out.node) out.node[k] = { ...out.node[k], ...st.node[k] }
    if (st?.rel) for (const k in out.rel) out.rel[k] = { ...out.rel[k], ...st.rel[k] }
    return out
  }
  private saveStyles() {
    try {
      localStorage.setItem(STORE, JSON.stringify(this.ST))
    } catch {
      /* storage blocked */
    }
  }
  nst(N: GNode) {
    return this.ST.node[N.labels[0]] ?? this.ST.node[N.labels[1]] ?? this.ST.node.Concept
  }
  rst(r: GRel) {
    return this.ST.rel[r.type] ?? this.ST.rel.PART_OF
  }
  /** change a label's or a type's style from the overview's styler */
  style(kind: 'node' | 'rel', name: string, patch: Partial<NodeStyle & RelStyle> | 'reset' | 'hide') {
    if (patch === 'hide') {
      const H = this.HIDE[kind]
      if (H.has(name)) H.delete(name)
      else H.add(name)
    } else if (patch === 'reset') (this.ST[kind] as Record<string, unknown>)[name] = { ...this.DEF[kind][name] }
    else Object.assign(this.ST[kind][name], patch)
    this.saveStyles()
    if (patch === 'reset' || (patch !== 'hide' && 'size' in patch)) {
      this.collide()
      this.sim.alpha(0.3).restart()
    }
    this.hooks.change()
    this.redraw()
  }
  private R(N: GNode) {
    return this.nst(N).size / 2
  }
  private degOf(N: GNode) {
    return this.deg.get(N.id) || 1
  }
  private visN = (N: GNode) => !N.labels.some((l) => this.HIDE.node.has(l))
  private visR = (r: GRel) => !this.HIDE.rel.has(r.type) && this.visN(this.model.nodes.get(r.a)!) && this.visN(this.model.nodes.get(r.b)!)
  private collide() {
    ;(this.sim.force('collide') as ReturnType<typeof forceCollide<GNode>>).radius((N) => this.R(N) + (this.simNodes.length > 300 ? 3 : 10))
  }

  /**
   * Where each node belongs in the overview: the chapters on a ring, each concept with its chapter,
   * each source page between the concepts that cite it, each website just outside its pages.
   */
  private anchor = new Map<string, [number, number]>()
  /** a big scene (the overview) is laid out by chapter; a small one is a free Neo4j-style layout */
  private big = false
  private anchors(cats: Category[]) {
    const M = this.model
    const RING = 1150
    const at = (i: number): [number, number] => {
      const a = (2 * Math.PI * i) / cats.length - Math.PI / 2
      return [Math.cos(a) * RING, Math.sin(a) * RING]
    }
    const A = this.anchor
    for (const N of M.nodes.values()) {
      if (N.k) A.set(N.id, at(N.k.i))
      else if (N.c) A.set(N.id, at(N.c.ci))
    }
    const mean = (ids: string[], out = 1): [number, number] | undefined => {
      const ps = ids.map((id) => A.get(id)).filter(Boolean) as [number, number][]
      if (!ps.length) return undefined
      return [(ps.reduce((t, p) => t + p[0], 0) / ps.length) * out, (ps.reduce((t, p) => t + p[1], 0) / ps.length) * out]
    }
    for (const N of M.nodes.values())
      if (N.labels[0] === 'Source') {
        const p = mean(M.adj.get(N.id)!.filter((r) => r.type === 'CITES').map((r) => r.a), 1.12)
        if (p) A.set(N.id, p)
      }
    for (const N of M.nodes.values())
      if (N.labels[0] === 'Website') {
        const p = mean(M.adj.get(N.id)!.filter((r) => r.type === 'HOSTED_ON').map((r) => r.a), 1.22)
        if (p) A.set(N.id, p)
      }
  }
  /** set the forces for the scene's size (d3 re-reads accessors only when they are set) */
  private forces() {
    const big = (this.big = this.ids.size > 150)
    const R = (N: GNode) => this.R(N)
    const kind = (N: GNode) => N.labels[0] === 'Category' ? 'k' : N.labels[0] === 'Source' ? 's' : N.labels[0] === 'Website' ? 'w' : 'c'
    ;(this.sim.force('charge') as ReturnType<typeof forceManyBody<GNode>>)
      .strength((N) => (big ? { k: -700, c: -150, s: -34, w: -80 } : { k: -1600, c: -320, s: -160, w: -320 })[kind(N)])
      .distanceMax(big ? 520 : 1400)
    ;(this.sim.force('link') as ReturnType<typeof forceLink<GNode, Link>>)
      .distance((l) => R(l.source) + R(l.target) + (big ? { PART_OF: 46, RELATED_TO: 70, CITES: 18, HOSTED_ON: 14 }[l.r.type] ?? 30 : l.r.type === 'PART_OF' ? 90 : 60))
      // in the overview the links across chapters are drawn but barely pull, so the chapters keep their places
      .strength((l) => (big && l.r.type === 'RELATED_TO' ? 0.02 : 1 / Math.min(this.degOf(l.source), this.degOf(l.target))))
    const ax = (N: GNode) => (big ? (this.anchor.get(N.id)?.[0] ?? 0) : 0)
    const ay = (N: GNode) => (big ? (this.anchor.get(N.id)?.[1] ?? 0) : 0)
    const st = (N: GNode) => (big ? (N.labels[0] === 'Category' ? 0.4 : N.labels[0] === 'Concept' || N.c ? 0.07 : 0.05) : 0.035)
    ;(this.sim.force('x') as ReturnType<typeof forceX<GNode>>).x(ax).strength(st)
    ;(this.sim.force('y') as ReturnType<typeof forceY<GNode>>).y(ay).strength(st)
  }

  /* ---------- colours: canvas cannot read CSS variables ---------- */
  readColors() {
    const resolve = (v: string) => {
      this.probe.style.color = `var(--${v})`
      return getComputedStyle(this.probe).color
    }
    const rgb = (s: string) => (s.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number)
    const C: Record<string, string> = {
      bg: resolve('map-bg'),
      ink: resolve('text-primary'),
      ink3: resolve('text-muted'),
      halo: resolve('halo-sel'),
      path: resolve('focus-ring'),
      relText: resolve('rel-text'),
      font: getComputedStyle(this.cv).fontFamily,
    }
    const dark = luma(rgb(C.bg)) < 0.5
    const bg = rgb(C.bg)
    // captions on a node: the theme's darkest and lightest ink, picked by the fill's lightness
    const onLight = dark ? C.bg : C.ink
    const onDark = dark ? C.ink : resolve('bg-surface')
    C.fav = resolve('fav-bg')
    for (const p of PAL) {
      const c = resolve(p)
      const [r, g, b] = rgb(c)
      C[p] = c
      C[p + '_b'] = `rgb(${(r * 0.72) | 0},${(g * 0.72) | 0},${(b * 0.72) | 0})`
      C[p + '_t'] = luma([r, g, b]) > 0.55 ? onLight : onDark
      // attention tiers: vivid for the chapter hubs, the palette itself for concepts, muted for sources
      const v = vivid([r, g, b], dark)
      C[p + '_v'] = `rgb(${v.join(',')})`
      C[p + '_vb'] = `rgb(${v.map((x) => (x * 0.78) | 0).join(',')})`
      C[p + '_vt'] = luma(v) > 0.55 ? onLight : onDark
      const m = [r, g, b].map((x, j) => Math.round(x * 0.5 + bg[j] * 0.5))
      C[p + '_m'] = `rgb(${m.join(',')})`
      C[p + '_mb'] = `rgb(${m.map((x, j) => Math.round(x * 0.8 + bg[j] * 0.2)).join(',')})`
      C[p + '_mt'] = luma(m) > 0.55 ? onLight : onDark
    }
    this.COL = C
    this.redraw()
  }

  /** website favicons, drawn inside their circles like the photos in the reference */
  setFavicons(f: Favicons) {
    this.favs = f
    for (const N of this.model.nodes.values()) {
      if (N.labels[0] !== 'Website') continue
      const src = this.favOf(String(N.props.host))
      if (!src) continue
      const im = new Image()
      im.onload = () => {
        const s = 96
        const c = document.createElement('canvas')
        c.width = c.height = s
        const x = c.getContext('2d')!
        x.fillStyle = this.COL.fav || '#ffffff'
        x.beginPath()
        x.arc(s / 2, s / 2, s / 2, 0, 7)
        x.fill()
        x.drawImage(im, s * 0.22, s * 0.22, s * 0.56, s * 0.56)
        this.thumbs.set(N.id, c)
        this.redraw()
      }
      im.src = src
    }
  }
  favOf(host: string) {
    return this.favs[host] || this.favs[host.split('.').slice(-2).join('.')] || ''
  }

  /* ---------- scene changes ---------- */
  private snap() {
    this.hist.push({ ids: new Set(this.ids), expanded: new Set(this.expanded), query: this.query, path: this.path })
    if (this.hist.length > 60) this.hist.shift()
  }
  get canUndo() {
    return this.hist.length > 0
  }
  private sync(alpha = 0.6, warm = false) {
    const M = this.model
    this.simNodes = [...this.ids].map((id) => M.nodes.get(id)!)
    const rels = M.rels.filter((r) => this.ids.has(r.a) && this.ids.has(r.b))
    this.deg.clear()
    for (const r of rels) {
      this.deg.set(r.a, (this.deg.get(r.a) ?? 0) + 1)
      this.deg.set(r.b, (this.deg.get(r.b) ?? 0) + 1)
    }
    this.simLinks = rels.map((r) => ({ source: M.nodes.get(r.a)!, target: M.nodes.get(r.b)!, r }))
    this.sim.nodes(this.simNodes)
    ;(this.sim.force('link') as ReturnType<typeof forceLink<GNode, Link>>).links(this.simLinks)
    this.forces()
    this.collide()
    for (const id of [...this.sel]) if (!this.ids.has(id)) this.sel.delete(id)
    if (this.selRel && !(this.ids.has(this.selRel.a) && this.ids.has(this.selRel.b))) this.selRel = null
    if (this.path && !this.path.nodes.every((id) => this.ids.has(id))) this.path = null
    if (RM.matches || warm) {
      // reduced motion: the whole layout before the first frame; a big scene: most of it, then it settles live
      this.sim.stop()
      this.sim.alpha(1)
      for (let i = 0, n = RM.matches ? 260 : 110; i < n; i++) this.sim.tick()
      if (!RM.matches) {
        this.pendingFit = false
        this.fit()
        this.sim.alpha(0.25).restart()
        this.pendingFit = true
        this.hooks.change()
        return
      }
      if (this.pendingFit) {
        this.pendingFit = false
        this.fit()
      }
      this.redraw()
    } else this.sim.alpha(alpha).restart()
    this.hooks.change()
  }
  private placeNear(N: GNode, P: GNode, i: number, n: number) {
    const a = (2 * Math.PI * i) / Math.max(1, n) + Math.random() * 0.3
    const d = this.R(P) + 90 + Math.random() * 80
    N.x = P.x + Math.cos(a) * d
    N.y = P.y + Math.sin(a) * d
    N.vx = N.vy = 0
  }
  private other(r: GRel, id: string) {
    return r.a === id ? r.b : r.a
  }
  expand(id: string) {
    const P = this.model.nodes.get(id)!
    const add: string[] = []
    for (const r of this.model.adj.get(id)!) {
      const o = this.other(r, id)
      if (!this.ids.has(o)) add.push(o)
    }
    this.snap()
    add.forEach((o, i) => {
      this.placeNear(this.model.nodes.get(o)!, P, i, add.length)
      this.ids.add(o)
    })
    this.expanded.add(id)
    this.query = null
    this.sync(0.8)
    if (!add.length) this.hooks.toast('No more neighbours to show.')
  }
  collapse(id: string) {
    this.snap()
    for (const r of this.model.adj.get(id)!) {
      const o = this.other(r, id)
      const O = this.model.nodes.get(o)!
      if (!this.ids.has(o) || this.expanded.has(o) || this.sel.has(o) || O.fx != null) continue
      const tied = this.model.adj.get(o)!.some((r2) => {
        const q = this.other(r2, o)
        return q !== id && this.ids.has(q)
      })
      if (!tied) this.ids.delete(o)
    }
    this.expanded.delete(id)
    this.query = null
    this.sync(0.4)
  }
  toggleExpand(id: string) {
    if (this.expanded.has(id)) this.collapse(id)
    else this.expand(id)
  }
  dismiss(ids: string[]) {
    this.snap()
    for (const id of ids) {
      this.ids.delete(id)
      this.expanded.delete(id)
    }
    this.query = null
    this.sync(0.3)
  }
  dismissSingles() {
    const lone = [...this.ids].filter((id) => !this.model.adj.get(id)!.some((r) => this.ids.has(this.other(r, id))))
    if (lone.length) this.dismiss(lone)
    else this.hooks.toast('Every node is connected.')
  }
  pinToggle(id: string) {
    const N = this.model.nodes.get(id)!
    if (N.fx != null) {
      N.fx = N.fy = null
      this.sim.alpha(0.3).restart()
    } else {
      N.fx = N.x
      N.fy = N.y
    }
    this.hooks.change()
    this.redraw()
  }
  unpinAll() {
    for (const N of this.simNodes) N.fx = N.fy = null
    this.sim.alpha(0.5).restart()
    this.hooks.change()
  }
  selectRelated(id: string) {
    this.sel = new Set([id, ...this.model.adj.get(id)!.map((r) => this.other(r, id)).filter((o) => this.ids.has(o))])
    this.selRel = null
    this.hooks.change()
    this.redraw()
  }
  select(id: string | null, add = false) {
    if (!id) this.sel.clear()
    else if (add) {
      if (this.sel.has(id)) this.sel.delete(id)
      else this.sel.add(id)
    } else this.sel = new Set([id])
    this.selRel = null
    this.hooks.change()
    this.redraw()
  }
  selectRel(r: GRel | null) {
    this.sel.clear()
    this.selRel = r
    this.hooks.change()
    this.redraw()
  }
  undo() {
    const h = this.hist.pop()
    if (!h) return
    this.ids = h.ids
    this.expanded = h.expanded
    this.query = h.query
    this.path = h.path
    this.sync(0.4)
  }
  clear() {
    this.snap()
    this.ids.clear()
    this.expanded.clear()
    this.query = null
    this.path = null
    this.sync(0.1)
  }
  /** add a node to the scene next to a neighbour already in it, select it and bring it into view */
  show(id: string) {
    const N = this.model.nodes.get(id)
    if (!N) return
    if (!this.ids.has(id)) {
      this.snap()
      const anchor = this.model.adj
        .get(id)!
        .map((r) => this.model.nodes.get(this.other(r, id))!)
        .find((P) => this.ids.has(P.id))
      if (anchor) this.placeNear(N, anchor, 0, 1)
      this.ids.add(id)
      this.query = null
      this.sync(0.5)
    }
    this.sel = new Set([id])
    this.selRel = null
    this.hooks.change()
    setTimeout(() => this.focusOn(N), RM.matches ? 0 : 350)
  }
  runQuery(k: string, record = true) {
    const Q = this.queries.find((q) => q.k === k)
    if (!Q) return
    if (record && this.ids.size) this.snap()
    this.ids = new Set(Q.ids())
    this.expanded = new Set(Q.exp())
    this.sel.clear()
    this.selRel = null
    this.query = k
    this.path = null
    const big = this.ids.size > 150
    for (const id of this.ids) {
      const N = this.model.nodes.get(id)!
      if (N.fx != null) continue
      const a = big ? this.anchor.get(id) : undefined
      if (a) {
        // start each node where it belongs, so the overview forms without a burst
        N.x = a[0] + (Math.random() - 0.5) * 160
        N.y = a[1] + (Math.random() - 0.5) * 160
      } else {
        const spread = 120 + Math.sqrt(this.ids.size) * 40
        N.x = (Math.random() - 0.5) * spread
        N.y = (Math.random() - 0.5) * spread
        if (N.labels[0] === 'Category') {
          N.x *= 0.3
          N.y *= 0.3
        }
      }
      N.vx = N.vy = 0
    }
    this.pendingFit = true
    this.sync(1, big)
    if (!RM.matches)
      setTimeout(() => {
        if (this.pendingFit) {
          this.pendingFit = false
          this.fit()
        }
      }, 1600)
  }
  /** a shortest path replaces the scene, as `MATCH p = shortestPath(...) RETURN p` would */
  showPath(nodes: string[], cypher: string, label: string) {
    this.snap()
    const rels = new Set<string>()
    for (let i = 1; i < nodes.length; i++) {
      const r = this.model.adj.get(nodes[i - 1])!.find((x) => this.other(x, nodes[i - 1]) === nodes[i])
      if (r) rels.add(r.id)
    }
    this.ids = new Set(nodes)
    this.expanded = new Set()
    this.query = 'path'
    this.path = { nodes, rels, label, cypher }
    // the path card lists the steps; a selection would cover it with the properties panel
    this.sel.clear()
    this.selRel = null
    nodes.forEach((id, i) => {
      const N = this.model.nodes.get(id)!
      if (N.fx == null) {
        N.x = (i - (nodes.length - 1) / 2) * 170
        N.y = (i % 2 ? 1 : -1) * 40
      }
    })
    this.pendingFit = true
    this.sync(0.8)
    if (!RM.matches) setTimeout(() => this.fit(), 900)
  }
  /** breadth-first shortest path in the browser, for when Neo4j cannot be reached */
  localPath(from: string, to: string, max = 10) {
    const prev = new Map<string, string>([[from, '']])
    let front = [from]
    for (let d = 0; d < max && front.length && !prev.has(to); d++) {
      const next: string[] = []
      for (const id of front)
        for (const r of this.model.adj.get(id) ?? []) {
          const o = this.other(r, id)
          if (prev.has(o)) continue
          prev.set(o, id)
          next.push(o)
        }
      front = next
    }
    if (!prev.has(to)) return null
    const out = [to]
    while (out[0] !== from) out.unshift(prev.get(out[0])!)
    return out
  }
  /** search highlight: nodes that do not match fade */
  highlight(q: string) {
    this.qHi = q.toLowerCase()
    this.redraw()
  }
  search(q: string, n = 8) {
    q = q.toLowerCase()
    const out: GNode[] = []
    for (const N of this.model.nodes.values()) if (this.hitStr(N).includes(q)) out.push(N)
    const rank = (N: GNode) => ['Category', 'Concept', 'Website', 'Source'].indexOf(N.labels[N.labels.length - 1] === 'Concept' ? 'Concept' : N.labels[0])
    return out
      .sort((a, b) => +this.ids.has(b.id) - +this.ids.has(a.id) || rank(a) - rank(b) || caption(a).localeCompare(caption(b)))
      .slice(0, n)
  }
  private hitStr(N: GNode) {
    return [caption(N), N.props.code, N.props.url, N.props.host, N.c?.summary].filter(Boolean).join(' ').toLowerCase()
  }
  private hit(N: GNode) {
    return !this.qHi || this.hitStr(N).includes(this.qHi)
  }

  /* ---------- counts for the overview ---------- */
  get counts() {
    const nc = new Map<string, number>()
    const rc = new Map<string, number>()
    for (const id of this.ids) for (const l of this.model.nodes.get(id)!.labels) nc.set(l, (nc.get(l) ?? 0) + 1)
    for (const l of this.simLinks) rc.set(l.r.type, (rc.get(l.r.type) ?? 0) + 1)
    return { nodes: this.ids.size, rels: this.simLinks.length, nc, rc }
  }
  pinned(id: string) {
    return this.model.nodes.get(id)?.fx != null
  }

  /* =====================================================================
     5. Canvas rendering (world coordinates; everything scales with zoom, like Neo4j)
     ===================================================================== */
  redraw = () => {
    if (!this.raf) this.raf = requestAnimationFrame(() => {
      this.raf = 0
      this.draw()
    })
  }
  get zoom() {
    return this.V.k
  }
  toW(px: number, py: number): [number, number] {
    const V = this.V
    return [(px - V.x) / V.k, (py - V.y) / V.k]
  }
  /** client coordinates of a world point */
  toS = (x: number, y: number): [number, number] => {
    const r = this.cv.getBoundingClientRect()
    return [this.V.x + x * this.V.k + r.left, this.V.y + y * this.V.k + r.top]
  }
  private fitCaption(s: string, maxW: number) {
    const ctx = this.ctx
    if (ctx.measureText(s).width <= maxW) return s
    let lo = 0
    let hi = s.length
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1
      if (ctx.measureText(s.slice(0, m) + '…').width <= maxW) lo = m
      else hi = m - 1
    }
    return lo ? s.slice(0, lo) + '…' : ''
  }
  private layout = new Map<string, string[]>()
  /** a caption inside its circle: one line if it fits, else up to two (three in big circles), the last cut with an ellipsis */
  private lines(txt: string, r: number, fs: number) {
    const key = `${txt}|${r}|${fs}`
    const hit = this.layout.get(key)
    if (hit) return hit
    const ctx = this.ctx
    const one = 2 * r - 8
    let out: string[]
    if (ctx.measureText(txt).width <= one) out = [txt]
    else {
      const max = r >= 34 ? 3 : r >= 20 ? 2 : 1
      const n = Math.min(max, 2 + (max > 2 && ctx.measureText(txt).width > 2 * one ? 1 : 0))
      const h = ((n - 1) / 2) * fs * 1.12 + fs * 0.5
      const w = 2 * Math.sqrt(Math.max(0, r * r - h * h)) - 6
      const words = txt.split(/\s+/)
      out = []
      let cur = ''
      while (words.length && out.length < n - 1) {
        const t = cur ? cur + ' ' + words[0] : words[0]
        if (ctx.measureText(t).width <= w || !cur) {
          cur = t
          words.shift()
          if (ctx.measureText(cur).width > w) {
            out.push(this.fitCaption(cur, w))
            cur = ''
          }
        } else {
          out.push(cur)
          cur = ''
        }
      }
      const rest = [cur, ...words].filter(Boolean).join(' ')
      if (rest) out.push(this.fitCaption(rest, w))
      out = out.filter(Boolean)
      if (max === 1) out = [this.fitCaption(txt, one)]
    }
    if (this.layout.size > 4000) this.layout.clear()
    this.layout.set(key, out)
    return out
  }
  private capOf(N: GNode) {
    const s = this.nst(N)
    if (s.caption === 'none') return ''
    const v = N.props[s.caption]
    return v == null ? '' : String(v)
  }
  private draw() {
    const { V, COL, ctx } = this
    if (!V.W || !COL.ink || !this.hooks.isActive()) return
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0)
    ctx.clearRect(0, 0, V.W, V.H)
    ctx.setTransform(V.dpr * V.k, 0, 0, V.dpr * V.k, V.dpr * V.x, V.dpr * V.y)
    const [wx0, wy0] = this.toW(-80, -80)
    const [wx1, wy1] = this.toW(V.W + 80, V.H + 80)
    const inView = (N: GNode) => N.x > wx0 && N.x < wx1 && N.y > wy0 && N.y < wy1
    const relCaps = V.k >= 0.85 && this.simLinks.length < 1200
    const onPath = this.path?.rels
    // zoomed out on the overview, citations recede so the chapters and their links read first
    const z = Math.min(1, V.k * 1.8)
    const far = (t: string) => (this.big && z < 1 ? (t === 'CITES' || t === 'HOSTED_ON' ? 0.12 + 0.88 * z * z : t === 'RELATED_TO' ? 0.3 + 0.7 * z : 0.55 + 0.45 * z) : 1)
    ctx.lineCap = 'round'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    /* relationships */
    for (const l of this.simLinks) {
      const r = l.r
      if (!this.visR(r)) continue
      const A = l.source
      const B = l.target
      if (!inView(A) && !inView(B)) continue
      const dx = B.x - A.x
      const dy = B.y - A.y
      const len = Math.hypot(dx, dy) || 1
      const ux = dx / len
      const uy = dy / len
      const ra = this.R(A)
      const rb = this.R(B)
      if (len <= ra + rb + 2) continue
      const x1 = A.x + ux * ra
      const y1 = A.y + uy * ra
      const x2 = B.x - ux * (rb + 2)
      const y2 = B.y - uy * (rb + 2)
      const s = this.rst(r)
      const sel = this.selRel === r || !!onPath?.has(r.id)
      const hov = this.hoverRel === r
      ctx.globalAlpha = (this.qHi && !(this.hit(A) && this.hit(B)) ? 0.12 : 1) * (sel || hov ? 1 : far(r.type))
      if (sel) {
        ctx.strokeStyle = onPath?.has(r.id) ? COL.path : COL.halo
        ctx.lineWidth = s.width + 7
        ctx.globalAlpha *= onPath?.has(r.id) ? 0.35 : 1
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.stroke()
        ctx.globalAlpha = 1
      }
      const c = COL[s.color] || COL.n12
      ctx.strokeStyle = c
      ctx.fillStyle = c
      ctx.lineWidth = s.width + (hov ? 1 : 0)
      const showCap = (relCaps || !!onPath?.has(r.id)) && len - ra - rb > 100 && s.caption !== 'none'
      const mx = (x1 + x2) / 2
      const my = (y1 + y2) / 2
      let ang = Math.atan2(dy, dx)
      const txt = showCap ? r.type : ''
      if (showCap) ctx.font = `600 8px ${COL.font}`
      const tw = showCap ? ctx.measureText(txt).width + 8 : 0
      ctx.beginPath()
      if (showCap) {
        ctx.moveTo(x1, y1)
        ctx.lineTo(mx - (ux * tw) / 2, my - (uy * tw) / 2)
        ctx.moveTo(mx + (ux * tw) / 2, my + (uy * tw) / 2)
        ctx.lineTo(x2, y2)
      } else {
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
      }
      ctx.stroke()
      const ah = 6 + s.width * 1.5
      if (V.k * ah < 1.5) continue
      ctx.beginPath()
      ctx.moveTo(x2, y2)
      ctx.lineTo(x2 - ux * ah - uy * ah * 0.55, y2 - uy * ah + ux * ah * 0.55)
      ctx.lineTo(x2 - ux * ah + uy * ah * 0.55, y2 - uy * ah - ux * ah * 0.55)
      ctx.closePath()
      ctx.fill()
      if (showCap) {
        ctx.save()
        ctx.translate(mx, my)
        if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI
        ctx.rotate(ang)
        ctx.fillStyle = COL.relText
        ctx.fillText(txt, 0, 0.5)
        ctx.restore()
      }
    }
    /* nodes */
    const capFont = 10
    const showCaps = V.k * capFont >= 4.5
    for (const N of this.simNodes) {
      if (!this.visN(N) || !inView(N)) continue
      const r = this.R(N)
      const s = this.nst(N)
      // attention runs from the chapter hubs (vivid, in their chapter's colour) to concepts to sources
      const hub = N.labels[0] === 'Category'
      const tone = hub ? (s.color === 'n7' && N.k ? K2N[N.k.i % K2N.length] : s.color) : s.color
      const tier = hub ? '_v' : N.labels[0] === 'Source' || N.labels[0] === 'Website' ? '_m' : ''
      const c = COL[tone + tier] || COL[s.color] || COL.n12
      const sel = this.sel.has(N.id)
      ctx.globalAlpha = this.hit(N) ? 1 : 0.12
      if (hub && !sel) {
        // a soft halo of its own colour around each hub
        ctx.save()
        ctx.globalAlpha *= 0.22
        ctx.beginPath()
        ctx.arc(N.x, N.y, r + 9, 0, 7)
        ctx.fillStyle = c
        ctx.fill()
        ctx.restore()
      }
      if (sel) {
        ctx.beginPath()
        ctx.arc(N.x, N.y, r + 6, 0, 7)
        ctx.lineWidth = 8
        ctx.strokeStyle = COL.halo
        ctx.stroke()
      } else if (this.hover === N) {
        ctx.beginPath()
        ctx.arc(N.x, N.y, r + 4, 0, 7)
        ctx.lineWidth = 4
        ctx.strokeStyle = COL.halo
        ctx.stroke()
      }
      const th = s.photo ? this.thumbs.get(N.id) : null
      if (th) {
        ctx.drawImage(th, N.x - r, N.y - r, 2 * r, 2 * r)
        ctx.beginPath()
        ctx.arc(N.x, N.y, r, 0, 7)
        ctx.lineWidth = Math.max(2, r * 0.12)
        ctx.strokeStyle = c
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.arc(N.x, N.y, r, 0, 7)
        ctx.fillStyle = c
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = COL[tone + tier + (tier ? 'b' : '_b')] || c
        ctx.stroke()
      }
      if (N.fx != null) {
        ctx.beginPath()
        ctx.arc(N.x + r * 0.72, N.y - r * 0.72, 3.2, 0, 7)
        ctx.fillStyle = COL.ink
        ctx.fill()
      }
      if (showCaps) {
        const txt = this.capOf(N)
        if (!txt) continue
        const fs = N.labels[0] === 'Category' ? 12.5 : capFont
        ctx.font = `600 ${fs}px ${COL.font}`
        if (th) {
          const t = this.fitCaption(txt, Math.max(90, 2 * r + 40))
          ctx.lineWidth = 3.5
          ctx.strokeStyle = COL.bg
          ctx.strokeText(t, N.x, N.y + r + fs)
          ctx.fillStyle = COL.ink
          ctx.fillText(t, N.x, N.y + r + fs)
        } else {
          ctx.fillStyle = COL[tone + (tier || '_') + 't'] || COL.ink
          const L = this.lines(txt, r, fs)
          L.forEach((t, i) => ctx.fillText(t, N.x, N.y + 0.5 + (i - (L.length - 1) / 2) * fs * 1.12))
        }
      }
    }
    // the overview: chapter names stay readable at any zoom, on a soft halo of the background
    if (!showCaps) {
      const fs = 14 / V.k
      ctx.font = `700 ${fs}px ${COL.font}`
      ctx.lineJoin = 'round'
      for (const N of this.simNodes) {
        if (!N.k || !this.visN(N) || !inView(N)) continue
        const y = N.y + this.R(N) + fs * 0.95
        ctx.globalAlpha = this.hit(N) ? 1 : 0.2
        ctx.lineWidth = 5 / V.k
        ctx.strokeStyle = COL.bg
        ctx.strokeText(N.k.name, N.x, y)
        ctx.fillStyle = COL.ink
        ctx.fillText(N.k.name, N.x, y)
      }
    }
    ctx.globalAlpha = 1
    this.onZoom?.(V.k)
  }
  onZoom?: (k: number) => void

  /* ---------- view ---------- */
  fit() {
    if (!this.simNodes.length) return
    let x0 = 1e9
    let y0 = 1e9
    let x1 = -1e9
    let y1 = -1e9
    for (const N of this.simNodes) {
      if (!this.visN(N)) continue
      const r = this.R(N) + (this.nst(N).photo ? 18 : 6)
      x0 = Math.min(x0, N.x - r)
      y0 = Math.min(y0, N.y - r)
      x1 = Math.max(x1, N.x + r)
      y1 = Math.max(y1, N.y + r)
    }
    const F = this.hooks.free()
    const k = Math.max(0.05, Math.min(1.5, (F.x1 - F.x0) / (x1 - x0 || 1), (F.y1 - F.y0) / (y1 - y0 || 1)))
    this.V.k = k
    this.V.x = (F.x0 + F.x1) / 2 - (k * (x0 + x1)) / 2
    this.V.y = (F.y0 + F.y1) / 2 - (k * (y0 + y1)) / 2
    this.redraw()
  }
  focusOn(N: GNode) {
    const F = this.hooks.free()
    const k = Math.max(this.V.k, 1.1)
    this.V.k = k
    this.V.x = (F.x0 + F.x1) / 2 - N.x * k
    this.V.y = (F.y0 + F.y1) / 2 - N.y * k
    this.redraw()
  }
  zoomAt(px: number, py: number, f: number) {
    const k = Math.max(0.04, Math.min(6, this.V.k * f))
    f = k / this.V.k
    this.V.x = px - (px - this.V.x) * f
    this.V.y = py - (py - this.V.y) * f
    this.V.k = k
    this.redraw()
  }
  /** the toolbar: zoom in, out, back to 100% around the middle of the free area, or fit */
  zoomStep(z: 'in' | 'out' | '100' | 'fit') {
    if (z === 'fit') return this.fit()
    const F = this.hooks.free()
    const cx = (F.x0 + F.x1) / 2
    const cy = (F.y0 + F.y1) / 2
    this.zoomAt(cx, cy, z === '100' ? 1 / this.V.k : z === 'in' ? 1.3 : 1 / 1.3)
  }
  private panBy(dx: number, dy: number) {
    if (RM.matches) {
      this.V.x += dx
      this.V.y += dy
      this.redraw()
      return
    }
    const x0 = this.V.x
    const y0 = this.V.y
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 320)
      const k = 1 - Math.pow(1 - p, 3)
      this.V.x = x0 + dx * k
      this.V.y = y0 + dy * k
      this.redraw()
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  /** keep a tapped node clear of the sheets on touch screens */
  ensureVisible(N: GNode) {
    if (!matchMedia('(pointer:coarse)').matches && innerWidth >= 900) return
    if (!this.ids.has(N.id)) return
    const F = this.hooks.free()
    const r0 = this.cv.getBoundingClientRect()
    const sx = this.V.x + N.x * this.V.k + r0.left
    const sy = this.V.y + N.y * this.V.k + r0.top
    const r = this.R(N) * this.V.k + 10
    if (sy - r >= F.y0 && sy + r <= F.y1 && sx - r >= F.x0 && sx + r <= F.x1) return
    const cx = (F.x0 + F.x1) / 2
    const cy = (F.y0 + F.y1) / 2
    this.panBy(sx - r < F.x0 || sx + r > F.x1 ? cx - sx : 0, cy - sy)
  }
  resize() {
    const r = this.cv.getBoundingClientRect()
    if (!r.width) return
    const V = this.V
    V.dpr = devicePixelRatio || 1
    V.W = r.width
    V.H = r.height
    this.cv.width = V.W * V.dpr
    this.cv.height = V.H * V.dpr
    this.redraw()
  }

  /* =====================================================================
     6. Interaction: drag pins, click selects, double-click expands, right-click menus
     ===================================================================== */
  nodeAt(px: number, py: number) {
    const [x, y] = this.toW(px, py)
    for (let i = this.simNodes.length - 1; i >= 0; i--) {
      const N = this.simNodes[i]
      if (!this.visN(N)) continue
      const r = this.R(N) + 3 / this.V.k
      if ((N.x - x) ** 2 + (N.y - y) ** 2 <= r * r) return N
    }
    return null
  }
  private relAt(px: number, py: number) {
    const [x, y] = this.toW(px, py)
    let best: GRel | null = null
    let bd = 5 / this.V.k
    for (const l of this.simLinks) {
      if (!this.visR(l.r)) continue
      const A = l.source
      const B = l.target
      const dx = B.x - A.x
      const dy = B.y - A.y
      const L2 = dx * dx + dy * dy || 1
      const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (y - A.y) * dy) / L2))
      const d = Math.hypot(A.x + t * dx - x, A.y + t * dy - y)
      if (d < bd) {
        bd = d
        best = l.r
      }
    }
    return best
  }
  private bind() {
    const cv = this.cv
    const pts = new Map<number, { x: number; y: number }>()
    let drag: { x: number; y: number; vx: number; vy: number; node: GNode | null; moved: boolean; wasPinned: boolean } | null = null
    let pinch: { d: number; k: number } | null = null
    let lastTap = { t: 0, id: '' }
    let lpT = 0
    let lpAt = 0
    let lpUp = 0
    let ptrType = 'mouse'
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Document | Window, ev: K, fn: (e: HTMLElementEventMap[K]) => void, opt?: AddEventListenerOptions) => {
      el.addEventListener(ev, fn as EventListener, opt)
      this.off.push(() => el.removeEventListener(ev, fn as EventListener, opt))
    }
    on(cv, 'pointerdown', (e) => {
      if (e.button === 2) return
      this.closeMenu()
      ptrType = e.pointerType
      cv.setPointerCapture?.(e.pointerId)
      pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY })
      clearTimeout(lpT)
      if (pts.size === 2) {
        const [p, q] = [...pts.values()]
        pinch = { d: Math.hypot(p.x - q.x, p.y - q.y), k: this.V.k }
        if (drag?.node && !drag.wasPinned) drag.node.fx = drag.node.fy = null
        drag = null
        return
      }
      const N = this.nodeAt(e.offsetX, e.offsetY)
      drag = { x: e.offsetX, y: e.offsetY, vx: this.V.x, vy: this.V.y, node: N, moved: false, wasPinned: !!N && N.fx != null }
      if (e.pointerType !== 'mouse') {
        const X = e.offsetX
        const Y = e.offsetY
        const cx = e.clientX
        const cy = e.clientY
        lpT = window.setTimeout(() => {
          if (!drag || drag.moved || pts.size !== 1) return
          drag = null
          lpAt = performance.now()
          navigator.vibrate?.(12)
          const Rl = N ? null : this.relAt(X, Y)
          if (N && !this.sel.has(N.id)) {
            this.sel = new Set([N.id])
            this.selRel = null
            this.hooks.change()
          }
          this.redraw()
          this.openMenu(cx, cy, N, Rl, true)
        }, 480)
      }
    })
    on(cv, 'pointermove', (e) => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY })
      if (pinch && pts.size === 2) {
        const [p, q] = [...pts.values()]
        this.zoomAt((p.x + q.x) / 2, (p.y + q.y) / 2, (pinch.k * Math.hypot(p.x - q.x, p.y - q.y)) / pinch.d / this.V.k)
        return
      }
      if (drag) {
        const dx = e.offsetX - drag.x
        const dy = e.offsetY - drag.y
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) > (e.pointerType === 'mouse' ? 3 : 8)) {
          drag.moved = true
          clearTimeout(lpT)
          if (drag.node && !RM.matches) this.sim.alphaTarget(0.25).restart()
        }
        if (drag.moved) {
          this.pop.style.display = 'none'
          cv.classList.add('grabbing')
          if (drag.node) {
            const [x, y] = this.toW(e.offsetX, e.offsetY)
            drag.node.fx = x
            drag.node.fy = y
            if (RM.matches) {
              drag.node.x = x
              drag.node.y = y
            }
            this.redraw()
          } else {
            this.V.x = drag.vx + dx
            this.V.y = drag.vy + dy
            this.redraw()
          }
        }
        return
      }
      const N = this.nodeAt(e.offsetX, e.offsetY)
      const Rl = N ? null : this.relAt(e.offsetX, e.offsetY)
      if (N !== this.hover || Rl !== this.hoverRel) {
        this.hover = N
        this.hoverRel = Rl
        this.redraw()
      }
      cv.classList.toggle('overnode', !!(N || Rl))
      if ((N || Rl) && e.pointerType === 'mouse') {
        this.pop.innerHTML = N ? this.hoverCard(N) : this.relCard(Rl!)
        this.pop.style.display = 'block'
        const pw = this.pop.offsetWidth
        const ph = this.pop.offsetHeight
        let L = e.clientX + 16
        let T = e.clientY + 16
        if (L + pw > innerWidth - 8) L = e.clientX - pw - 16
        if (T + ph > innerHeight - 8) T = e.clientY - ph - 16
        this.pop.style.left = Math.max(8, L) + 'px'
        this.pop.style.top = Math.max(8, T) + 'px'
      } else this.pop.style.display = 'none'
    })
    on(cv, 'pointerup', (e) => {
      pts.delete(e.pointerId)
      clearTimeout(lpT)
      if (lpAt && this.menu.style.display === 'block') lpUp = performance.now()
      if (pts.size < 2) pinch = null
      cv.classList.remove('grabbing')
      if (!drag) return
      const d = drag
      drag = null
      if (d.moved) {
        // a dragged node stays pinned where it was dropped
        if (d.node) {
          this.sim.alphaTarget(0)
          this.hooks.change()
        }
        return
      }
      const N = d.node ?? this.nodeAt(e.offsetX, e.offsetY)
      if (N) {
        if (this.hooks.pick?.(N.id)) return
        const now = performance.now()
        const dbl = lastTap.id === N.id && now - lastTap.t < 320
        lastTap = { t: now, id: N.id }
        if (dbl) {
          this.toggleExpand(N.id)
          return
        }
        if (e.metaKey || e.ctrlKey || e.shiftKey) {
          if (this.sel.has(N.id)) this.sel.delete(N.id)
          else this.sel.add(N.id)
        } else this.sel = new Set([N.id])
        this.selRel = null
      } else {
        const Rl = this.relAt(e.offsetX, e.offsetY)
        this.sel.clear()
        this.selRel = Rl
        lastTap = { t: 0, id: '' }
      }
      this.hooks.change()
      this.redraw()
      if (N && this.sel.size === 1) this.ensureVisible(N)
    })
    on(cv, 'pointercancel', (e) => {
      pts.delete(e.pointerId)
      clearTimeout(lpT)
      if (pts.size < 2) pinch = null
      drag = null
      cv.classList.remove('grabbing')
    })
    on(cv, 'pointerleave', () => {
      this.hover = this.hoverRel = null
      this.pop.style.display = 'none'
      this.redraw()
    })
    on(cv, 'wheel', (e) => {
      e.preventDefault()
      this.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015))
    }, { passive: false })
    on(cv, 'contextmenu', (e) => {
      e.preventDefault()
      if (ptrType !== 'mouse' || performance.now() - lpAt < 900) return
      this.pop.style.display = 'none'
      const N = this.nodeAt(e.offsetX, e.offsetY)
      const Rl = N ? null : this.relAt(e.offsetX, e.offsetY)
      if (N && !this.sel.has(N.id)) {
        this.sel = new Set([N.id])
        this.selRel = null
        this.hooks.change()
        this.redraw()
      }
      this.openMenu(e.clientX, e.clientY, N, Rl)
    })
    on(this.menu, 'click', (e) => {
      if (performance.now() - lpUp < 350) return
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-i]')
      if (!b) return
      const it = this.items[+b.dataset.i!]
      this.closeMenu()
      if (it !== '-') it[1]()
    })
    on(document, 'pointerdown', (e) => {
      if (this.menu.style.display === 'block' && !this.menu.contains(e.target as Node)) this.closeMenu()
    })
    on(document, 'keydown', (e) => {
      if (!this.hooks.isActive()) return
      const typing = (e.target as HTMLElement).matches?.('input,textarea,select,[contenteditable]')
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault()
        this.undo()
        return
      }
      if (e.key === 'Escape') {
        this.closeMenu()
        if (this.sel.size || this.selRel) this.select(null)
        return
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && this.sel.size) this.dismiss([...this.sel])
    })
    const mq = matchMedia('(prefers-color-scheme: light)')
    const c = () => this.readColors()
    mq.addEventListener?.('change', c)
    this.off.push(() => mq.removeEventListener?.('change', c))
  }

  /* ---------- hover card ---------- */
  avatar(N: GNode, s = 40) {
    const c = `var(--${this.nst(N).color})`
    const fav = N.labels[0] === 'Website' || N.labels[0] === 'Source' ? this.favOf(String(N.props.host)) : ''
    if (fav) return `<img class="av ring" style="--s:${s}px;--c:${c}" src="${fav}" alt="">`
    return `<span class="av" style="--s:${s}px;--c:${c}" aria-hidden="true">${esc((Array.from(caption(N))[0] || '?').toUpperCase())}</span>`
  }
  private meta(N: GNode) {
    const p = N.props
    if (N.c) return `${p.code} · ${p.level}`
    if (N.k) return `${p.concepts} concepts`
    if (N.labels[0] === 'Source') return `${p.host} · cited by ${p.cited}`
    return `${p.pages} cited pages`
  }
  private hoverCard(N: GNode) {
    return `<div class="r">${this.avatar(N, 38)}<div style="min-width:0"><b>${esc(caption(N))}</b><span class="m">${esc(N.labels.join(' · '))}</span><div class="m">${esc(this.meta(N))} · ${this.model.adj.get(N.id)!.length} relationships</div></div></div>`
  }
  private relCard(r: GRel) {
    const A = this.model.nodes.get(r.a)!
    const B = this.model.nodes.get(r.b)!
    return `<b class="mono">:${esc(r.type)}</b><span class="m">${esc(caption(A))} → ${esc(caption(B))}</span>`
  }

  /* ---------- context menus: node · relationship · empty scene ---------- */
  private items: Item[] = []
  private openMenu(x: number, y: number, N: GNode | null, Rl: GRel | null, touch = false) {
    const items: Item[] = []
    if (N) {
      const multi = this.sel.size > 1 && this.sel.has(N.id)
      const ids = multi ? [...this.sel] : [N.id]
      items.push(['Expand', () => ids.forEach((id) => this.expand(id)), 'Double-click', this.expanded.has(N.id) && !multi])
      items.push(['Collapse', () => ids.forEach((id) => this.collapse(id)), '', !ids.some((id) => this.expanded.has(id))])
      items.push(['Select related nodes', () => this.selectRelated(N.id), '', multi])
      items.push([N.fx != null ? 'Unpin' : 'Pin', () => this.pinToggle(N.id), '', multi])
      items.push(['Focus', () => this.focusOn(N), '', false])
      if (this.hooks.pathFrom) items.push(['Shortest path from here', () => this.hooks.pathFrom!(N.id), '', multi])
      if (this.hooks.open && (N.c || N.k)) items.push([N.c ? 'Read this concept' : 'Read this chapter', () => this.hooks.open!(N), '', multi])
      items.push('-')
      items.push([multi ? `Dismiss ${ids.length} nodes` : 'Dismiss', () => this.dismiss(ids), 'Delete', false])
    } else if (Rl) {
      items.push([`Select :${Rl.type}`, () => this.selectRel(Rl), '', false])
      items.push(['Dismiss start node', () => this.dismiss([Rl.a]), '', false])
    } else {
      items.push(['Fit to screen', () => this.fit(), '', false])
      items.push(['Dismiss single nodes', () => this.dismissSingles(), '', false])
      items.push(['Unpin all', () => this.unpinAll(), '', !this.simNodes.some((n) => n.fx != null)])
      items.push(['Undo', () => this.undo(), 'Ctrl+Z', !this.hist.length])
      items.push('-')
      items.push(['Clear scene', () => this.clear(), '', !this.ids.size])
    }
    const m = this.menu
    m.innerHTML = items
      .map((it, i) =>
        it === '-'
          ? '<hr>'
          : `<button type="button" role="menuitem" data-i="${i}"${it[3] ? ' disabled' : ''}><span>${esc(it[0])}</span>${it[2] ? `<kbd>${esc(it[2])}</kbd>` : ''}</button>`,
      )
      .join('')
    this.items = items
    m.classList.toggle('touch', touch)
    m.style.display = 'block'
    const w = m.offsetWidth
    const h = m.offsetHeight
    if (touch) {
      const top = 64
      let L = Math.max(8, Math.min(x - w / 2, innerWidth - w - 8))
      let T: number
      let ox: string = x - L + 'px'
      let oy = '50%'
      if (y - h - 28 >= top) {
        T = y - h - 28
        oy = '100%'
      } else if (y + 28 + h <= innerHeight - 8) {
        T = y + 28
        oy = '0'
      } else {
        // never under the finger
        L = x + 28 + w <= innerWidth - 8 ? x + 28 : Math.max(8, x - 28 - w)
        T = Math.max(top, Math.min(y - h / 2, innerHeight - h - 8))
        ox = L > x ? '0' : '100%'
        oy = y - T + 'px'
      }
      m.style.transformOrigin = `${ox} ${oy}`
      m.style.left = L + 'px'
      m.style.top = T + 'px'
      return
    }
    m.style.left = Math.min(x, innerWidth - w - 8) + 'px'
    m.style.top = Math.min(y, innerHeight - h - 8) + 'px'
    m.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus({ preventScroll: true })
  }
  closeMenu() {
    this.menu.style.display = 'none'
  }
  hidePop() {
    this.hover = this.hoverRel = null
    this.pop.style.display = 'none'
  }

  /* ---------- for tests: what is on the canvas and where ---------- */
  get nodes() {
    return this.simNodes.map((N) => ({ id: N.id, label: caption(N), labels: N.labels, x: N.x, y: N.y, fixed: N.fx != null }))
  }
  get cam() {
    return { z: this.V.k }
  }
  get settled() {
    return this.sim.alpha() < this.sim.alphaMin()
  }

  destroy() {
    this.sim.stop()
    cancelAnimationFrame(this.raf)
    for (const f of this.off) f()
    this.probe.remove()
  }
}

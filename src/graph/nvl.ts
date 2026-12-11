import { NVL, type ForceDirectedOptions, type Node, type Relationship } from '@neo4j-nvl/base'
import { HoverInteraction, KeyboardInteraction } from '@neo4j-nvl/interaction-handlers'
import { loadFavicons } from '../data/load'
import type { Atlas, Category, Concept } from '../data/types'
import { Camera } from '../motion/spring'
import type { ApiGraph, ApiNode, ApiRel, NodeLabel, RelType } from './neo4j'
import type { AtlasGraph, GraphHooks, Target } from './types'

/**
 * The graph as Neo4j returns it, drawn by NVL (Neo4j Visualization Library).
 * NVL owns layout (GPU force-directed with category clustering), rendering, hover and keyboard focus.
 * The camera is the app's spring camera, and one pointer layer handles click, double-click, drag-to-pin,
 * pan with fling, wheel and pinch zoom for mouse, pen and touch alike (NVL's own handlers are mouse only).
 */

interface Colors {
  k: string[]
  src: string
  site: string
  rel: string
  faint: string
  ink3: string
  focus: string
  dim: string
  dimInk: string
}

type Ptr = { id: number; x: number; y: number }
type Gesture =
  | { kind: 'pan'; x0: number; y0: number; cx: number; cy: number; moved: boolean; t0: number; hit?: string; trail: { x: number; y: number; t: number }[] }
  | { kind: 'node'; id: string; dx: number; dy: number; moved: boolean; x0: number; y0: number; t0: number }
  | { kind: 'pinch'; d0: number; z0: number; wx: number; wy: number }

const SIZE: Record<NodeLabel, (n: ApiNode) => number> = {
  Category: () => 34,
  Concept: (n) => 11 + Math.min(9, n.degree * 0.45),
  Source: (n) => 5 + Math.min(4, (n.p.cited ?? 1) - 1) * 1.2,
  Website: (n) => 8 + Math.min(12, Math.sqrt(n.p.pages ?? 1) * 2.4),
}
const short = (s: string, n = 34) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

export class NvlGraph implements AtlasGraph {
  readonly kind = 'neo4j'
  readonly cam: Camera
  private nvl: NVL
  private hover: HoverInteraction
  private keys: KeyboardInteraction
  private byId = new Map<string, ApiNode>()
  private rels: (ApiRel & { id: string })[]
  private adj = new Map<string, Set<string>>()
  private onGraphN = new Set<string>()
  private onGraphR = new Set<string>()
  private hidden = new Set<number>()
  private show: Record<'Source' | 'Website', boolean> = { Source: true, Website: true }
  private relOn: Record<RelType, boolean> = { PART_OF: true, RELATED_TO: true, CITES: true, HOSTED_ON: true }
  private labels = false
  private sel: string | null = null
  private pinned = new Set<string>()
  private favs: Record<string, string> = {}
  private C!: Colors
  private probe: HTMLElement
  private pulseOf: { id: string; label: string; timer: number } | null = null
  private ptrs = new Map<number, Ptr>()
  private g: Gesture | null = null
  private lastTap = { t: 0, id: '' }
  private settling = 0
  private touched = false
  private off: (() => void)[] = []
  private layer: HTMLDivElement
  private clustered = true
  private clusterOpts: ForceDirectedOptions
  private spans = new Map<string, HTMLSpanElement>()
  private widths = new Map<string, number>()
  private measure = document.createElement('canvas').getContext('2d')
  private loop = 0
  private idle = 0

  constructor(
    private box: HTMLElement,
    private data: Atlas,
    api: ApiGraph,
    private hooks: GraphHooks,
    minimap?: HTMLElement | null,
  ) {
    for (const n of api.nodes) this.byId.set(n.id, n)
    this.rels = api.rels.filter((r) => this.byId.has(r.a) && this.byId.has(r.b)).map((r, i) => ({ ...r, id: 'r' + i }))
    for (const r of this.rels) {
      if (!this.adj.has(r.a)) this.adj.set(r.a, new Set())
      if (!this.adj.has(r.b)) this.adj.set(r.b, new Set())
      this.adj.get(r.a)!.add(r.b)
      this.adj.get(r.b)!.add(r.a)
    }
    this.probe = document.createElement('i')
    this.probe.hidden = true
    box.append(this.probe)
    this.readColors(false)

    this.cam = new Camera(() => {
      this.nvl?.setZoomAndPan(this.cam.z * this.dpr, this.cam.x, this.cam.y)
      this.hooks.onZoom(this.cam.z)
      this.kick()
    })
    this.cam.min = 0.015
    this.cam.max = 6

    // a source page sits with the community of the first concept that cites it; websites float between
    const home = new Map<string, number>()
    for (const r of this.rels) if (r.t === 'CITES' && !home.has(r.b)) home.set(r.b, this.byId.get(r.a)!.p.ci ?? 0)
    const clusterBy = (id: string) => {
      const n = this.byId.get(id)
      if (!n) return undefined
      return n.label === 'Concept' || n.label === 'Category' ? n.p.ci : n.label === 'Source' ? home.get(id) : undefined
    }
    this.clusterOpts = { clustering: { clusterBy, drawOutline: true, drawHalo: true, crossClusterRelationshipMultiplier: 0.15 } }
    const { nodes, rels } = this.desired()
    // headless test browsers have no GPU, and some devices lack WebGL2: CPU layout and no minimap there
    const gl = !navigator.webdriver && !!document.createElement('canvas').getContext('webgl2')
    if (!gl) minimap?.setAttribute('data-off', '')
    this.nvl = new NVL(box, nodes, rels, {
      layout: 'forceDirected',
      layoutOptions: this.clusterOpts,
      // node labels are our own layer (drawLabels), so the faster WebGL renderer loses nothing
      renderer: gl ? 'webgl' : 'canvas',
      disableWebGL: !gl,
      disableTelemetry: true,
      disableAria: true,
      minZoom: this.cam.min * this.dpr,
      maxZoom: this.cam.max * this.dpr,
      maxFps: 60,
      minimapContainer: gl ? (minimap ?? undefined) : undefined,
      styling: { disabledItemColor: this.C.dim, disabledItemFontColor: this.C.dimInk, selectedBorderColor: this.C.focus, dropShadowColor: 'rgba(0,0,0,.28)' },
      logging: { level: 'silent' },
    }, {
      onLayoutDone: () => this.settled(),
      onError: (e) => console.warn('NVL', e.message),
    })
    for (const n of nodes) this.onGraphN.add(n.id)
    for (const r of rels) this.onGraphR.add(r.id)
    // follow the layout while it unfolds until someone touches the camera
    this.settling = window.setInterval(() => (this.touched ? this.stopFollow() : this.fit(false)), 300)
    setTimeout(() => this.fit(true), 0)

    this.hover = new HoverInteraction(this.nvl, { drawShadowOnHover: true })
    this.hover.updateCallback('onHover', (el: unknown, _hits: unknown, e: unknown) => {
      if (this.g) return
      const ev = e as MouseEvent
      const n = el && 'from' in (el as object) ? null : (el as Node | undefined)
      this.hooks.onHover(n ? this.target(n.id) : null, ev.clientX, ev.clientY)
      box.classList.toggle('onnode', !!n)
    })
    this.keys = new KeyboardInteraction(this.nvl, { canvasOutlineColor: this.C.focus })
    this.keys.updateCallback('onNodeFocus', (n: unknown) => {
      const id = (n as Node).id
      const p = this.screenOf(id)
      if (p) this.hooks.onHover(this.target(id), p[0], p[1])
    })
    this.keys.updateCallback('onKeyDown', (e: unknown, el: unknown) => {
      const ev = e as KeyboardEvent
      const n = el as Node | undefined
      if (ev.key === 'Enter' && n && !('from' in n)) this.open(n.id)
      // the same zoom keys as the canvas engine
      else if (ev.key === '+' || ev.key === '=') this.zoomBy(1.35)
      else if (ev.key === '-') this.zoomBy(1 / 1.35)
      else if (ev.key === '0') this.fit()
    })

    this.layer = document.createElement('div')
    this.layer.className = 'nvl-labels'
    this.layer.setAttribute('aria-hidden', 'true')
    box.after(this.layer)
    this.bindPointer()
    this.kick()
    loadFavicons().then((f) => {
      this.favs = f
      this.restyle()
    })
  }

  /* ---------- model ---------- */

  private target(id: string): Target | null {
    const n = this.byId.get(id)
    if (!n) return null
    if (n.label === 'Category') return { hub: true, k: this.data.cats[n.p.ci ?? -1] }
    if (n.label === 'Concept') return { hub: false, c: this.data.bySlug.get(id) }
    if (n.label === 'Source') return { hub: false, src: { url: n.p.url ?? '', title: n.p.title ?? '', host: n.p.host ?? '', web: !!n.p.web } }
    return { hub: false, site: n.p.host }
  }
  private labelOf(n: ApiNode) {
    return n.p.name ?? n.p.title ?? n.p.host ?? n.id
  }
  idOf(t: Concept | Category) {
    return 'items' in t ? 'k:' + t.slug : t.slug
  }
  /** Node key for a source URL or a host, so panes can select them. */
  idFor(kind: 'source' | 'site', key: string) {
    for (const n of this.byId.values()) {
      if (kind === 'source' && n.label === 'Source' && n.p.url === key) return n.id
      if (kind === 'site' && n.label === 'Website' && n.p.host === key) return n.id
    }
    return null
  }

  private visible() {
    const v = new Set<string>()
    for (const n of this.byId.values())
      if ((n.label === 'Category' || n.label === 'Concept') && !this.hidden.has(n.p.ci ?? -1)) v.add(n.id)
    if (this.show.Source) {
      for (const r of this.rels) if (r.t === 'CITES' && v.has(r.a)) v.add(r.b)
      if (this.show.Website) for (const r of this.rels) if (r.t === 'HOSTED_ON' && v.has(r.a)) v.add(r.b)
    }
    return v
  }

  private near(): Set<string> | null {
    if (!this.sel) return null
    return new Set([this.sel, ...(this.adj.get(this.sel) ?? [])])
  }

  private nodeOf(n: ApiNode, near: Set<string> | null): Node {
    const C = this.C
    const base = { id: n.id, size: SIZE[n.label](n), selected: n.id === this.sel, disabled: !!near && !near.has(n.id), pinned: this.pinned.has(n.id) }
    switch (n.label) {
      case 'Category':
        return { ...base, color: C.k[n.p.ci ?? 0] }
      case 'Concept':
        return { ...base, color: C.k[n.p.ci ?? 0] }
      case 'Source':
        return { ...base, color: C.src }
      default: {
        const fav = this.favs[n.p.host ?? ''] || this.favs[(n.p.host ?? '').split('.').slice(-2).join('.')]
        return { ...base, color: C.site, ...(fav && { icon: fav }) }
      }
    }
  }
  private relOf(r: ApiRel & { id: string }): Relationship {
    const C = this.C
    const on = !!this.sel && (r.a === this.sel || r.b === this.sel)
    const a = this.byId.get(r.a)!
    const color =
      r.t === 'PART_OF' ? C.k[a.p.ci ?? 0] : r.t === 'RELATED_TO' ? C.rel : r.t === 'CITES' ? C.faint : C.faint
    return {
      id: r.id,
      from: r.a,
      to: r.b,
      type: r.t,
      color: on ? C.focus : color,
      width: on ? 2.2 : r.t === 'RELATED_TO' ? 1.4 : 1,
      caption: on ? r.t : '',
      disabled: !!this.sel && !on,
    }
  }
  private desired() {
    const v = this.visible()
    const near = this.near()
    const nodes = [...v].map((id) => this.nodeOf(this.byId.get(id)!, near))
    const rels = this.rels.filter((r) => this.relOn[r.t] && v.has(r.a) && v.has(r.b)).map((r) => this.relOf(r))
    return { nodes, rels }
  }

  /** Bring NVL in line with the filters: remove what is gone, add what is new, restyle the rest. */
  private sync() {
    const { nodes, rels } = this.desired()
    const wantN = new Set(nodes.map((n) => n.id))
    const wantR = new Set(rels.map((r) => r.id))
    const goneR = [...this.onGraphR].filter((id) => !wantR.has(id))
    const goneN = [...this.onGraphN].filter((id) => !wantN.has(id))
    if (goneR.length) this.nvl.removeRelationshipsWithIds(goneR)
    if (goneN.length) this.nvl.removeNodesWithIds(goneN)
    this.nvl.addAndUpdateElementsInGraph(nodes, rels)
    this.onGraphN = wantN
    this.onGraphR = wantR
    this.kick()
  }
  private restyle() {
    const { nodes, rels } = this.desired()
    this.nvl.updateElementsInGraph(
      nodes.filter((n) => this.onGraphN.has(n.id)),
      rels.filter((r) => this.onGraphR.has(r.id)),
    )
    this.kick()
  }

  /* ---------- labels: one DOM layer under the nodes, greedy collision avoidance by priority ---------- */

  /** run the label loop until the camera, the layout and the pointer are all still */
  private kick() {
    this.idle = 0
    if (!this.loop) this.loop = requestAnimationFrame(this.frameLabels)
  }
  private frameLabels = () => {
    this.loop = 0
    if (!this.hooks.isActive()) return
    this.drawLabels()
    const moving = this.cam.running || !!this.g || this.nvl.isLayoutMoving()
    this.idle = moving ? 0 : this.idle + 1
    if (this.idle < 3) this.loop = requestAnimationFrame(this.frameLabels)
  }
  private textWidth(text: string, font: string) {
    const k = font + text
    let w = this.widths.get(k)
    if (w === undefined && this.measure) {
      this.measure.font = font
      w = this.measure.measureText(text).width
      this.widths.set(k, w)
    }
    return w ?? text.length * 7
  }
  private drawLabels() {
    const { W, H } = this
    const v = this.view()
    const z = v.z
    const near = this.near()
    const pts = this.positions()
    type L = { id: string; text: string; x: number; y: number; up: number; side: number; w: number; pri: number; cls: string; dim: boolean }
    const cand: L[] = []
    const font = getComputedStyle(this.layer).fontFamily || 'sans-serif'
    for (const p of pts) {
      const n = this.byId.get(p.id)!
      const r = (p.size ?? SIZE[n.label](n)) * z
      const sx = (p.x - v.x) * z + W / 2
      const sy = (p.y - v.y) * z + H / 2
      if (sx < -200 || sx > W + 200 || sy < -40 || sy > H + 40) continue
      const focus = !!near?.has(p.id)
      let pri: number
      let text: string
      let cls: string
      let size = 11.5
      if (n.label === 'Category') {
        pri = 1e6
        text = n.p.name ?? ''
        cls = 'h'
        size = 13
      } else if (n.label === 'Concept') {
        if (!focus && !this.labels && r < 3.2) continue
        pri = 1e4 + n.degree
        text = n.p.name ?? ''
        cls = 'c'
      } else if (n.label === 'Website') {
        if (!focus && !this.labels && z < 0.55) continue
        pri = 5e3 + (n.p.pages ?? 0)
        text = n.p.host ?? ''
        cls = 'w'
        size = 10.5
      } else {
        if (!focus && !(this.labels && z > 0.5) && z < 1.3) continue
        pri = 1e3 + (n.p.cited ?? 0)
        text = short(n.p.title ?? '', 40)
        cls = 's'
        size = 10.5
      }
      if (focus) pri += 1e7
      const w = this.textWidth(text, `${cls === 'h' ? 700 : 600} ${size}px ${font}`)
      cand.push({ id: p.id, text, x: sx, y: sy + r + 3, up: sy - r - 18, side: r + 6, w, pri, cls, dim: !!near && !focus })
    }
    cand.sort((a, b) => b.pri - a.pri)
    const placed: [number, number, number, number][] = []
    const keep = new Set<string>()
    for (const c of cand) {
      // under the node, or above it when that spot is taken; community names also try either side
      const fits = (x: number, y: number) => {
        const box: [number, number, number, number] = [x - c.w / 2 - 3, y, x + c.w / 2 + 3, y + 15]
        return placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]) ? null : box
      }
      const mid = (c.y + c.up) / 2
      const box =
        fits(c.x, c.y) ??
        fits(c.x, c.up) ??
        (c.cls === 'h' ? (fits(c.x + c.side + c.w / 2, mid) ?? fits(c.x - c.side - c.w / 2, mid)) : null)
      if (!box) continue
      c.x = (box[0] + box[2]) / 2
      c.y = box[1]
      placed.push(box)
      keep.add(c.id)
      let el = this.spans.get(c.id)
      if (!el) {
        el = document.createElement('span')
        this.spans.set(c.id, el)
        this.layer.append(el)
      }
      if (el.textContent !== c.text) el.textContent = c.text
      const cls = c.cls + (c.dim ? ' d' : '')
      if (el.className !== cls) el.className = cls
      el.style.transform = `translate(${(c.x - c.w / 2).toFixed(1)}px,${c.y.toFixed(1)}px)`
      if (placed.length > 260) break
    }
    for (const [id, el] of this.spans)
      if (!keep.has(id)) {
        el.remove()
        this.spans.delete(id)
      }
  }

  /* ---------- camera ---------- */

  private get W() {
    return this.box.clientWidth
  }
  private get H() {
    return this.box.clientHeight
  }
  /**
   * NVL's zoom is in device pixels: on a 2x screen, zoom 1 draws at half the CSS scale. The camera works
   * in CSS pixels like the rest of the app and converts at this boundary.
   */
  private dpr = window.devicePixelRatio || 1
  /** what NVL is showing (it can clamp the camera we hand it), so hits and labels match the pixels */
  private view() {
    const p = this.nvl.getPan()
    return { x: p.x, y: p.y, z: this.nvl.getScale() / this.dpr }
  }
  toS = (x: number, y: number): [number, number] => {
    const r = this.box.getBoundingClientRect()
    const v = this.view()
    return [(x - v.x) * v.z + this.W / 2 + r.left, (y - v.y) * v.z + this.H / 2 + r.top]
  }
  toW = (cx: number, cy: number): [number, number] => {
    const r = this.box.getBoundingClientRect()
    const v = this.view()
    return [(cx - r.left - this.W / 2) / v.z + v.x, (cy - r.top - this.H / 2) / v.z + v.y]
  }
  private screenOf(id: string) {
    const p = this.nvl.getPositionById(id) as (Node & { x?: number; y?: number }) | undefined
    return p && p.x !== undefined && p.y !== undefined ? this.toS(p.x, p.y) : null
  }
  private positions(ids?: Set<string>) {
    return (this.nvl.getNodePositions() as (Node & { x: number; y: number })[]).filter(
      (p) => this.onGraphN.has(p.id) && (!ids || ids.has(p.id)) && Number.isFinite(p.x),
    )
  }
  private bounds(ids?: Set<string>) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9
    for (const p of this.positions(ids)) {
      const r = p.size ?? SIZE[this.byId.get(p.id)!.label](this.byId.get(p.id)!)
      a = Math.min(a, p.x - r)
      b = Math.min(b, p.y - r)
      c = Math.max(c, p.x + r)
      d = Math.max(d, p.y + r)
    }
    return a > c ? null : ([a, b, c, d] as const)
  }
  private safeArea() {
    const { W, H } = this
    const wide = W > 860
    const cover = this.hooks.covers()
    let L = 0, T = 60 + 24, R = 0, B = 80
    if (wide && cover.intro) L = Math.min(470, W * 0.4)
    if (cover.pane && wide) R = 440
    if (!wide) {
      const sh = H < 520
      T = sh ? 112 : 128
      B = Math.max(sh ? 72 : 92, (cover.sheet ?? 0) + 12)
    }
    return { L, T, R, B }
  }
  /** zoom so `ids` fit the uncovered area, centred on their box or on one node (`on`) */
  private frame(ids: Set<string> | undefined, zoom: (z: number) => number, now?: boolean, on?: string) {
    const bb = this.bounds(ids)
    if (!bb) return
    const [a, b, c, d] = bb
    const s = this.safeArea()
    const aw = Math.max(200, this.W - s.L - s.R - 40)
    const ah = Math.max(200, this.H - s.T - s.B - 40)
    const z = zoom(Math.min(aw / Math.max(1, c - a), ah / Math.max(1, d - b)))
    const p = on ? this.positions(new Set([on]))[0] : undefined
    const [cx, cy] = p ? [p.x, p.y] : [(a + c) / 2, (b + d) / 2]
    this.cam.to(cx - (s.L - s.R) / 2 / z, cy - (s.T - s.B) / 2 / z, z, now)
  }
  fit(now?: boolean) {
    this.frame(undefined, (z) => Math.min(z, 1.6), now)
  }
  focus(target: Concept | string, zoomIn: boolean | 'pan') {
    const id = typeof target === 'string' ? target : target.slug
    const near = new Set([id, ...[...(this.adj.get(id) ?? [])].filter((x) => this.onGraphN.has(x))])
    this.frame(near, (z) => {
      z = Math.min(z, 2.6)
      if (zoomIn === 'pan') return Math.min(z, Math.exp(this.cam.tz))
      return zoomIn ? Math.max(z, 0.9) : z
    }, undefined, id)
  }
  flyTo(c: Concept) {
    if (this.hidden.has(c.ci)) this.hooks.onReveal?.(c.ci)
    this.stopFollow()
    this.select(c)
    // a revealed community is added on the next frame: focus once it is on the graph
    requestAnimationFrame(() => this.focus(c, true))
    if (this.pulseOf) {
      clearTimeout(this.pulseOf.timer)
      this.nvl.updateElementsInGraph([{ id: this.pulseOf.id, activated: false }], [])
    }
    this.nvl.updateElementsInGraph([{ id: c.slug, activated: true }], [])
    const timer = window.setTimeout(() => {
      if (this.onGraphN.has(c.slug)) this.nvl.updateElementsInGraph([{ id: c.slug, activated: false }], [])
      this.pulseOf = null
    }, 2400)
    this.pulseOf = { id: c.slug, label: c.name, timer }
  }
  get pulsing() {
    return this.pulseOf?.label ?? null
  }
  zoomBy(f: number) {
    this.stopFollow()
    this.cam.to(this.cam.tx, this.cam.ty, Math.exp(this.cam.tz) * f)
  }
  private stopFollow() {
    this.touched = true
    clearInterval(this.settling)
  }
  private settled() {
    if (!this.touched) this.fit(false)
    this.stopFollow()
    this.box.dataset.settled = ''
  }

  /* ---------- state from React ---------- */

  select(target: Concept | Category | null) {
    this.selectId(target ? this.idOf(target) : null)
  }
  selectId(id: string | null) {
    if (id && !this.byId.has(id)) id = null
    if (id === this.sel) return
    this.sel = id
    this.restyle()
  }
  setHidden(hidden: Set<number>) {
    this.hidden = new Set(hidden)
    this.sync()
  }
  setLabels(on: boolean) {
    this.labels = on
    this.restyle()
  }
  setRelationships(partOf: boolean, related: boolean) {
    this.relOn.PART_OF = partOf
    this.relOn.RELATED_TO = related
    this.sync()
  }
  setRelType(t: RelType, on: boolean) {
    this.relOn[t] = on
    this.sync()
  }
  setNodeLabel(l: 'Source' | 'Website', on: boolean) {
    this.show[l] = on
    this.sync()
  }
  relayout() {
    const ids = [...this.pinned]
    this.pinned.clear()
    if (ids.length) this.nvl.unPinNode(ids)
    if (!this.clustered) {
      this.clustered = true
      this.nvl.setLayoutOptions(this.clusterOpts)
    }
    this.nvl.setNodePositions(this.positions(), true)
    this.restyle()
  }
  readColors(apply = true) {
    const col = (v: string) => {
      this.probe.style.color = `var(${v})`
      return getComputedStyle(this.probe).color
    }
    const alpha = (c: string, a: number) => {
      const m = c.match(/\d+(\.\d+)?/g) ?? ['0', '0', '0']
      return `rgba(${m[0]},${m[1]},${m[2]},${a})`
    }
    const ink3 = col('--ink3')
    this.C = {
      k: this.data.cats.map((_, i) => col(`--k${i + 1}`)),
      src: col('--ink2'),
      site: col('--ink'),
      rel: col('--edge-rel'),
      faint: alpha(ink3, 0.42),
      ink3,
      focus: col('--focus'),
      dim: alpha(ink3, 0.22),
      dimInk: alpha(ink3, 0.6),
    }
    if (apply) this.restyle()
  }
  resize() {
    this.cam.to(this.cam.x, this.cam.y, this.cam.z, true)
  }
  /** nodes with world positions, for tests (same shape as the canvas engine) */
  get nodes() {
    return this.positions().map((p) => {
      const n = this.byId.get(p.id)!
      return { id: p.id, label: this.labelOf(n), kind: n.label, x: p.x, y: p.y, fixed: this.pinned.has(p.id) }
    })
  }
  get counts() {
    return { nodes: this.onGraphN.size, rels: this.onGraphR.size }
  }

  /* ---------- pointer: click, double-click, drag-to-pin, pan, fling, pinch, wheel ---------- */

  private hit(e: MouseEvent): string | undefined {
    const { nvlTargets } = this.nvl.getHits(e, ['node'], { hitNodeMarginWidth: e instanceof PointerEvent && e.pointerType === 'touch' ? 10 : 2 })
    return nvlTargets.nodes[0]?.data.id
  }
  private open(id: string | undefined) {
    const t = id ? this.target(id) : null
    if (!t) {
      this.hooks.onBackground()
      return
    }
    if (t.hub) this.hooks.onHub(t)
    else if (t.c) this.hooks.onConcept(t)
    else if (t.src) this.hooks.onSource?.(t)
    else if (t.site) this.hooks.onSite?.(t)
  }

  private bindPointer() {
    const box = this.box
    const on = <K extends keyof HTMLElementEventMap>(t: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      box.addEventListener(t, f as EventListener, o)
      this.off.push(() => box.removeEventListener(t, f as EventListener, o))
    }

    on('pointerdown', (e) => {
      if (e.button > 0) return
      this.stopFollow()
      this.cam.hold()
      box.setPointerCapture?.(e.pointerId)
      this.ptrs.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY })
      if (this.ptrs.size === 2) {
        const [p, q] = [...this.ptrs.values()]
        const [wx, wy] = this.toW((p.x + q.x) / 2, (p.y + q.y) / 2)
        this.endNodeDrag()
        this.g = { kind: 'pinch', d0: Math.hypot(p.x - q.x, p.y - q.y) || 1, z0: this.cam.z, wx, wy }
        return
      }
      if (this.ptrs.size > 2) return
      const id = this.hit(e)
      if (id) {
        const pos = this.nvl.getPositionById(id) as Node & { x: number; y: number }
        const [wx, wy] = this.toW(e.clientX, e.clientY)
        this.g = { kind: 'node', id, dx: pos.x - wx, dy: pos.y - wy, moved: false, x0: e.clientX, y0: e.clientY, t0: e.timeStamp }
      } else {
        this.g = { kind: 'pan', x0: e.clientX, y0: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false, t0: e.timeStamp, trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] }
      }
    })

    on('pointermove', (e) => {
      const p = this.ptrs.get(e.pointerId)
      if (!p || !this.g) return
      p.x = e.clientX
      p.y = e.clientY
      this.kick()
      const g = this.g
      if (g.kind === 'pinch') {
        const [a, b] = [...this.ptrs.values()]
        if (!b) return
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        const z = Math.max(this.cam.min, Math.min(this.cam.max, (g.z0 * d) / g.d0))
        const mx = (a.x + b.x) / 2
        const my = (a.y + b.y) / 2
        const r = box.getBoundingClientRect()
        this.cam.to(g.wx - (mx - r.left - this.W / 2) / z, g.wy - (my - r.top - this.H / 2) / z, z, true)
        return
      }
      const dist = Math.hypot(e.clientX - (g.kind === 'pan' ? g.x0 : g.x0), e.clientY - (g.kind === 'pan' ? g.y0 : g.y0))
      if (!g.moved && dist < (e.pointerType === 'touch' ? 8 : 4)) return
      if (!g.moved) {
        g.moved = true
        this.hooks.onHover(null, 0, 0)
        box.classList.add('grabbing')
        // NVL's cluster forces move pinned nodes too, so the first pin hands the layout to plain forces
        if (g.kind === 'node' && this.clustered) {
          this.clustered = false
          this.nvl.setLayoutOptions({})
        }
      }
      if (g.kind === 'node') {
        const [wx, wy] = this.toW(e.clientX, e.clientY)
        // pinned while it is held (as NVL's own drag does), so the forces do not pull it from the pointer
        // without reheating the layout: only the held node moves (60 fps at 4x CPU throttle on a phone)
        this.nvl.setNodePositions([{ id: g.id, x: wx + g.dx, y: wy + g.dy, pinned: true }], false)
      } else {
        this.cam.to(g.cx - (e.clientX - g.x0) / this.cam.z, g.cy - (e.clientY - g.y0) / this.cam.z, this.cam.z, true)
        g.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
        while (g.trail.length > 2 && e.timeStamp - g.trail[0].t > 90) g.trail.shift()
      }
    })

    const up = (e: PointerEvent) => {
      if (!this.ptrs.delete(e.pointerId)) return
      const g = this.g
      box.classList.remove('grabbing')
      if (!g) return
      if (g.kind === 'pinch') {
        // the finger left on the glass continues as a pan
        const rest = [...this.ptrs.values()][0]
        this.g = rest ? { kind: 'pan', x0: rest.x, y0: rest.y, cx: this.cam.x, cy: this.cam.y, moved: true, t0: e.timeStamp, trail: [] } : null
        return
      }
      if (this.ptrs.size) return
      this.g = null
      if (e.type === 'pointercancel') return
      if (g.kind === 'node') {
        if (g.moved) {
          this.pinned.add(g.id)
          this.restyle()
          return
        }
        this.tap(g.id, e)
        return
      }
      if (g.moved) {
        const a = g.trail[0]
        const b = g.trail[g.trail.length - 1]
        const dt = a && b ? (b.t - a.t) / 1000 : 0
        if (a && b && dt > 0.01 && e.timeStamp - b.t < 80) this.cam.fling(-(b.x - a.x) / dt / this.cam.z, -(b.y - a.y) / dt / this.cam.z)
        return
      }
      this.tap(undefined, e)
    }
    on('pointerup', up)
    on('pointercancel', up)
    on('lostpointercapture', (e) => up(e))

    on(
      'wheel',
      (e) => {
        e.preventDefault()
        this.stopFollow()
        const k = e.deltaMode === 1 ? 0.05 : 0.0018
        const z = Math.max(this.cam.min, Math.min(this.cam.max, this.cam.z * Math.exp(-e.deltaY * k * (e.ctrlKey ? 4 : 1))))
        const [wx, wy] = this.toW(e.clientX, e.clientY)
        const r = box.getBoundingClientRect()
        this.cam.to(wx - (e.clientX - r.left - this.W / 2) / z, wy - (e.clientY - r.top - this.H / 2) / z, z, true)
      },
      { passive: false },
    )
    on('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && !this.g) {
        this.hooks.onHover(null, 0, 0)
        box.classList.remove('onnode')
      }
    })
  }

  private endNodeDrag() {
    const g = this.g
    if (g?.kind === 'node' && g.moved) this.pinned.add(g.id)
  }

  /** click or tap; a second one on the same node within 320 ms focuses it (double-click) */
  private tap(id: string | undefined, e: PointerEvent) {
    const dbl = e.timeStamp - this.lastTap.t < 320 && this.lastTap.id === (id ?? '')
    this.lastTap = { t: dbl ? 0 : e.timeStamp, id: id ?? '' }
    if (dbl && id) {
      this.focus(id, true)
      return
    }
    if (dbl && !id) {
      this.fit()
      return
    }
    this.open(id)
  }

  destroy() {
    cancelAnimationFrame(this.loop)
    this.layer.remove()
    clearInterval(this.settling)
    if (this.pulseOf) clearTimeout(this.pulseOf.timer)
    this.cam.hold()
    for (const f of this.off) f()
    this.hover.destroy()
    this.keys.destroy()
    this.nvl.destroy()
    this.probe.remove()
  }
}

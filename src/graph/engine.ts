import type { Atlas, Category, Concept } from '../data/types'
import { Camera, still } from '../motion/spring'

/**
 * Force graph on canvas, typed port of v1's hand-written simulation.
 * Forces: many-body repulsion (O(n²), 253 nodes), link springs, collision and gravity.
 * The engine owns canvas, physics, camera and pointer gestures; React owns everything around it.
 */
export interface GNode {
  hub: boolean
  ci: number
  label: string
  r: number
  x: number
  y: number
  vx: number
  vy: number
  /** many-body strength */
  s: number
  nb: Set<GNode>
  fixed?: boolean
  k?: Category
  c?: Concept
}

interface GLink {
  a: GNode
  b: GNode
  /** "m" PART_OF (member of community), "r" RELATED_TO */
  t: 'm' | 'r'
  len: number
  st: number
  bias: number
}

export interface GraphHooks {
  /** draw only while the graph view is showing */
  isActive(): boolean
  /** areas covered by floating UI, used to fit and focus */
  covers(): { intro: boolean; pane: boolean; /** px of a phone sheet over the bottom */ sheet?: number }
  onConcept(n: GNode): void
  onHub(n: GNode): void
  onBackground(): void
  onHover(n: GNode | null, clientX: number, clientY: number): void
  onZoom(z: number): void
  /** a hidden community has to be shown again (search picked one of its concepts) */
  onReveal?(ci: number): void
}

interface Colors {
  bg: string
  ink: string
  ink2: string
  ink3: string
  rel: string
  focus: string
  k: string[]
  t: string[]
  on: string[]
  dark: boolean
}

const rgba = (c: string, a: number) => {
  const m = c.match(/\d+(\.\d+)?/g) ?? ['0', '0', '0']
  return `rgba(${m[0]},${m[1]},${m[2]},${a})`
}

export class GraphEngine {
  readonly nodes: GNode[] = []
  readonly links: GLink[] = []
  readonly cam: Camera
  private ctx: CanvasRenderingContext2D
  private W = 0
  private H = 0
  private dpr = 1
  private drawQ = 0
  private alpha = 1
  private simFrame = 0
  private hidden = new Set<number>()
  private C: Colors | null = null
  private hover: GNode | null = null
  private sel: GNode | null = null
  private allLabels = false
  /** search-to-node: a ring that pulses out of the picked node */
  private pulseOf: { n: GNode; t0: number; timer?: number } | null = null
  private showM = true
  private showR = true
  private fitted = false
  private ro: ResizeObserver
  private off: (() => void)[] = []
  private probe: HTMLSpanElement
  private font = 'system-ui'
  private mono = 'monospace'

  constructor(
    private cv: HTMLCanvasElement,
    atlas: Atlas,
    private hooks: GraphHooks,
  ) {
    this.ctx = cv.getContext('2d')!
    this.cam = new Camera(() => {
      this.dirty()
      this.hooks.onZoom(this.cam.z)
    })
    this.cam.min = 0.1
    this.cam.max = 5
    this.build(atlas)
    for (let i = 0; i < 320; i++) this.tick()
    this.alpha = 0

    this.probe = document.createElement('span')
    this.probe.style.cssText = 'position:absolute;visibility:hidden'
    document.body.append(this.probe)
    this.readColors()
    this.bindPointer()

    this.ro = new ResizeObserver(() => {
      this.resize()
      if (!this.fitted && this.W) {
        this.fitted = true
        this.fit(true)
      }
    })
    this.ro.observe(cv)
  }

  /* ---------- model ---------- */

  private build(atlas: Atlas) {
    const { cats, concepts, relPairs } = atlas
    const nodeOf = new Map<Concept, GNode>()
    cats.forEach((k, i) => {
      const a = (i / cats.length) * Math.PI * 2 - Math.PI / 2
      const R = 520
      this.nodes.push({
        hub: true, k, ci: i, label: k.name, r: 44 + k.items.length * 0.55,
        x: Math.cos(a) * R, y: Math.sin(a) * R, vx: 0, vy: 0, s: -1400, nb: new Set(),
      })
    })
    for (const c of concepts) {
      const h = this.nodes[c.ci]
      const a = Math.random() * Math.PI * 2
      const d = 60 + Math.random() * 110
      const r = c.level === 'F' ? 11 : c.level === 'C' ? 10 : 9
      const n: GNode = {
        hub: false, c, ci: c.ci, label: c.name, r: r + Math.min(5, c.rel.length * 0.7),
        x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, vx: 0, vy: 0, s: -150, nb: new Set(),
      }
      nodeOf.set(c, n)
      this.nodes.push(n)
      this.links.push({ a: h, b: n, t: 'm', len: h.r + 80, st: 0.09, bias: 0 })
      h.nb.add(n)
      n.nb.add(h)
    }
    for (const [ca, cb] of relPairs) {
      const a = nodeOf.get(ca)!
      const b = nodeOf.get(cb)!
      const same = ca.ci === cb.ci
      this.links.push({ a, b, t: 'r', len: same ? 90 : 240, st: same ? 0.05 : 0.012, bias: 0 })
      a.nb.add(b)
      b.nb.add(a)
    }
    const deg = new Map<GNode, number>()
    for (const l of this.links) {
      deg.set(l.a, (deg.get(l.a) || 0) + 1)
      deg.set(l.b, (deg.get(l.b) || 0) + 1)
    }
    for (const l of this.links) {
      const da = deg.get(l.a)!
      const db = deg.get(l.b)!
      l.bias = da / (da + db)
    }
  }

  nodeFor(c: Concept | Category): GNode | undefined {
    return 'items' in c ? this.nodes.find((n) => n.hub && n.k === c) : this.nodes.find((n) => n.c === c)
  }

  private vis = (n: GNode) => !this.hidden.has(n.ci)

  /* ---------- physics ---------- */

  private tick() {
    const { nodes, links, alpha } = this
    const N = nodes.length
    for (let i = 0; i < N; i++) {
      const a = nodes[i]
      if (!this.vis(a)) continue
      for (let j = i + 1; j < N; j++) {
        const b = nodes[j]
        if (!this.vis(b)) continue
        let dx = b.x - a.x
        let dy = b.y - a.y
        let d2 = dx * dx + dy * dy
        if (d2 > 1e6) continue
        if (d2 < 1) {
          dx = Math.random() - 0.5
          dy = Math.random() - 0.5
          d2 = 1
        }
        const fa = (b.s * alpha) / d2
        const fb = (a.s * alpha) / d2
        a.vx += dx * fa
        a.vy += dy * fa
        b.vx -= dx * fb
        b.vy -= dy * fb
        const rr = a.r + b.r + (a.hub || b.hub ? 14 : 5)
        if (d2 < rr * rr) {
          const d = Math.sqrt(d2)
          const o = ((rr - d) / d) * 0.5
          const ox = dx * o
          const oy = dy * o
          if (!a.fixed) {
            a.x -= ox
            a.y -= oy
          }
          if (!b.fixed) {
            b.x += ox
            b.y += oy
          }
        }
      }
    }
    for (const l of links) {
      if (!this.vis(l.a) || !this.vis(l.b)) continue
      let x = l.b.x + l.b.vx - l.a.x - l.a.vx
      let y = l.b.y + l.b.vy - l.a.y - l.a.vy
      let d = Math.sqrt(x * x + y * y) || 1
      d = ((d - l.len) / d) * alpha * l.st
      x *= d
      y *= d
      l.b.vx -= x * l.bias
      l.b.vy -= y * l.bias
      l.a.vx += x * (1 - l.bias)
      l.a.vy += y * (1 - l.bias)
    }
    for (const n of nodes) {
      if (n.fixed) {
        n.vx = n.vy = 0
        continue
      }
      const g = n.hub ? 0.02 : 0.004
      n.vx -= n.x * g * alpha
      n.vy -= n.y * g * alpha
      n.vx *= 0.6
      n.vy *= 0.6
      n.x += n.vx
      n.y += n.vy
    }
    this.alpha += (0 - this.alpha) * 0.0228
  }

  reheat(a = 0.35) {
    this.alpha = Math.max(this.alpha, a)
    if (still()) {
      for (let i = 0; i < 120; i++) this.tick()
      this.alpha = 0
      this.dirty()
      return
    }
    if (!this.simFrame) this.simFrame = requestAnimationFrame(this.simLoop)
  }
  private simLoop = () => {
    this.simFrame = 0
    this.tick()
    this.dirty()
    if (this.alpha > 0.004) this.simFrame = requestAnimationFrame(this.simLoop)
    else this.alpha = 0
  }

  /* ---------- camera ---------- */

  toS = (x: number, y: number): [number, number] => [
    (x - this.cam.x) * this.cam.z + this.W / 2,
    (y - this.cam.y) * this.cam.z + this.H / 2,
  ]
  toW = (sx: number, sy: number): [number, number] => [
    (sx - this.W / 2) / this.cam.z + this.cam.x,
    (sy - this.H / 2) / this.cam.z + this.cam.y,
  ]
  get size(): [number, number] {
    return [this.W, this.H]
  }

  private bounds(list: GNode[]) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9
    for (const n of list) {
      a = Math.min(a, n.x - n.r)
      b = Math.min(b, n.y - n.r)
      c = Math.max(c, n.x + n.r)
      d = Math.max(d, n.y + n.r)
    }
    return [a, b, c, d] as const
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
  fit(now?: boolean) {
    const list = this.nodes.filter(this.vis)
    if (!list.length) return
    const [a, b, c, d] = this.bounds(list)
    const s = this.safeArea()
    const aw = Math.max(200, this.W - s.L - s.R - 40)
    const ah = Math.max(200, this.H - s.T - s.B - 40)
    const z = Math.min(aw / (c - a), ah / (d - b), 1.4)
    const cx = (a + c) / 2 - (s.L - s.R) / 2 / z
    const cy = (b + d) / 2 - (s.T - s.B) / 2 / z
    this.cam.to(cx, cy, z, now)
  }
  /** zoomIn: true zooms to at least 0.75, "pan" keeps the current zoom or zooms out to fit */
  focus(target: GNode | Concept, zoomIn: boolean | 'pan') {
    const n = 'hub' in target ? target : this.nodeFor(target)
    if (!n) return
    const list = [n, ...n.nb].filter(this.vis)
    const [a, b, cc, d] = this.bounds(list)
    const s = this.safeArea()
    const aw = Math.max(200, this.W - s.L - s.R - 60)
    const ah = Math.max(200, this.H - s.T - s.B - 60)
    let z = Math.min(aw / (cc - a), ah / (d - b), 2.2)
    if (zoomIn === 'pan') z = Math.min(z, Math.exp(this.cam.tz))
    else if (zoomIn) z = Math.max(z, 0.75)
    this.cam.to(n.x - (s.L - s.R) / 2 / z, n.y - (s.T - s.B) / 2 / z, z)
  }
  /**
   * Search-to-node flight: the camera springs to the node on `gentle` and a pulse ring marks it.
   * A concept in a hidden community brings that community back first.
   */
  flyTo(c: Concept) {
    const n = this.nodeFor(c)
    if (!n) return
    if (this.hidden.has(n.ci)) this.hooks.onReveal?.(n.ci)
    this.select(n)
    this.focus(n, true)
    this.pulseOf = { n, t0: performance.now() }
    this.dirty()
  }
  /** label of the node that is pulsing, for tests */
  get pulsing() {
    return this.pulseOf?.n.label ?? null
  }
  zoomBy(f: number) {
    const z = Math.exp(this.cam.tz)
    this.cam.to(this.cam.tx, this.cam.ty, Math.max(this.cam.min, Math.min(this.cam.max, z * f)))
  }

  /* ---------- state from React ---------- */

  select(target: GNode | Concept | Category | null) {
    this.sel = !target ? null : 'hub' in target ? target : this.nodeFor(target) ?? null
    this.dirty()
  }
  setHidden(hidden: Set<number>) {
    this.hidden = new Set(hidden)
    if (this.sel && this.hidden.has(this.sel.ci)) this.sel = null
    this.reheat(0.3)
    this.dirty()
  }
  setLabels(on: boolean) {
    this.allLabels = on
    this.dirty()
  }
  setRelationships(partOf: boolean, related: boolean) {
    this.showM = partOf
    this.showR = related
    this.dirty()
  }
  relayout() {
    this.nodes.forEach((n) => (n.fixed = false))
    this.reheat(0.6)
    setTimeout(() => this.fit(), still() ? 0 : 700)
  }

  /* ---------- colours from tokens ---------- */

  private col(v: string) {
    this.probe.style.color = `var(${v})`
    return getComputedStyle(this.probe).color
  }
  readColors() {
    const root = document.documentElement
    const k = this.nodes.filter((n) => n.hub).map((_, i) => this.col(`--k${i + 1}`))
    const C: Colors = {
      bg: this.col('--bg'), ink: this.col('--ink'), ink2: this.col('--ink2'), ink3: this.col('--ink3'),
      rel: this.col('--edge-rel'), focus: this.col('--focus'), k,
      t: k.map((_, i) => this.col(`--t${i + 1}`)),
      on: k.map((c) => {
        const m = (c.match(/\d+(\.\d+)?/g) ?? ['0', '0', '0']).map(Number)
        const L = (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255
        return L > 0.58 ? '#15161c' : '#ffffff'
      }),
      dark: root.dataset.theme !== 'light' && !(root.dataset.theme !== 'dark' && matchMedia('(prefers-color-scheme: light)').matches),
    }
    this.C = C
    this.font = getComputedStyle(document.body).fontFamily
    this.mono = getComputedStyle(root).getPropertyValue('--font-mono')
    this.dirty()
  }

  /* ---------- draw ---------- */

  dirty() {
    if (!this.drawQ) this.drawQ = requestAnimationFrame(this.draw)
  }
  private focusSet() {
    const f = this.sel || this.hover
    return f ? new Set([f, ...f.nb]) : null
  }
  private wrap(text: string, maxW: number) {
    const words = text.split(' ')
    const lines: string[] = []
    let cur = ''
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w
      if (this.ctx.measureText(t).width > maxW && cur) {
        lines.push(cur)
        cur = w
      } else cur = t
    }
    if (cur) lines.push(cur)
    return lines
  }
  private draw = () => {
    this.drawQ = 0
    const C = this.C
    if (!this.hooks.isActive() || !C) return
    const { ctx, W, H, cam, dpr, links, nodes, showM, showR } = this
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const z = cam.z
    const F = this.focusSet()
    const act = this.sel || this.hover
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.scale(z, z)
    ctx.translate(-cam.x, -cam.y)
    // links
    ctx.lineCap = 'round'
    for (const l of links) {
      if (!this.vis(l.a) || !this.vis(l.b)) continue
      if ((l.t === 'm' && !showM) || (l.t === 'r' && !showR)) continue
      const on = !!F && (l.a === act || l.b === act)
      const faded = !!F && !on
      ctx.beginPath()
      ctx.moveTo(l.a.x, l.a.y)
      ctx.lineTo(l.b.x, l.b.y)
      if (l.t === 'm') {
        ctx.setLineDash([])
        ctx.strokeStyle = rgba(C.k[l.b.ci], faded ? 0.06 : on ? 0.95 : 0.32)
        ctx.lineWidth = (on ? 2.2 : 1.1) / Math.sqrt(z)
      } else {
        ctx.setLineDash([(5 / z) * 1.2, (5 / z) * 1.2])
        ctx.strokeStyle = on ? rgba(C.focus, 0.95) : faded ? rgba(C.rel, 0.06) : C.rel
        ctx.lineWidth = (on ? 1.8 : 1) / Math.sqrt(z)
      }
      ctx.stroke()
    }
    ctx.setLineDash([])
    // relationship captions on the selected node's edges (Neo4j style)
    if (act && !act.hub && z > 0.45) {
      ctx.font = `600 ${10 / z}px ${this.mono}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const l of links) {
        if (!(l.a === act || l.b === act) || !this.vis(l.a) || !this.vis(l.b)) continue
        if ((l.t === 'm' && !showM) || (l.t === 'r' && !showR)) continue
        const mx = (l.a.x + l.b.x) / 2
        const my = (l.a.y + l.b.y) / 2
        let ang = Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x)
        if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI
        const txt = l.t === 'm' ? 'PART_OF' : 'RELATED_TO'
        ctx.save()
        ctx.translate(mx, my)
        ctx.rotate(ang)
        const w = ctx.measureText(txt).width + 8 / z
        ctx.fillStyle = C.bg
        ctx.fillRect(-w / 2, -7 / z, w, 14 / z)
        ctx.fillStyle = l.t === 'm' ? C.t[l.b.ci] : C.ink2
        ctx.fillText(txt, 0, 0.5 / z)
        ctx.restore()
      }
    }
    // nodes
    for (const n of nodes) {
      if (!this.vis(n)) continue
      const faded = !!F && !F.has(n)
      ctx.globalAlpha = faded ? 0.16 : 1
      const R = Math.max(n.r, (n.hub ? 15 : 3.4) / z)
      if (n === this.sel || n === this.hover) {
        ctx.beginPath()
        ctx.arc(n.x, n.y, R + (n === this.sel ? 8 : 6) / z, 0, Math.PI * 2)
        ctx.fillStyle = rgba(C.k[n.ci], n === this.sel ? 0.38 : 0.24)
        ctx.fill()
      }
      ctx.beginPath()
      ctx.arc(n.x, n.y, R, 0, Math.PI * 2)
      ctx.fillStyle = C.k[n.ci]
      ctx.fill()
      ctx.lineWidth = (n.hub ? 2.4 : 1.4) / Math.sqrt(z)
      ctx.strokeStyle = n.fixed ? C.ink : rgba(C.dark ? 'rgb(0,0,0)' : 'rgb(20,24,40)', C.dark ? 0.55 : 0.28)
      ctx.stroke()
      if (n.hub && n.k && n.r * z < 34) {
        const fs = 12.5 / z
        ctx.font = `700 ${fs}px ${this.font}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        const ty = n.y + R + 5 / z
        ctx.lineJoin = 'round'
        ctx.lineWidth = 4 / z
        ctx.strokeStyle = C.bg
        ctx.strokeText(n.label, n.x, ty)
        ctx.fillStyle = C.t[n.ci]
        ctx.fillText(n.label, n.x, ty)
        ctx.font = `600 ${10.5 / z}px ${this.font}`
        ctx.fillStyle = C.ink3
        const sub = n.k.items.length + ' concepts'
        ctx.strokeText(sub, n.x, ty + fs * 1.15)
        ctx.fillText(sub, n.x, ty + fs * 1.15)
      } else if (n.hub && n.k) {
        const fs = Math.max(11, Math.min(15, n.r * 0.36))
        ctx.font = `700 ${fs}px ${this.font}`
        ctx.fillStyle = C.on[n.ci]
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const ls = this.wrap(n.label, n.r * 1.6)
        ls.forEach((t, i) => ctx.fillText(t, n.x, n.y + (i - (ls.length - 1) / 2) * fs * 1.1))
        ctx.font = `600 ${fs * 0.72}px ${this.font}`
        ctx.globalAlpha = (faded ? 0.16 : 1) * 0.85
        ctx.fillText(String(n.k.items.length), n.x, n.y + (ls.length / 2 + 0.55) * fs * 1.1)
      }
      ctx.globalAlpha = 1
    }
    // pulse ring after a search pick: two rings grow out of the node and fade (one still ring under reduced motion)
    const pu = this.pulseOf
    if (pu) {
      const dur = still() ? 1600 : 1400
      const t = (performance.now() - pu.t0) / dur
      if (t >= 1 || !this.vis(pu.n)) this.pulseOf = null
      else {
        const R = Math.max(pu.n.r, 3.4 / z)
        for (const off of still() ? [0] : [0, 0.32]) {
          const u = still() ? 0.35 : (t + off) % 1
          ctx.beginPath()
          ctx.arc(pu.n.x, pu.n.y, R + (4 + 30 * u) / z, 0, Math.PI * 2)
          ctx.lineWidth = 2.4 / z
          ctx.strokeStyle = rgba(C.k[pu.n.ci], (still() ? 0.9 : 0.85) * (1 - u) * Math.min(1, (1 - t) * 4))
          ctx.stroke()
        }
        // reduced motion draws one still ring and clears it once, instead of a frame loop
        if (!still()) this.dirty()
        else pu.timer ??= window.setTimeout(() => this.dirty(), dur * (1 - t) + 16)
      }
    }
    // concept captions with collision avoidance
    const showAll = this.allLabels || z >= 1
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    const fsS = Math.min(15, Math.max(11.5, 11.5 + (z - 1) * 2.2))
    const fs = fsS / z
    ctx.font = `500 ${fs}px ${this.font}`
    ctx.lineJoin = 'round'
    const cand: GNode[] = []
    for (const n of nodes) {
      if (n.hub || !this.vis(n)) continue
      const inF = !!F && F.has(n)
      if (!(showAll || inF || (z > 0.55 && n.r >= 14))) continue
      if (F && !inF && !showAll) continue
      cand.push(n)
    }
    const inF = (n: GNode) => (F && F.has(n) ? 1 : 0)
    cand.sort((a, b) => +(b === act) - +(a === act) || inF(b) - inF(a) || b.r - a.r)
    const boxes: number[][] = []
    const vw = W / z
    const vh = H / z
    const x0 = cam.x - vw / 2
    const y0 = cam.y - vh / 2
    for (const n of cand) {
      if (n.x < x0 - 200 / z || n.x > x0 + vw + 200 / z || n.y < y0 - 60 / z || n.y > y0 + vh + 60 / z) continue
      const y = n.y + Math.max(n.r, 3.4 / z) + 3 / z
      const w = ctx.measureText(n.label).width
      const bx = [n.x - w / 2 - 2 / z, y, n.x + w / 2 + 2 / z, y + fs * 1.2]
      if (n !== act && boxes.some((b) => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) continue
      boxes.push(bx)
      const faded = !!F && !F.has(n)
      ctx.globalAlpha = faded ? 0.18 : 1
      ctx.lineWidth = 3.6 / z
      ctx.strokeStyle = C.bg
      ctx.strokeText(n.label, n.x, y)
      ctx.fillStyle = n === act ? C.ink : C.ink2
      ctx.fillText(n.label, n.x, y)
    }
    ctx.globalAlpha = 1
    ctx.restore()
  }

  resize() {
    const r = this.cv.getBoundingClientRect()
    if (!r.width) return
    this.dpr = Math.min(2, devicePixelRatio || 1)
    this.W = r.width
    this.H = r.height
    this.cv.width = Math.round(this.W * this.dpr)
    this.cv.height = Math.round(this.H * this.dpr)
    this.dirty()
  }

  /* ---------- pointer: hover, tap, double tap, drag-to-pin, pan with fling, pinch, wheel ---------- */

  private hit(sx: number, sy: number) {
    const [wx, wy] = this.toW(sx, sy)
    let best: GNode | null = null
    let bd = 1e9
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i]
      if (!this.vis(n)) continue
      const d = Math.hypot(n.x - wx, n.y - wy)
      const lim = n.r + Math.max(3, 8 / this.cam.z)
      if (d < lim && d < bd) {
        best = n
        bd = d
      }
    }
    return best
  }

  private bindPointer() {
    const { cv, cam } = this
    const pts = new Map<number, [number, number]>()
    let mode: 'node' | 'pan' | 'pinch' | null = null
    let dragN: GNode | null = null
    let start: { x: number; y: number; t?: number; n?: GNode | null; cx?: number; cy?: number } = { x: 0, y: 0 }
    let moved = false
    let pinch: { d: number; z: number; mid: [number, number] } | null = null
    let panV = { vx: 0, vy: 0, t: 0, x: 0, y: 0 }
    let lastTap: { t: number; n: GNode | null | undefined } = { t: 0, n: null }
    const local = (e: PointerEvent | WheelEvent): [number, number] => {
      const r = cv.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const setHover = (n: GNode | null) => {
      if (n !== this.hover) {
        this.hover = n
        cv.classList.toggle('onnode', !!n)
        this.dirty()
      }
    }

    const down = (e: PointerEvent) => {
      cv.focus({ preventScroll: true })
      const [x, y] = local(e)
      pts.set(e.pointerId, [x, y])
      cv.setPointerCapture(e.pointerId)
      cam.hold()
      if (pts.size === 2) {
        const [[x1, y1], [x2, y2]] = [...pts.values()]
        pinch = { d: Math.hypot(x2 - x1, y2 - y1), z: cam.z, mid: this.toW((x1 + x2) / 2, (y1 + y2) / 2) }
        mode = 'pinch'
        if (dragN) {
          dragN.fixed = false
          dragN = null
        }
        return
      }
      const n = this.hit(x, y)
      start = { x, y, t: performance.now(), n }
      moved = false
      if (n) {
        mode = 'node'
        dragN = n
      } else {
        mode = 'pan'
        start.cx = cam.x
        start.cy = cam.y
        panV = { vx: 0, vy: 0, t: performance.now(), x, y }
      }
      if (e.pointerType !== 'mouse') {
        this.hover = n
        this.hooks.onHover(n, e.clientX, e.clientY)
        this.dirty()
      }
    }
    const move = (e: PointerEvent) => {
      const [x, y] = local(e)
      if (!pts.has(e.pointerId)) {
        if (e.pointerType !== 'mouse') return
        const n = this.hit(x, y)
        setHover(n)
        this.hooks.onHover(n, e.clientX, e.clientY)
        return
      }
      pts.set(e.pointerId, [x, y])
      if (mode === 'pinch' && pinch && pts.size >= 2) {
        const [[x1, y1], [x2, y2]] = [...pts.values()]
        const d = Math.hypot(x2 - x1, y2 - y1)
        const z = Math.max(cam.min, Math.min(cam.max, (pinch.z * d) / pinch.d))
        const mx = (x1 + x2) / 2
        const my = (y1 + y2) / 2
        cam.to(pinch.mid[0] - (mx - this.W / 2) / z, pinch.mid[1] - (my - this.H / 2) / z, z, true)
        return
      }
      const th = e.pointerType === 'mouse' ? 4 : 8
      if (!moved && Math.hypot(x - start.x, y - start.y) < th) return
      moved = true
      this.hooks.onHover(null, 0, 0)
      if (mode === 'node' && dragN) {
        const [wx, wy] = this.toW(x, y)
        dragN.fixed = true
        dragN.x = wx
        dragN.y = wy
        dragN.vx = dragN.vy = 0
        cv.classList.add('grabbing')
        this.reheat(0.25)
        this.dirty()
      } else if (mode === 'pan') {
        cv.classList.add('grabbing')
        const now = performance.now()
        const dt = Math.max(1, now - panV.t)
        panV.vx = 0.6 * panV.vx + 0.4 * ((-(x - panV.x) / cam.z / dt) * 1000)
        panV.vy = 0.6 * panV.vy + 0.4 * ((-(y - panV.y) / cam.z / dt) * 1000)
        panV.t = now
        panV.x = x
        panV.y = y
        cam.to(start.cx! - (x - start.x) / cam.z, start.cy! - (y - start.y) / cam.z, cam.z, true)
      }
    }
    const up = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return
      pts.delete(e.pointerId)
      cv.classList.remove('grabbing')
      if (e.pointerType !== 'mouse') {
        this.hooks.onHover(null, 0, 0)
        this.hover = null
      }
      if (mode === 'pinch') {
        if (pts.size < 2) {
          mode = pts.size ? 'pan' : null
          if (pts.size) {
            const [x, y] = [...pts.values()][0]
            start = { x, y, cx: cam.x, cy: cam.y }
            moved = true
            panV = { vx: 0, vy: 0, t: performance.now(), x, y }
          }
        }
        return
      }
      if (mode === 'pan' && moved && performance.now() - panV.t < 90) cam.fling(panV.vx, panV.vy)
      if (!moved) {
        const n = start.n
        const now = performance.now()
        const dbl = now - lastTap.t < 330 && lastTap.n === n
        lastTap = { t: now, n }
        if (dbl) {
          if (n) this.focus(n, !n.hub)
          else this.fit()
        } else if (n) {
          if (n.hub) {
            this.hooks.onHub(n)
            this.select(n)
            this.focus(n, false)
          } else {
            this.hooks.onConcept(n)
            requestAnimationFrame(() => this.focus(n, 'pan'))
          }
        } else {
          this.select(null)
          this.hooks.onBackground()
          this.hooks.onHover(null, 0, 0)
        }
      }
      mode = null
      dragN = null
    }
    const leave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && !pts.size) {
        this.hover = null
        this.hooks.onHover(null, 0, 0)
        cv.classList.remove('onnode')
        this.dirty()
      }
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const [x, y] = local(e)
      const [wx, wy] = this.toW(x, y)
      const k = e.ctrlKey ? 0.012 : 0.0016
      const z = Math.max(cam.min, Math.min(cam.max, cam.z * Math.exp(-e.deltaY * k)))
      cam.hold()
      cam.to(wx - (x - this.W / 2) / z, wy - (y - this.H / 2) / z, z, true)
      this.hooks.onHover(null, 0, 0)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') this.zoomBy(1.3)
      else if (e.key === '-') this.zoomBy(1 / 1.3)
      else if (e.key === '0') this.fit()
      else return
      e.preventDefault()
    }
    cv.addEventListener('pointerdown', down)
    cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up)
    cv.addEventListener('pointercancel', up)
    cv.addEventListener('pointerleave', leave)
    cv.addEventListener('wheel', wheel, { passive: false })
    cv.addEventListener('keydown', key)
    this.off.push(() => {
      cv.removeEventListener('pointerdown', down)
      cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up)
      cv.removeEventListener('pointercancel', up)
      cv.removeEventListener('pointerleave', leave)
      cv.removeEventListener('wheel', wheel)
      cv.removeEventListener('keydown', key)
    })
  }

  destroy() {
    this.ro.disconnect()
    this.cam.hold()
    cancelAnimationFrame(this.simFrame)
    cancelAnimationFrame(this.drawQ)
    this.probe.remove()
    this.off.forEach((f) => f())
  }
}

/** Shared handle so the inspector, reader and navigator can drive the graph. */
export const graphRef: { current: GraphEngine | null } = { current: null }

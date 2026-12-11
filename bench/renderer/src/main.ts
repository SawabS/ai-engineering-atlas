import Graph from 'graphology'
import Sigma from 'sigma'
import '../../../src/styles/tokens.css'
import { buildAtlas } from '../../../src/data/model'
import type { RawCategory, RawConcept } from '../../../src/data/types'
import cats from '../../../data/categories.json'
import concepts from '../../../data/concepts_final.json'
import SimWorker from './worker?worker'

/**
 * Throwaway prototype for docs/GRAPH_RENDERER_EVAL.md: the same 253 nodes and links as the app,
 * physics in a Web Worker (d3-force), drawing in WebGL (Sigma.js). Implements what the benchmark
 * exercises (drag-to-pin, pinch, pan with fling, wheel) plus hover, tap and double tap, to judge parity.
 */
const atlas = buildAtlas(cats as unknown as RawCategory[], concepts as unknown as RawConcept[])
const css = getComputedStyle(document.documentElement)
const probe = document.createElement('span')
document.body.append(probe)
const col = (v: string) => {
  probe.style.color = `var(${v})`
  return getComputedStyle(probe).color
}
void css

const graph = new Graph()
type Spec = { hub: boolean; r: number; s: number; x: number; y: number }
const specs: Spec[] = []
const ids: string[] = []
atlas.cats.forEach((k, i) => {
  const a = (i / atlas.cats.length) * Math.PI * 2 - Math.PI / 2
  const r = 44 + k.items.length * 0.55
  specs.push({ hub: true, r, s: -1400, x: Math.cos(a) * 520, y: Math.sin(a) * 520 })
  ids.push('k' + i)
  graph.addNode('k' + i, { label: k.name, size: r / 2.2, color: col(`--k${i + 1}`), x: 0, y: 0, forceLabel: true })
})
const links: { source: number; target: number; len: number; st: number }[] = []
for (const c of atlas.concepts) {
  const h = specs[c.ci]
  const a = Math.random() * Math.PI * 2
  const d = 60 + Math.random() * 110
  const r = (c.level === 'F' ? 11 : c.level === 'C' ? 10 : 9) + Math.min(5, c.rel.length * 0.7)
  const idx = specs.length
  specs.push({ hub: false, r, s: -150, x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d })
  ids.push(c.slug)
  graph.addNode(c.slug, { label: c.name, size: r / 2.2, color: col(`--k${c.ci + 1}`), x: 0, y: 0 })
  links.push({ source: c.ci, target: idx, len: h.r + 80, st: 0.09 })
  graph.addEdge('k' + c.ci, c.slug, { color: col(`--k${c.ci + 1}`).replace('rgb(', 'rgba(').replace(')', ',0.32)'), size: 0.8 })
}
const at = new Map(atlas.concepts.map((c) => [c, atlas.cats.length + c.i]))
for (const [a, b] of atlas.relPairs) {
  const same = a.ci === b.ci
  links.push({ source: at.get(a)!, target: at.get(b)!, len: same ? 90 : 240, st: same ? 0.05 : 0.012 })
  graph.addEdge(a.slug, b.slug, { color: col('--edge-rel'), size: 0.6 })
}

const stage = document.getElementById('stage')!
let ready = false
let sigma: Sigma | null = null
const worker = new SimWorker()
worker.onmessage = (e: MessageEvent) => {
  const buf: Float32Array = e.data.buf
  // y flipped: Sigma's graph space is y-up
  graph.updateEachNodeAttributes((node, attr) => {
    const i = idx.get(node)!
    attr.x = buf[i * 2]
    attr.y = -buf[i * 2 + 1]
    return attr
  }, { attributes: ['x', 'y'] })
  if (!sigma) start()
}
const idx = new Map(ids.map((id, i) => [id, i]))
worker.postMessage({ type: 'init', nodes: specs.map((s) => ({ ...s })), links })

function start() {
  const ink2 = col('--ink2')
  const s = new Sigma(graph, stage, {
    labelColor: { color: ink2 },
    labelFont: 'IBM Plex Sans, system-ui, sans-serif',
    labelSize: 12,
    labelDensity: 0.9,
    labelGridCellSize: 90,
    labelRenderedSizeThreshold: 6,
    zIndex: true,
    minCameraRatio: 0.2,
    maxCameraRatio: 10,
    // the camera keeps its inertia (fling) and pinch; nothing is hidden while moving, for a fair comparison
    hideEdgesOnMove: false,
    hideLabelsOnMove: false,
  })
  sigma = s
  let hover: string | null = null
  let drag: string | null = null
  s.setSetting('nodeReducer', (n, d) => {
    if (!hover) return d
    const on = n === hover || graph.areNeighbors(n, hover)
    return on ? { ...d, zIndex: 1, highlighted: n === hover } : { ...d, color: d.color, label: '', zIndex: 0 }
  })
  s.on('enterNode', ({ node }) => ((hover = node), s.refresh({ skipIndexation: true })))
  s.on('leaveNode', () => ((hover = null), s.refresh({ skipIndexation: true })))
  s.on('downNode', ({ node }) => {
    drag = node
    s.getCamera().disable()
  })
  const moveTo = (x: number, y: number) => {
    if (!drag) return
    const p = s.viewportToGraph({ x, y })
    worker.postMessage({ type: 'drag', i: idx.get(drag), x: p.x, y: -p.y })
  }
  s.getMouseCaptor().on('mousemovebody', (e) => {
    if (!drag) return
    moveTo(e.x, e.y)
    e.preventSigmaDefault()
    e.original.preventDefault()
  })
  s.getTouchCaptor().on('touchmove', (e) => {
    if (!drag || e.touches.length !== 1) return
    moveTo(e.touches[0].x, e.touches[0].y)
    e.preventSigmaDefault()
  })
  const up = () => {
    if (!drag) return
    drag = null
    worker.postMessage({ type: 'release' })
    s.getCamera().enable()
  }
  s.getMouseCaptor().on('mouseup', up)
  s.getTouchCaptor().on('touchup', up)
  s.on('doubleClickNode', ({ node, event }) => {
    event.preventSigmaDefault()
    const d = s.getNodeDisplayData(node)!
    s.getCamera().animate({ x: d.x, y: d.y, ratio: 0.35 }, { duration: 500 })
  })
  ready = true
}

/** Same adapter the benchmark installs on the app (bench/measure.mjs). */
;(window as unknown as { __bench: unknown }).__bench = {
  ready: () => ready,
  nodes: () =>
    ids.map((id, i) => {
      const a = graph.getNodeAttributes(id)
      const v = sigma!.graphToViewport({ x: a.x, y: a.y })
      return { label: a.label as string, x: v.x, y: v.y, r: specs[i].r, hub: specs[i].hub }
    }),
  cam: () => {
    const c = sigma!.getCamera().getState()
    return [c.x, c.y, c.ratio]
  },
}

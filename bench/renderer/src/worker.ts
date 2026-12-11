/// <reference lib="webworker" />
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force'

/**
 * The same forces and constants as src/graph/engine.ts, expressed in d3-force:
 * many-body strength -1400 (hub) / -150 (concept) up to 1000 px, link springs with degree bias,
 * collision at r + 7 (hub) / r + 2.5, gravity 0.02 (hub) / 0.004, velocity decay 0.4, alpha decay 0.0228.
 */
interface N extends SimulationNodeDatum { hub: boolean; r: number; s: number }
interface L { source: number; target: number; len: number; st: number }

let sim: ReturnType<typeof forceSimulation<N>> | null = null
let nodes: N[] = []
let timer = 0

const post = () => {
  const buf = new Float32Array(nodes.length * 2)
  nodes.forEach((n, i) => {
    buf[i * 2] = n.x!
    buf[i * 2 + 1] = n.y!
  })
  ;(self as unknown as Worker).postMessage({ type: 'pos', buf }, [buf.buffer])
}
const loop = () => {
  timer = 0
  if (!sim) return
  sim.tick()
  post()
  if (sim.alpha() > 0.004 || sim.alphaTarget() > 0) timer = setTimeout(loop, 16) as unknown as number
}
const kick = () => {
  if (!timer) timer = setTimeout(loop, 0) as unknown as number
}

self.onmessage = (e: MessageEvent) => {
  const m = e.data
  if (m.type === 'init') {
    nodes = m.nodes
    const links: L[] = m.links
    sim = forceSimulation<N>(nodes)
      .stop()
      .velocityDecay(0.4)
      .alphaDecay(0.0228)
      .force('charge', forceManyBody<N>().strength((n) => n.s).distanceMax(1000).theta(0.9))
      .force('link', forceLink<N, any>(links).distance((l) => l.len).strength((l) => l.st))
      .force('collide', forceCollide<N>((n) => n.r + (n.hub ? 7 : 2.5)))
      .force('x', forceX<N>(0).strength((n) => (n.hub ? 0.02 : 0.004)))
      .force('y', forceY<N>(0).strength((n) => (n.hub ? 0.02 : 0.004)))
    for (let i = 0; i < 320; i++) sim.tick()
    sim.alpha(0)
    post()
  } else if (m.type === 'drag' && sim) {
    const n = nodes[m.i]
    n.fx = m.x
    n.fy = m.y
    sim.alphaTarget(0.25)
    if (sim.alpha() < 0.25) sim.alpha(0.25)
    kick()
  } else if (m.type === 'release' && sim) {
    // drag-to-pin: the node keeps fx/fy
    sim.alphaTarget(0)
    kick()
  } else if (m.type === 'reheat' && sim) {
    sim.alpha(Math.max(sim.alpha(), m.a))
    kick()
  }
}

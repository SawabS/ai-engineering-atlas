// Renderer benchmark for docs/GRAPH_RENDERER_EVAL.md.
// Usage: node bench/measure.mjs <url> <label> [runs] [cpuRate]  (url of the app's #graph or the prototype page)
// Phone viewport 390x844 at DPR 3, touch, CPU throttled 4x via CDP, hardware GPU (Intel iGPU through ANGLE/GL).
// Each gesture is replayed with CDP touch events at about 60 Hz; frames are counted with requestAnimationFrame.
import { chromium } from './renderer/node_modules/@playwright/test/index.mjs'

const [url, label, runsArg, rateArg] = process.argv.slice(2)
const RATE = Number(rateArg ?? 4)
const RUNS = Number(runsArg ?? 3)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const FPS = () => {
  const s = { on: false, t: [] }
  const loop = (now) => {
    if (s.on) s.t.push(now)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  window.__fps = {
    start() { s.t = []; s.on = true },
    stop() {
      s.on = false
      const t = s.t, d = []
      for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1])
      d.sort((a, b) => a - b)
      const dur = t[t.length - 1] - t[0]
      return {
        fps: ((t.length - 1) / dur) * 1000,
        p95: d[Math.floor(d.length * 0.95)] ?? 0,
        worst: d[d.length - 1] ?? 0,
        // a frame that took longer than 1.5 vsyncs missed at least one
        janky: d.filter((x) => x > 25).length / Math.max(1, d.length),
      }
    },
  }
}

// adapter for the app: same shape as the prototype's window.__bench
const APP_ADAPTER = () => {
  if (window.__bench) return
  window.__bench = {
    ready: () => !!window.__atlas?.Graph && window.__atlas.Graph.size[0] > 0,
    nodes: () => window.__atlas.Graph.nodes.map((n) => {
      const [x, y] = window.__atlas.Graph.toS(n.x, n.y)
      const r = window.__atlas.Graph.cv.getBoundingClientRect()
      return { label: n.label, x: x + r.left, y: y + r.top, r: n.r * window.__atlas.Graph.cam.z, hub: n.hub }
    }),
    cam: () => [window.__atlas.Graph.cam.x, window.__atlas.Graph.cam.y, window.__atlas.Graph.cam.z],
  }
}

async function run(browser, i) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  const origin = new URL(url).origin
  await page.route('**/*', (r) => (r.request().url().startsWith(origin) ? r.continue() : r.abort()))
  await page.addInitScript(FPS)
  await page.goto(url)
  await page.evaluate(APP_ADAPTER)
  await page.waitForFunction(() => window.__bench?.ready())
  await sleep(1500)
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Performance.enable')
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE })
  const busy = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics')
    return metrics.find((m) => m.name === 'TaskDuration').value
  }
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) })
  const phase = async (name, fn) => {
    const b0 = await busy()
    const t0 = Date.now()
    await page.evaluate(() => window.__fps.start())
    await fn()
    const r = await page.evaluate(() => window.__fps.stop())
    r.mainBusy = ((await busy()) - b0) / ((Date.now() - t0) / 1000)
    return [name, r]
  }
  // pick targets that are on the canvas, away from floating UI
  const targets = await page.evaluate(() => {
    const ok = (x, y) => document.elementFromPoint(x, y)?.tagName === 'CANVAS'
    const ns = window.__bench.nodes()
    const mid = ns.filter((n) => !n.hub && n.y > 300 && n.y < 600 && n.x > 120 && n.x < 270 && ok(n.x, n.y))
    mid.sort((a, b) => Math.hypot(a.x - 195, a.y - 450) - Math.hypot(b.x - 195, b.y - 450))
    let empty = null
    for (let y = 300; y < 640 && !empty; y += 8)
      for (let x = 230; x < 370 && !empty; x += 8)
        if (ok(x, y) && ns.every((n) => Math.hypot(n.x - x, n.y - y) > n.r + 24)) empty = [x, y]
    return { node: mid[0], empty }
  })
  const out = {}
  // idle
  Object.assign(out, Object.fromEntries([await phase('idle', () => sleep(1500))]))
  // drag a concept node in a circle for 3 s
  const { node } = targets
  Object.assign(out, Object.fromEntries([await phase('drag', async () => {
    await touch('touchStart', [[node.x, node.y]])
    const t0 = Date.now()
    while (Date.now() - t0 < 3000) {
      const a = ((Date.now() - t0) / 1000) * Math.PI * 2 * 0.7
      await touch('touchMove', [[node.x + Math.sin(a) * 70, node.y - 70 + Math.cos(a) * 70]])
      await sleep(16)
    }
    await touch('touchEnd', [])
  })]))
  out.drag.target = node.label
  await sleep(3000)
  // pinch around the centre: fingers 80 px apart, out to 260 and back, twice in 3 s
  Object.assign(out, Object.fromEntries([await phase('pinch', async () => {
    const cx = 195, cy = 470
    const t0 = Date.now()
    let first = true
    while (Date.now() - t0 < 3000) {
      const d = 40 + 90 * (1 - Math.cos(((Date.now() - t0) / 1500) * Math.PI * 2)) / 2 * 1
      const pts = [[cx - d, cy], [cx + d, cy]]
      await touch(first ? 'touchStart' : 'touchMove', pts)
      first = false
      await sleep(16)
    }
    await touch('touchEnd', [])
  })]))
  await sleep(1500)
  // fling: a 220 px swipe in about 130 ms from an empty spot, then measure the glide for 1.5 s
  const e = targets.empty
  const cam0 = await page.evaluate(() => window.__bench.cam?.() ?? null)
  Object.assign(out, Object.fromEntries([await phase('fling', async () => {
    await touch('touchStart', [e])
    for (let k = 1; k <= 8; k++) {
      await touch('touchMove', [[e[0] - k * 27.5, e[1] - k * 6]])
      await sleep(16)
    }
    await touch('touchEnd', [])
    await sleep(1500)
  })]))
  out.fling.cam = [cam0, await page.evaluate(() => window.__bench.cam?.() ?? null)]
  out.empty = e
  await ctx.close()
  return out
}

const browser = await chromium.launch({ args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'] })
const gpu = await (async () => { const p = await browser.newPage(); const r = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL) }); await p.close(); return r })()
const runs = []
for (let i = 0; i < RUNS; i++) runs.push(await run(browser, i))
await browser.close()
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
const summary = {}
for (const ph of ['idle', 'drag', 'pinch', 'fling'])
  summary[ph] = Object.fromEntries(['fps', 'p95', 'worst', 'janky', 'mainBusy'].map((k) => [k, +med(runs.map((r) => r[ph][k])).toFixed(k === 'janky' || k === 'mainBusy' ? 3 : 1)]))
console.log(JSON.stringify({ label, gpu, rate: RATE, runs: RUNS, summary, detail: runs }, null, 1))

# Renderer evaluation (throwaway branch)

Prototype and measurements behind `docs/GRAPH_RENDERER_EVAL.md` on `main`. Not part of the app.

- `renderer/`: d3-force in a Web Worker plus Sigma.js (WebGL), same 253 nodes, links and force constants as `src/graph/engine.ts`.
- `measure.mjs`: replays drag, pinch and fling with CDP touch events at 390x844 (DPR 3), CPU throttled with `Emulation.setCPUThrottlingRate`, and counts `requestAnimationFrame` frames.
- `results/`: raw JSON per renderer and throttle rate.

```bash
(cd bench/renderer && npm install && npm run build && npm run preview)   # prototype on :4180
npm run build && npm run preview                                        # app on :4173 (repo root)
node bench/measure.mjs 'http://127.0.0.1:4173/ai-engineering-atlas/#graph' canvas 5 4
node bench/measure.mjs 'http://127.0.0.1:4180/' sigma 5 4
```

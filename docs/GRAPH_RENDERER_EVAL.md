# Graph renderer evaluation (Phase 1.2)

> Superseded in v2.4: both the canvas engine and NVL were replaced by a Neo4j Browser style view on `d3-force` and Canvas 2D (`src/graph/scene.ts`). See [`MIGRATION_V2.md`](MIGRATION_V2.md#v24-a-neo4j-browser-style-graph). The measurements below are kept for the record.

**Decision: keep the canvas engine** (`src/graph/engine.ts`). Both renderers hold 60 fps on a phone viewport with the CPU throttled 4x, so the WebGL path is not measurably better where it counts. It would add about 44 KB gzipped and lose several interactions the brief requires, unless a lot of custom rendering code is written for it.

## What was compared

| | Current | Prototype |
|---|---|---|
| Physics | Hand-written O(n²) simulation on the main thread (many-body, link springs with degree bias, collision, gravity) | `d3-force` 3.0.1 in a Web Worker, same constants: many-body -1400 / -150 up to 1000 px, the same link lengths and strengths, collision at r + 7 / r + 2.5, gravity 0.02 / 0.004, velocity decay 0.4, alpha decay 0.0228, 320 warm-up ticks |
| Drawing | Canvas 2D, backing store capped at 2x | Sigma.js 3.0.3 (WebGL) on graphology 0.26, full device pixel ratio |
| Camera | Glass & Spring camera: screen-space pan spring, log-zoom spring, exponential fling glide | Sigma's camera: timed zoom animation, built-in pan inertia |
| Size, gzipped | about 6 KB | Sigma + graphology 37.8 KB, d3-force 6.0 KB |

Same data in both: 9 hubs, 244 concepts (253 nodes), every `PART_OF` and `RELATED_TO` link. The prototype, the benchmark script and the raw results are on the throwaway branch [`renderer-eval`](https://github.com/SawabS/ai-engineering-atlas/tree/renderer-eval/bench). Nothing from it is in the app bundle.

Licences: `d3-force` is ISC, Sigma.js and graphology are MIT. NVL (`@neo4j-nvl/base`) was not prototyped: it ships under its own `LICENSE.txt` rather than an open-source licence and sends usage telemetry unless `disableTelemetry` is set, so it needs Sawab's approval first.

## Method

`bench/measure.mjs` on the `renderer-eval` branch, run against the production build (`vite preview`) of each:

- Chromium 1.66 (Playwright), headless, hardware GPU: Intel Raptor Lake UHD through ANGLE/OpenGL (an integrated GPU, closer to a phone than a discrete card).
- Viewport 390 × 844, device pixel ratio 3, touch, `isMobile`.
- After the graph has loaded and settled, `Emulation.setCPUThrottlingRate {rate: 4}` over CDP (host: Intel i7-13650HX). A second pass at 6x is a stress test.
- Gestures replayed with CDP `Input.dispatchTouchEvent` at about 60 Hz:
  - **idle**: 1.5 s, no input.
  - **drag**: press a concept node near the centre and move it in a 70 px circle for 3 s (simulation reheated the whole time).
  - **pinch**: two fingers around the centre, from 80 px apart to 260 px and back, twice in 3 s.
  - **fling**: a 220 px swipe in about 130 ms from an empty spot, then 1.5 s of glide.
- Frames are counted with a `requestAnimationFrame` loop. A frame interval over 25 ms counts as janky (at least one missed vsync).
- Main-thread busy time is the change in CDP's `TaskDuration` metric over wall time.
- Each renderer was run 5 times, each time in a fresh page (both seed node positions randomly). The tables show medians.

## Results

CPU throttled 4x:

| Gesture | Canvas fps | Canvas p95 frame | Canvas janky | Canvas main thread | Sigma fps | Sigma p95 frame | Sigma janky | Sigma main thread |
|---|---|---|---|---|---|---|---|---|
| idle | 60.0 | 16.8 ms | 0% | 1% | 60.0 | 16.7 ms | 0% | 0% |
| drag | 60.0 | 16.7 ms | 0% | 35% | 60.0 | 16.7 ms | 0% | 30% |
| pinch | 60.0 | 16.7 ms | 0% | 47% | 60.0 | 16.7 ms | 0% | 9% |
| fling | 60.0 | 16.8 ms | 0% | 11% | 60.0 | 16.8 ms | 0% | 3% |

CPU throttled 6x (stress):

| Gesture | Canvas fps | Canvas worst frame | Canvas main thread | Sigma fps | Sigma worst frame | Sigma main thread |
|---|---|---|---|---|---|---|
| idle | 60.0 | 16.8 ms | 1% | 60.0 | 16.8 ms | 1% |
| drag | 59.7 | 33.3 ms (one frame) | 52% | 60.0 | 16.8 ms | 40% |
| pinch | 60.0 | 16.8 ms | 67% | 60.0 | 16.8 ms | 15% |
| fling | 60.0 | 16.8 ms | 17% | 60.0 | 16.8 ms | 3% |

How to read this:

- **Frame rate is the same.** At 4x, neither renderer dropped a frame in any gesture. At 6x, the canvas engine dropped a single frame in one of five drag runs.
- **WebGL frees the main thread while zooming and panning.** That is where the canvas engine redraws every edge and label on the CPU. The pinch on canvas at 4x leaves about half of each frame free, which is enough.
- **Drag costs about the same.** The worker takes the physics off the main thread, but each tick's positions must be copied into graphology, and Sigma re-indexes the graph on every update, which costs about as much as the O(n²) simulation at 253 nodes.
- Caveat: a desktop CPU at 4x is still faster than many mid-range phones. The 6x pass shows the canvas engine with some margin left.

## Interaction parity checklist

What Sigma would need to match what the brief asks of the graph (v1 parity):

| Interaction | Canvas engine | Sigma.js prototype |
|---|---|---|
| Hover card | Yes | Yes, `enterNode` / `leaveNode` (positioning stays in React) |
| Inspector on node click | Yes | Yes, `clickNode` |
| Hub inspector | Yes | Yes, `clickNode` on a hub |
| Drag-to-pin | Yes | Custom: `downNode` + captor moves, posted to the worker as `fx`/`fy` (done in the prototype) |
| Double-click focus | Yes, on the `gentle` spring | Partial: `doubleClickNode` exists, but the camera animation is a fixed-duration tween; matching it means driving Sigma's camera from our own spring each frame |
| Wheel zoom | Yes, around the pointer, log-scale | Partial: built in, but with a timed zoom animation, not a log-scale spring |
| Pinch zoom | Yes | Yes, built in |
| Camera fling | Yes, `v·e^(−4.2·dt)` glide | Partial: built-in inertia with its own duration and easing, not the Glass & Spring glide |
| Label collision | Yes, box test in priority order (selected, neighbours, size) | Gap: Sigma's label grid shows one label per cell, and labels still overlap (see `bench/results/sigma-390.png` on the branch); a custom label renderer would be needed |
| Community toggles | Yes, hidden nodes leave the forces too | Custom: `nodeReducer` hides them, and the worker must also be told to drop them from the simulation |
| Fit | Yes, around floating UI (intro, inspector, phone bars) | Partial: `animatedReset` ignores the safe area and is a timed tween |
| Labels toggle | Yes | Yes, settings |
| `RELATED_TO` dashed edges | Yes | Gap: needs a custom WebGL edge program |
| Relationship captions on the selected node | Yes, rotated `PART_OF` / `RELATED_TO` on a background box | Partial: edge labels exist, but the background box and styling are custom |
| Hub labels inside the node with the count, below it when small | Yes | Gap: needs a custom node label renderer |
| Reduced motion (settle off-screen, camera jumps) | Yes | Custom |
| Keys `+`, `-`, `0` on the focused canvas | Yes | Custom (easy) |
| Theme switch re-reads tokens | Yes | Custom: rebuild colours and refresh |

## Decision

Keep the canvas engine. It meets the 60 fps target at 4x with headroom, costs about 6 KB, and already implements every interaction above. Sigma.js would add about 44 KB gzipped and still need custom label, edge and camera code to reach parity. The camera work would also replace the Glass & Spring springs with fixed-duration tweens, which the brief rules out.

Revisit this if the graph grows past roughly 1,000 nodes, or if the reader and graph ever need to animate together. Then the first step would be moving only the existing simulation into a worker, and keeping the canvas renderer.

## Addendum, December 2026: NVL on Neo4j

The graph now includes every cited page (`:Source`, 744) and the website each page is on (`:Website`, 208), so it has 1,205 nodes and 2,334 relationships. That is past the 1,000-node mark above, and Sawab approved Neo4j AuraDB with NVL 2.1.2 (`@neo4j-nvl/base`, `@neo4j-nvl/interaction-handlers`). The canvas engine stays as the fallback when no graph API is set or Neo4j cannot be reached.

**Licence and privacy.** NVL's licence allows use only with Neo4j Aura or Neo4j's commercial products. The site only draws what the Neo4j graph API returns, and NVL runs with `disableTelemetry: true`, so it sends nothing to Segment.

**Setup.** The layout is NVL's `forceDirected` on the GPU (WebGL2), clustered by community, and the renderer is NVL's WebGL renderer. Without WebGL2, NVL falls back to its CPU layout and canvas renderer, and the minimap is hidden. Captions are a DOM layer drawn by the app, so WebGL's lack of text costs nothing. Like Neo4j Browser, a node's caption sits inside its circle once the circle is big enough on screen (wrapped, ellipsised, dark text on light colours), and each relationship's type is written along its line in a gap once zoomed in; zoomed out, names sit under the nodes with priority order and box collision, as in the canvas engine. The camera is the app's spring camera driving `setZoomAndPan`. NVL's zoom is in device pixels, so the camera converts at that boundary. One pointer layer handles click, double-click or double-tap, drag-to-pin, pan with fling, wheel and pinch for mouse, pen and touch. NVL's own handlers are mouse only, so only `HoverInteraction` and `KeyboardInteraction` are used from them.

**Numbers.** Same method as above (`bench/measure.mjs`, adapted to wait for the NVL layout). 390 × 844 at DPR 3, touch, the CPU throttled 4x, Intel iGPU, all 1,205 nodes, medians of 3 runs:

| Path | Idle | Drag | Pinch | Fling |
|---|---|---|---|---|
| NVL, WebGL layout and renderer, 4x | 60 fps, 0 janky | 60 fps, 0 janky | 60 fps, 0 janky | 60 fps, 0 janky |
| NVL, WebGL, 6x (stress) | 60, 0 | 60, 0 | 60, 0 | 60, 0 |
| NVL without WebGL2 (CPU layout, canvas renderer), 4x | 60, 0 | 58.4, 1% | 59, 2% | 43.3, 39% |

Two changes got there. With NVL's canvas renderer at 4x, drag ran at 17 fps, pinch at 44 and fling at 36. Switching to the WebGL renderer fixed pinch and fling. Drag stayed at 22 fps because every move restarted the layout. A drag now moves only the held node (`setNodePositions(..., false)`, pinned), like Neo4j Bloom, and the layout is not reheated.

**Parity.**

| Interaction | NVL view |
|---|---|
| Hover header | Yes: a label chip and the name for concepts, hubs, source pages and websites (the inspector holds the details) |
| Inspector on click | Yes, plus new `:Source` and `:Website` inspectors |
| Hub inspector | Yes |
| Drag-to-pin | Yes. The first pin turns clustering off, because NVL's cluster forces move pinned nodes. "Release pinned nodes" turns it back on. |
| Double-click focus | Yes (double-click or double-tap), on the `gentle` spring |
| Wheel and pinch zoom, fling | Yes, the Glass & Spring camera |
| Label collision | Yes, the app's label layer |
| Community toggles | Yes. Hidden communities leave the layout, with the pages only they cite. |
| Fit around floating UI | Yes, the same safe area as the canvas engine |
| Labels toggle | Yes, every concept, plus source titles when zoomed in |
| `RELATED_TO` dashed edges | No. NVL draws solid lines, so `RELATED_TO` gets its own colour and width, and the legend shows a solid line in this view. |
| Relationship captions | Yes. Every relationship type is written along its line once zoomed in, and the selected node's or the shortest path's always. |
| Shortest path | Yes. "Shortest path" in any inspector, then click a node or pick one in search: Neo4j `shortestPath` (up to 10 hops), or a breadth-first search in the browser if the API is unreachable. |
| Keys `+`, `-`, `0` | Yes, on the focused graph. Arrow keys and Tab move between nodes (NVL `KeyboardInteraction`), and Enter opens one. |
| Minimap | New (NVL), on wide screens with WebGL2 |
| Search flight with pulse | Yes. NVL's `activated` ring pulses the node. |

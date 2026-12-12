# v2: framework migration (Task 1)

This note stands in for the pull request the brief asks for; the work was pushed straight to `main` at Sawab's request.

## Stack

Vite + TypeScript + React 19, CSS Modules. No Tailwind.

- **Tokens** are ported verbatim into `src/styles/tokens.css` and the shared Glass & Spring components (`.glass`, `.card`, `.btn`, `.pill`, `.badge`, `.switch`, sources, credit line, dialogs) into `src/styles/components.css`. Those two files are global on purpose: they are the design system. Everything view-specific lives in a `*.module.css` next to its component, ported from v1 rule by rule.
- **Data** is loaded as static JSON straight from `data/` with dynamic imports, so it is code-split: `concepts_final.json` and `categories.json` load first, `favs.json` (about 230 KB) arrives in its own chunk and sources show monograms until it lands. Types: `src/data/types.ts` (`Concept`, `Source`, `Category`, `Atlas`).
- **`atlas` service** (`src/services/atlas.ts`): `getConcept`, `getCategory`, `related`, `search`. The navigator already uses it, so an assistant panel or MCP-backed features can be added without touching views (Task 3 hook).
- **Graph**: the custom canvas renderer is a typed module, `src/graph/engine.ts`. Same forces, constants, camera, drawing, label collision and gestures as v1. React owns everything around it (intro, legend, tools, hover card).
- **Routing**: v1 hash routes are unchanged (`#graph`, `#table`, `#read-<chapter>`, `#c-<concept>`). Clean paths were not added because GitHub Pages has no SPA fallback.
- **Pipeline**: `scripts/build.py` now also writes `data/categories.json` (from `data/content/meta.py`) for the app, and still writes v1 to `legacy/index.html`. That output is byte-identical to the old root `index.html`.

## Behaviour parity

The flows of `tests/t3.py`, `t4.py` and `t8.py` were run against the v2 bundle and v1 side by side. All of them returned the same results, with no console errors: palette, pin by drag, wheel zoom, legend toggles, keys 1, 2 and 3, the deep link landing at 92 px, the phone inspector sheet at 86%, the hover card, the community inspector, table filter and sort (5 rows, ascending), the navigator jump, the theme from the More menu, the dock minimising and restoring, the phone navigator's Reading marker and picks, chapter switching, and drag to dismiss.

Each image shows v1 on the left and v2 on the right.

Desktop reader:

![Desktop reader, v1 left, v2 right](screenshots/compare/desktop-read-v1-v2.webp)

Phone graph:

![Phone graph, v1 left, v2 right](screenshots/compare/phone-graph-v1-v2.webp)

Phone reader:

![Phone reader, v1 left, v2 right](screenshots/compare/phone-read-v1-v2.webp)

More v2 screens are in `docs/screenshots/v2/`. The graph layout differs between runs because the simulation seeds node positions randomly, as v1 does.

## Not at parity, or not done yet

1. **Motion (motion.dev): resolved.** `SpringValue` in `src/motion/spring.ts` runs on Motion's analytic `spring` generator (`import { spring } from 'motion'`), with the two presets mapped one to one: `gentle` 120/20 and `snappy` 260/26, mass 1. It drives one rAF loop that stops when the spring settles, hands its exact velocity to the next spring when interrupted, and jumps to the target under reduced motion. Only the generator is imported (about 2 KB gzipped); `animate()` would add about 30 KB, so it is not used. The navigator and inspector sheets (`src/motion/sheet.ts`) and the dock run on `SpringValue`: the dock minimises on one `snappy` spring that writes `--m` (0 open, 1 minimised), and `Dock.module.css` maps `--m` to position, tab widths and label fade with no timed transitions. The graph camera keeps its hand-written integrator (`springStep`), because its pan spring runs in screen space and is coupled to the log-zoom spring, and a fling hands velocity to the glide and back; the reason is recorded in `spring.ts`.
2. **Lockfile: resolved.** `package-lock.json` is committed, and `ci.yml` and `pages.yml` install with `npm ci`.
3. **Graph renderer evaluation: done, canvas engine kept.** `d3-force` in a Web Worker with Sigma.js (WebGL) was prototyped on the `renderer-eval` branch and measured against the canvas engine at 390 px with the CPU throttled 4x, during drag, pinch and fling. Both held 60 fps with no dropped frames. Sigma would add about 44 KB gzipped and lacks label collision, dashed `RELATED_TO` edges, in-node hub labels and spring cameras without custom code. NVL was not prototyped: its licence and telemetry need Sawab's approval. Method, numbers and the parity checklist are in [`GRAPH_RENDERER_EVAL.md`](GRAPH_RENDERER_EVAL.md).
4. **Phone chapter drawer and "On this page" sheet** (`.side.open`, `.rtools`, `.sheetlist`) were not ported. They were already hidden in v1 by `display:none!important`, and the navigator replaced them.
5. **Deploy**: `.github/workflows/pages.yml` builds on every push. Its deploy job waits for the repository variable `PAGES_ENABLED=true`, because Pages on a free plan needs a public repository and visibility is Sawab's decision. The build is ready for it: `npm run build && npm run preview` serves the app at `http://127.0.0.1:4173/ai-engineering-atlas/`. Every asset and data chunk loads under that base, and `#graph`, `#table`, `#read-<chapter>` and `#c-<concept>` deep links survive a hard reload. Hash routes need no `public/404.html`. The bare `/ai-engineering-atlas` without a trailing slash is a 404 in `vite preview` only; GitHub Pages redirects it to the slash form.
6. **Local verification used stand-ins.** Vite, `@types/react`, `@playwright/test` and `@axe-core/playwright` could not be installed where this was built, so it was bundled and checked locally with esbuild and Python Playwright. The real toolchain runs in `.github/workflows/ci.yml`, and that run is green: `tsc`, `vite build`, the data pipeline check, and 107 Playwright tests with axe.

## Accessibility fixes found by axe

These issues were inherited from v1:

- WCAG 2.5.3 (label in name): the reader's search capsule and the brand link had `aria-label`s that did not contain their visible text. Their names now come from the visible text. The capsule adds a visually hidden "Search and jump. Reading" before the chapter and section. On narrow phones the brand text is visually hidden rather than removed, so the link keeps a name.
- WCAG 1.4.3 (contrast): the counts on the graph's community chips were shown at 70% opacity. They now use the full text tone.

## Tests

`e2e/*.spec.ts` (Playwright Test) runs at 320, 390, 820 and 1440 px, in dark and light themes and with reduced motion, and fails on any console error. It covers views, routing, the graph, table, reader, navigator, chrome, touch-target sizes and axe-core (WCAG 2.2 AA tags). The Python checks in `tests/` still run against `legacy/index.html`. Tests that only apply to some widths (hover, mouse drag, the phone sheet, the tab bar) are skipped elsewhere, which accounts for the 21 skips.

## v2.1: renderer evaluation, liquid capsule and polish (Tasks 1 to 3)

Pushed to `main` in small commits, each with green CI.

### Graph renderer (Task 1)

The canvas engine stays. `d3-force` in a Web Worker with Sigma.js (WebGL) was prototyped on the throwaway `renderer-eval` branch and measured at 390 px with the CPU throttled 4x. Both renderers held 60 fps during drag, pinch and fling. Sigma would add about 44 KB gzipped and needs custom code for label collision, dashed edges, in-node hub labels and spring cameras. Details: [`GRAPH_RENDERER_EVAL.md`](GRAPH_RENDERER_EVAL.md).

### Liquid scroll-progress capsule (Task 2)

`src/motion/liquid.ts` and `src/components/LiquidFill.tsx` replace the flat fill (`useScrollFill`, `.fill`, `.edge`).

- **Look**: an SVG liquid clipped to the capsule's rounded rectangle, in one layer: a curved surface with a soft rim, and depth tints from `--k{n}` at 20% (top) to 46% (bottom). The table view keeps its neutral tint, and the graph shows no fill (progress 0).
- **Physics** (revised in v2.2): the level springs on `gentle` toward scroll progress, with no velocity kick, so it never overshoots. The surface is 25 points down the edge, about one every 2 px on a phone, so it can bend in many places at once. Three things move them, all driven by the reader's scroll speed in page pixels. The first version used the edge's own speed, which on a long chapter is a few px per flick, so the edge read as a rigid line.
  - **Ripples**: three waves of different lengths and speeds, one running against the others, so the edge breaks into many small moving bends.
  - **Drops**: small rounded impulses (spread over 5 points) land at random points while scrolling, more of them the faster the scroll. The points form a chain, the usual model for a 2D water surface: each springs back, is damped and is pulled by its neighbours. So a drop runs along the edge as a real wave and dies out.
  - **Bulge**: the middle of the surface leans the way the level moves. When the page stops, the under-damped chain sloshes back to the meniscus bow.

  An ease-out on speed keeps a slow read-scroll lively, and all motion fades near empty and full. One rAF loop runs while anything moves and stops about 0.95 s after the page does. Per frame it writes one path, one transform and opacity. At 4x CPU throttle on a phone it holds 60 fps with no janky frames, and its callbacks cost 0.7 to 0.8 ms at the 95th percentile, the same as the 9-point version and v2.1.
- **Scrubbing**: drag horizontally anywhere on the capsule. Past an 8 px threshold the page scrolls to match and the section label updates live. A release with velocity glides to `project()`'s landing point on `gentle`. Under 8 px, the tap opens the navigator as before. A drag never opens it, because the click that follows is swallowed. `touch-action: pan-y` keeps vertical swipes on the capsule scrolling the page. Crossing a section boundary while scrubbing or gliding calls `navigator.vibrate(5)` (feature-detected).
- **Accessibility**: `#openSearch` stays the button. A separate `role="slider"` thumb (`#scrub`, "Reading position") rides the liquid's edge, with `aria-valuenow` from 0 (overview) to the section count and `aria-valuetext` set to the section name. Arrow keys step one section, Page Up and Page Down step five, and Home and End jump to the overview and the last section. The thumb lets pointers through, so it never covers the button. Reduced motion shows a flat fill with no wave elements and no animation. Reduced transparency mixes the tints with the solid glass colour, and forced colours hide the fill. axe stays clean.
- The reader now marks the last section as current when the page is scrolled to the end, so End and the progress ring reach it.

### Polish (Task 3)

- **Graph chips**: counts spring (`snappy`) between the community size and 0 as filters change. A 480 ms long-press focuses a community (only it stays visible, and the camera fits it). A second long-press, or a double-click, shows every community again. The click that ends a long-press does not toggle the chip, and chips suppress the touch callout.
- **Search-to-node flight**: a concept picked in the navigator over the graph calls `engine.flyTo`. The camera springs to the node on `gentle`, a hidden community is shown again, and two rings pulse out of the node on the canvas for 1.4 s (one still ring under reduced motion). On phones the inspector then opens at its 46% detent and the camera frames the node above it, so the flight is visible. A node tap still opens the sheet at 86%.
- **Reader**: each section shows its reading time at 220 wpm. Sections are 34 to 81 words, so this is in seconds rounded to 5 ("15 sec read"); in minutes every section would read "1 min". Chapters keep "About N min read". The position per chapter (section and offset, plus the furthest progress) is saved to `localStorage` under `atlas-read` inside `try/catch` (`src/state/progress.ts`). It is restored, with a "Resumed at ..." toast, when a chapter opens without a concept hash. Concept links still land on their concept.
- **Navigator**: the Chapters tab shows a progress ring and "N% read" for each chapter that has been read.
- **Data access**: views call the atlas service (`minutes`, `seconds`, `categoryIndexes`) instead of computing over the arrays.
- **Call-out cards**: each concept's summary is a raised card in the chapter's colour instead of a bordered quote. It has a bevel (light top edge, dark bottom edge) and a coloured shadow, with no vertical line. As it scrolls in, it tilts up into place: a CSS scroll-driven animation (`animation-timeline: view()`) that runs on the compositor in Chrome, Safari 26 and Firefox 159, and shows a static card elsewhere. It lifts and catches the pointer's light on desktop and flashes on tap. Reduced motion keeps it still.
- **Top bar outlines**: each control has one outline. Keyboard focus inside the search capsule draws a single ring on the capsule border (`:has(:focus-visible)`, with an inset fallback where `:has` is missing) instead of rings on the inner button and slider thumb. The view switch has no second track inside the island, the `/` key hint has no box, and the liquid has no darker back band or glint, only a soft rim on its edge.

### Before and after

Each image shows the state before this work on the left and after it on the right.

Phone reader (liquid capsule, section reading time):

![Phone reader, before left, after right](screenshots/compare/phone-read-before-after.webp)

Phone graph after picking BM25 in search (flight, pulse, sheet at 46%):

![Phone graph search pick, before left, after right](screenshots/compare/phone-graph-search-before-after.webp)

Phone navigator, Chapters tab after some reading (progress rings):

![Phone navigator, before left, after right](screenshots/compare/phone-navigator-before-after.webp)

Desktop reader:

![Desktop reader, before left, after right](screenshots/compare/desktop-read-before-after.webp)

Desktop graph after a search pick:

![Desktop graph search pick, before left, after right](screenshots/compare/desktop-graph-search-before-after.webp)

Liquid surface during a phone fling, one frame every 128 ms (v2.1 left, now right). The frames come from a frozen clock stepped 16 ms at a time, so both sides see the same scroll:

![Liquid surface during a fling, v2.1 left, now right](screenshots/compare/phone-liquid-fling-before-after.webp)

### Not at parity, or not done

- **NVL** was not evaluated at the time: its licence and telemetry needed Sawab's approval first. It was approved later and is now the graph renderer when Neo4j is reachable (see v2.3 below).
- **Long-press has no keyboard equivalent.** Keyboard users can still filter with the chips (Enter or Space). Focusing a single community from the keyboard takes eight toggles.
- **Haptics** only work where `navigator.vibrate` exists (Android browsers). iOS Safari has no web haptics API.
- The liquid settles about 0.95 s after the page stops: the surface sloshes back to its meniscus, and the level uses the shared `gentle` preset and its 0.0005 settle threshold.
- **Tests**: 12 new e2e tests, each run at all four widths (158 passed and 22 skipped, up from 110 passed), covering scrubbing, the keyboard slider, tap vs drag, reduced motion, chip counts, long-press, search flight, reading time, resume, blocked storage and progress rings.

## v2.3: the graph from Neo4j

The graph view now comes from Neo4j when a graph API is configured, and it shows the sources as well as the concepts.

- **Data.** `data/` is still the source of truth. `npm run graph:load` (`scripts/neo4j/load.mjs`) writes it into Neo4j AuraDB as a property graph:
  - nodes: `:Category` (9), `:Concept` (244), `:Source` (744, one per cited URL) and `:Website` (208, one per host);
  - relationships: `PART_OF`, `RELATED_TO`, `CITES` (854, with the citation's title and the `web` flag) and `HOSTED_ON`.
  - That makes 1,205 nodes and 2,334 relationships. `scripts/neo4j/check.mjs` compares what the database returns with `data/`.
- **API.** `proxy/` is a small Vercel project that keeps the Aura credentials server side. It runs only fixed, parameterised read queries: the whole graph with node degrees, and `shortestPath` between two keys. Responses are cached at the edge, and a stale copy is served for a week if Aura is paused (free instances pause after a few days without use). The Pages build reads the API address from the repository variable `ATLAS_GRAPH_API`.
- **View.** `src/graph/nvl.ts` renders the API's graph with NVL (lazy-loaded, about 290 KB gzipped, only when an API is set).
  - Layout: GPU force-directed, clustered by community. Renderer: WebGL. There is a minimap on wide screens.
  - The app supplies the spring camera, the gestures (touch included) and a collision-avoiding label layer.
  - It holds 60 fps at 4x CPU throttling on a phone viewport with all 1,205 nodes. Numbers and the parity table are in [`GRAPH_RENDERER_EVAL.md`](GRAPH_RENDERER_EVAL.md#addendum-december-2026-nvl-on-neo4j).
- **New UI.**
  - `:Source` and `:Website` inspectors: the page, the concepts citing it and its website; or the website's pages and their concepts.
  - Node-label filters (Source, Website): a legend row on wide screens, chips on phones.
  - `CITES` and `HOSTED_ON` relationship toggles.
  - A live count of the nodes and relationships on screen.
- **Fallback.** With no API, or when Neo4j does not answer within 8 s, the canvas engine renders the concept graph as before, and a toast says so. Both renderers implement one interface (`src/graph/types.ts`), so search, the router and the inspector do not care which one is active.
- **Tests.** `e2e/neo4j.spec.ts` (32 runs across the four widths) mocks the API with the payload built from `data/`. It covers counts by label, the concept, source and website inspectors, hover, drag-to-pin, wheel and pinch, the label and relationship filters, search flight, the fallback, and axe in both themes. Full suite: 202 passed, 26 skipped.

Desktop, the overview with community outlines and the minimap, and a `:Website` node selected (its pages and the concepts citing them):

![Neo4j graph on desktop](screenshots/v2/neo4j-desktop.webp)

![A website node and its inspector](screenshots/v2/neo4j-desktop-website.webp)

Phone, zoomed into RAG (white nodes are websites with their favicons, small grey ones are source pages):

![Neo4j graph on a phone](screenshots/v2/neo4j-phone.webp)

### Content added after v2.3

In December 2026 the gap analysis added 20 concepts and 67 sources. The Neo4j graph is now 1,369 nodes and 2,669 relationships: 264 concepts, 856 pages and 240 websites. The numbers above describe the graph at v2.3. See [`GAP_ANALYSIS.md`](GAP_ANALYSIS.md).

### Not at parity, or not done

- **Live Neo4j is not switched on yet.** It needs an AuraDB instance, a Vercel deployment of `proxy/` and the `ATLAS_GRAPH_API` variable (steps in [`proxy/README.md`](../proxy/README.md)). Until then the live site keeps the canvas graph.
- `RELATED_TO` is a solid line in the NVL view (NVL has no dashed edges), and relationship captions on the selected node are not drawn with WebGL.
- `GET /api/path` (shortest path) is served, but there is no UI for it yet. (Done later: see v2.4.)

## v2.4: a Neo4j Browser style graph

The NVL view and the canvas engine were replaced by one view, `src/graph/scene.ts`, modelled on Neo4j Browser and Bloom (and on a reference page Sawab supplied).

- **Scene, not database.** The canvas shows a query result. Seven saved Cypher queries replace the scene; search adds a node next to a neighbour already on screen and selects it. It opens on the RAG chapter (23 nodes).
- **Drawing.** Canvas 2D in world coordinates, so everything scales with zoom: circles with a darker ring and the caption inside (up to three lines), relationship arrows with the type written along the line once zoomed in, a halo for selection and hover, a dot on pinned nodes, faded nodes that do not match the search. Website nodes show their favicon.
- **Layout.** `d3-force` 3.0 (ISC): many-body, degree-weighted links, collision, gentle centring. Reduced motion runs the layout to the end before the first frame.
- **Interaction.** Click selects (Ctrl, Cmd or Shift adds), double-click expands or collapses, drag pins, right-click or long-press opens node, relationship and canvas menus (expand, collapse, select related, pin, focus, shortest path, read, dismiss, fit, dismiss single nodes, unpin all, undo, clear). Ctrl+Z undoes (60 steps), Delete dismisses, Esc clears the selection. Wheel, pinch and drag-to-pan.
- **Panels.** Left: search, the scene's numbers, saved queries, node labels and relationship types with counts. A label or type opens a styler (colour from the Neo4j palette, size or width, caption, hide), kept in localStorage. Right: node or relationship properties with copy buttons and actions; "Read" opens the existing reading pane. Bottom right: undo, zoom out, zoom percentage (resets to 100%), zoom in, fit. On phones and upright tablets the panels are bottom sheets above the dock.
- **Shortest path** runs as before (Neo4j `shortestPath`, or breadth-first search in the browser) and replaces the scene with the path, as `RETURN p` would. Undo brings the previous scene back.
- **Removed.** `src/graph/engine.ts`, `src/graph/nvl.ts`, `@neo4j-nvl/base` and `@neo4j-nvl/interaction-handlers`. The intro card, community legend and minimap are gone; the query panel takes their place.
- **Tests.** `e2e/graph.spec.ts` and `e2e/neo4j.spec.ts` were rewritten for the new view (properties, expand and collapse, pin, dismiss and undo, menus, long-press, saved queries, search, the styler, the toolbar, pinch, the fallback, shortest path, axe in both themes).

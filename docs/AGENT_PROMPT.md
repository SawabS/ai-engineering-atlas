# Agent brief: AI Engineering Atlas, v2

You are continuing work on **AI Engineering Atlas** (this repository). Read `README.md`, `docs/UI_UX_Design_Guide.md` and `legacy/template.html` (v1) before writing code. v2 source is in `src/`. Credit line on every page: "Designed and built by Sawab Sarkavri", with a GitHub icon linking to https://github.com/SawabS.

## Where things stand

v1 is a single self-contained HTML file (now `legacy/index.html`, ~550 KB) built from `legacy/template.html` plus inlined JSON (`scripts/build.py`). It works and is tested, but the single file now limits iteration: there are no components, no module boundaries, no hot reload, and the data is embedded in the page. The data pipeline in `data/` and `scripts/` is the source of truth and must be preserved. `data/concepts_final.json` holds 244 concepts and 854 verified sources; `data/favs.json` holds 200 favicons.

v1 features you must keep (behaviour parity first, then improve):

1. **Graph view.** A hand-written force simulation on canvas: many-body repulsion, link springs, collision and gravity. It has 9 category hubs with Neo4j node colours (`--k1..k9`) and text-safe tones (`--t1..t9`), plus `PART_OF` (solid) and `RELATED_TO` (dashed) edges. Relationship captions show on the selected node. Interactions: hover card, click to open the inspector (Neo4j-like property block: id, label, level, sources, degree), hub click opens the community inspector, drag-to-pin, double-click focus, wheel and pinch zoom, camera fling, label collision avoidance, toggleable communities, fit and labels controls.
2. **Table view.** Sort by any column, text filter (name, summary, source), level segmented control, category chips. A row opens the inspector; on phones it becomes cards.
3. **Read view.** One chapter per category: hero, concept sections (summary, body, connected concepts, source cards with favicons, "See it in the graph", "Copy link"), prev/next chapter, sidebar chapters on desktop, hover-line TOC rail on wide screens.
4. **Routing.** `#graph`, `#table`, `#read-<chapter>`, `#c-<concept>` deep links. Keys: `/` or Ctrl+K search, 1/2/3 views, Esc closes.
5. **Phone UX (keep this structure; it came out of research).** One glass top capsule (brand, search pill, More menu with appearance, about and credit). A bottom tab bar with exactly 3 tabs that minimises to the leading corner on scroll down and returns on scroll up, at the top or end, or on tap (iOS 26 pattern). In the reader, the search pill shows "chapter · current section" and opens a full-height navigator sheet: a search field plus [On this page | Chapters] tabs, with the current item marked "Reading" and drag-to-dismiss. The keyboard does not open unless the field is tapped. Graph filters are a top chip row, map-app style. A scroll-edge fade sits under the floating bars. Inspector is a draggable bottom sheet. Touch targets are 44 px for controls and 36 px for chips, with no target under 24 px (WCAG 2.2 SC 2.5.8).
6. **Design system.** Glass & Spring tokens (`light-dark()`), IBM Plex Sans/Mono, spring presets `gentle [120,20]` and `snappy [260,26]`, View Transition theme reveal, pointer rim light, `prefers-reduced-motion`, `prefers-reduced-transparency` and `forced-colors` support.

## Task 1: migrate to a framework

> Status, 11 December 2026: landed on `main` (Vite + TypeScript + React 19, CSS Modules). Open items are listed in [`MIGRATION_V2.md`](MIGRATION_V2.md): Motion is not adopted yet, there is no lockfile, the graph renderer evaluation is still to do, and Pages deploy waits for a visibility decision.

- Stack: **Vite + TypeScript + React 19** (or SvelteKit if you can justify it in one paragraph in the PR). Use CSS Modules or vanilla-extract with the existing tokens ported verbatim. Do not use Tailwind defaults that override the token system.
- Motion: **Motion (motion.dev)** springs mapped to the two presets. Keep physics-based gestures (sheet, dock, camera) as springs, never fixed-duration tweens.
- Graph: keep the custom canvas renderer as a typed module first (parity). Then evaluate `d3-force` (in a Web Worker) plus a WebGL renderer such as Sigma.js, or Neo4j's own visualization library (NVL), and check the licence before adopting it. Keep 60 fps with all 253 nodes on a mid-range phone.
- Data: load `concepts_final.json` and `favs.json` as static assets (code-split favicons), typed with a `Concept`/`Source`/`Category` schema. Keep `scripts/` working; the build reads from `data/`.
- Routing: hash routes stay valid (old links must work); add clean paths if you deploy somewhere that supports them.
- Deploy: GitHub Pages via an Actions workflow (`base` set to the repo name). The repo is private now; Pages on a free plan needs it public. Ask Sawab before changing visibility.
- Tests: port `tests/*.py` to Playwright Test (TypeScript) covering 320, 390, 820 and 1440 widths, dark, light and reduced motion, with zero console errors. Add axe-core accessibility checks.

## Task 2: liquid scroll-progress capsule

Replace the flat fill in the search capsule with a **liquid** fill.

- The capsule fills left to right with scroll progress. The leading edge is a liquid surface, not a straight line: a vertical meniscus with a gentle travelling wave. Render it in SVG (path with animated control points) or a small WebGL/canvas fragment shader clipped to the capsule's rounded rect.
- Physics: the fill level is a damped spring toward scroll progress (critically damped, `gentle`). Scroll velocity excites the surface: fast flicks make it slosh and overshoot slightly, and it settles within about 600 ms. Direction reversal makes the wave travel back. Add a faint specular highlight and two to three depth tints (chapter colour `--k{n}` at 20% to 46%) so it reads as glass holding liquid.
- Interaction: the capsule is also a **scrubber**. Press and drag horizontally on the liquid edge to scrub through the chapter, with the page scrolling to match and section labels updating live. Release with velocity to keep gliding (projected end, as in the sheet). Tap still opens the navigator. Use an 8 px movement threshold to tell a tap from a drag. Give light haptics (`navigator.vibrate(5)`) at section boundaries on Android.
- Accessibility: expose the scrubber as `role="slider"` with `aria-valuenow`, section name in `aria-valuetext`, and arrow keys stepping by section. With reduced motion, show a flat fill with no wave. With reduced transparency, use solid colours.
- Budget: no layout thrash. Animate only transform, opacity or shader uniforms, at one rAF loop that stops when settled.

## Task 3: polish and extensions

- Graph on phones: let the chip row act as a filter with counts animating, add "focus community" (long-press a chip), and add a search-to-node flight (camera spring to the node, pulse ring).
- Reader: estimated reading time per section, a remembered last position per chapter (localStorage, wrapped in try/catch), and a progress ring on each chapter in the navigator.
- Hooks for future AI skills: keep data access behind a small `atlas` service (getConcept, search, related), so an assistant panel or MCP-backed features can be added without touching views.

## Rules

- Keep content and sources exactly as in `data/concepts_final.json` unless asked. Never invent URLs.
- No em dashes in UI copy. Copy is calm, precise and plain.
- Work on a branch, open a PR with before/after screenshots for phone and desktop, and list anything not at parity.

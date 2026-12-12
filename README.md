# AI Engineering Atlas

264 AI engineering concepts in nine communities (Python, LLMs, RAG, System Design, Agents, Backend, Evals, Security, Deployment), presented three ways:

- **Graph**: works like Neo4j Browser and Bloom. The canvas shows a query result, not the whole database: saved Cypher queries fill the scene (a chapter, all chapters, how concepts relate, shared sources, the most-cited websites, everything), and search adds a node next to a neighbour already on screen. Nodes are captioned circles, relationships are arrows with their type along the line, laid out live with d3-force. Click for a node's properties, double-click to expand or collapse its neighbours, drag to pin, right-click (or long-press) for a menu, dismiss and undo, shortest path between any two nodes, and per-label styling (colour, size, caption) that is remembered. The graph comes from Neo4j when a graph API is configured (1,369 nodes: concepts, chapters, the 856 pages they cite and the 240 websites those pages are on); otherwise the same graph is built in the browser from `data/`.
- **Table**: every concept, sortable and filterable by category, level and text.
- **Read**: a Medium/Notion-style chapter per category, with a table-of-contents rail, a liquid scroll-progress capsule you can drag to scrub the chapter, reading time per section, a remembered position per chapter and a navigator sheet on phones.

Every concept has a summary, an explanation, cross-links and 3 to 4 official sources (983 in total), each with the site's favicon. Sources were found with a dedicated Firecrawl web search per concept, and every link was fetched to confirm it resolves (December 2026). In December 2026 a gap analysis against published curricula added 20 concepts with 62 official sources, and 67 hand-picked, link-checked web-search sources for existing concepts (see [`docs/GAP_ANALYSIS.md`](docs/GAP_ANALYSIS.md)).

Designed and built by **Sawab Sarkavri** ([@SawabS](https://github.com/SawabS)).

## v2: Vite + TypeScript + React 19

The app moved from a single HTML file to a framework. Runtime dependencies are React 19, [Motion](https://motion.dev) (only its `spring` generator, about 2 KB) and [d3-force](https://d3js.org/d3-force) (ISC, about 6 KB gzipped) for the graph layout. See [`docs/MIGRATION_V2.md`](docs/MIGRATION_V2.md) for decisions, parity results and open items. v1 is kept, unchanged, in `legacy/`, and the Pages deploy serves it at `/legacy/`.

```bash
npm ci               # installs from package-lock.json
npm run dev          # http://localhost:5173
npm run build        # dist/, base /ai-engineering-atlas/ (override with ATLAS_BASE=/)
npm run typecheck
npx playwright install chromium
npm run test:e2e     # builds, then Playwright Test at 320/390/820/1440, dark/light/reduced motion, axe-core

# Neo4j (optional): credentials in .env.neo4j (see .env.neo4j.example)
npm run graph:load   # load data/ into Neo4j (AuraDB or any Neo4j 5)
npm run graph:api    # local read-only graph API on :8787; npm run dev proxies /api to it
```

## Repository layout

```
index.html                 Vite entry
src/
  main.tsx, App.tsx        bootstrap, routing, keys, document state
  data/                    schema (types.ts), derived model (model.ts), static JSON loading (load.ts)
  services/atlas.ts        data access for views and future AI features: getConcept, search, related
  state/                   UI store, hash router, atlas context, reading positions (progress.ts)
  graph/scene.ts           the graph: model (from Neo4j or data/), saved queries, d3-force layout, canvas drawing, gestures, menus, undo, label styles
  graph/neo4j.ts           client for the graph API; graph/types.ts what the router, palette and inspector call
  motion/                  Glass & Spring springs (on Motion's spring generator), camera, bottom sheet, liquid capsule, haptics, rim light, theme reveal
  components/              top bar, More menu, inspector, navigator, about, dock, shared bits
  views/                   GraphView, TableView, ReaderView (+ CSS Modules)
  styles/                  tokens.css and components.css, ported verbatim from v1
e2e/                       Playwright Test specs and fixtures
data/concepts_final.json   final knowledge base (concepts, levels, bodies, sources, related)
data/categories.json       chapter meta, generated from data/content/meta.py
data/favs.json             base64 favicons keyed by host
data/hosts.json            source domains
data/content/*.py          authored concept content (c10_more.py: concepts added in December 2026) and chapter meta (meta.py)
data/research/             original concept list (csv/json), Firecrawl search results, link verification
scripts/load.py            validates authored content against the CSV and writes data/research/concepts.json
scripts/finalize.py        merges search results and verification into data/concepts_final.json
scripts/build.py           writes data/categories.json (and, with --legacy, the v1 single file legacy/index.html)
scripts/neo4j/             data/ as a Neo4j property graph: loader, local API server, parity check
proxy/                     read-only Neo4j graph API (Vercel functions); see proxy/README.md
legacy/                    v1: template.html and the built single-file index.html
tests/                     v1 Playwright checks in Python (run against legacy/index.html)
docs/UI_UX_Design_Guide.md the "Glass & Spring" design and motion system
docs/AGENT_PROMPT.md       handoff brief: framework migration and next UI work
docs/MIGRATION_V2.md       what changed in v2 and what is not at parity yet
docs/GRAPH_RENDERER_EVAL.md canvas engine vs d3-force worker + Sigma.js, and NVL on Neo4j: method, fps numbers, parity
```

## Data pipeline

`data/` is the source of truth. After editing content: `python3 scripts/load.py`, `python3 scripts/finalize.py`, then `python3 scripts/build.py` (or `npm run data`). The Vite app reads `data/*.json` directly at build time.

## Deploy

`.github/workflows/pages.yml` builds on every push to `main` and deploys to GitHub Pages once the repository variable `PAGES_ENABLED` is `true` and Pages is set to "GitHub Actions". Pages on a free plan needs a public repository.

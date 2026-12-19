<p align="center">
  <a href="https://sawabs.github.io/ai-engineering-atlas/">
    <picture>
      <source media="(prefers-color-scheme: light)" srcset=".github/assets/cover-light.svg">
      <img src=".github/assets/cover-dark.svg" alt="AI Engineering Atlas, winter edition: 264 concepts in nine chapters, drawn as a graph under falling snow" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://sawabs.github.io/ai-engineering-atlas/"><img alt="Live demo" src="https://img.shields.io/badge/live-demo-219fd5"></a>
  <a href="https://github.com/SawabS/ai-engineering-atlas/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/SawabS/ai-engineering-atlas/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB">
  <a href="CONTRIBUTING.md"><img alt="Contributions welcome" src="https://img.shields.io/badge/contributions-welcome-c792ea"></a>
</p>

# AI Engineering Atlas

An interactive knowledge base of 264 AI engineering concepts in nine chapters, from Python and LLMs to retrieval, agents, evals, security and deployment. Each concept carries a summary, an explanation, cross-links to related concepts and 3 to 4 linked sources.

**[Open the atlas](https://sawabs.github.io/ai-engineering-atlas/)**

![The graph view in Winter is Coming Dark Blue: every concept, source page and website on one canvas](.github/assets/graph.webp)

| Read | Table |
| :---: | :---: |
| ![The reader in Winter is Coming Light](.github/assets/read.webp) | ![The sortable table in Winter is Coming Dark Blue](.github/assets/table.webp) |

## Three ways in

**Graph** works like Neo4j Browser and Bloom. The canvas shows a query result rather than the whole database: saved Cypher queries fill the scene (a chapter, all chapters, how concepts relate, shared sources, the most-cited websites, everything), and search adds a node next to a neighbour already on screen. Nodes are captioned circles and relationships are labelled arrows, laid out live with d3-force. Click for a node's properties, double-click to expand or collapse its neighbours, drag to pin, right-click or long-press for a menu, dismiss and undo, find the shortest path between any two nodes, and restyle each label. The graph comes from Neo4j when a graph API is configured (1,369 nodes: concepts, chapters, the 856 pages they cite and the 240 websites those pages are on); otherwise the same graph is built in the browser from `data/`.

**Table** lists every concept, sortable and filterable by chapter, level and text.

**Read** presents one chapter per page, with a table-of-contents rail, a scroll-progress capsule you can drag, reading time per section, a remembered position per chapter and a navigator sheet on phones.

## Themes

Three official open-source themes, each in light and dark, picked from the top bar (the theme menu shows each theme's own icon; the sun/moon button flips light and dark):

| Theme | Light | Dark | Source |
| :--- | :--- | :--- | :--- |
| Tokyo Night (default) | Tokyo Night Light | Tokyo Night | [tokyo-night-vscode-theme](https://github.com/tokyo-night/tokyo-night-vscode-theme) |
| Winter is Coming | Winter is Coming Light | Winter is Coming Dark Blue | [vscode-winteriscoming](https://github.com/johnpapa/vscode-winteriscoming) |
| GitHub | GitHub Light Default | GitHub Dark Default | [github-vscode-theme](https://github.com/primer/github-vscode-theme), [Primer primitives](https://github.com/primer/primitives) |

Colours are semantic CSS custom properties (`--bg-base`, `--bg-surface`, `--text-primary`, `--accent-primary`, `--status-danger`, ...) set on `<html data-theme data-mode>`. `src/styles/themes.css` is generated: `scripts/themes/palettes.py` lists the exact hex values from each theme's files, and `python3 scripts/themes/build.py` writes the CSS after checking WCAG AA for every text colour on every background (the few values it had to adjust are marked in the CSS). The choice is saved in `localStorage` and applied by an inline script before first paint, the first visit follows the system's light or dark setting, and the favicon follows the theme. The theme icons in `public/themes` are the projects' own (Tokyo Night and Winter is Coming are MIT, licences alongside; the GitHub mark is from [Primer Octicons](https://github.com/primer/octicons)).

## Chapters

| Chapter | Concepts | Source links |
| --- | ---: | ---: |
| [Python](https://sawabs.github.io/ai-engineering-atlas/#read-python) | 15 | 56 |
| [LLMs](https://sawabs.github.io/ai-engineering-atlas/#read-llms) | 32 | 121 |
| [RAG](https://sawabs.github.io/ai-engineering-atlas/#read-rag) | 22 | 85 |
| [System Design](https://sawabs.github.io/ai-engineering-atlas/#read-system-design) | 27 | 99 |
| [Agents](https://sawabs.github.io/ai-engineering-atlas/#read-agents) | 46 | 169 |
| [Backend](https://sawabs.github.io/ai-engineering-atlas/#read-backend) | 28 | 104 |
| [Evals](https://sawabs.github.io/ai-engineering-atlas/#read-evals) | 36 | 134 |
| [Security](https://sawabs.github.io/ai-engineering-atlas/#read-security) | 31 | 114 |
| [Deployment](https://sawabs.github.io/ai-engineering-atlas/#read-deployment) | 27 | 101 |
| **Total** | **264** | **983** |

## Sources

Sources favour official documentation and papers. Of the 983 links, 199 were selected from web search, and these include vendor and community articles. Searches used Firecrawl, and links were checked to resolve in December 2026. A gap analysis against published curricula added 20 concepts in the same month (see [`docs/GAP_ANALYSIS.md`](docs/GAP_ANALYSIS.md)). Corrections and better sources are welcome.

## Run it locally

Vite, TypeScript and React 19.

Runtime dependencies are React 19, [Motion](https://motion.dev) (only its `spring` generator, about 2 KB) and [d3-force](https://d3js.org/d3-force) (ISC, about 6 KB gzipped) for the graph layout. See [`docs/MIGRATION_V2.md`](docs/MIGRATION_V2.md) for decisions, parity results and open items. v1 is kept, unchanged, in `legacy/`, and the Pages deploy serves it at `/legacy/`.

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

## Contributing

Broken links, factual corrections, missing concepts and code changes are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

| What | Terms |
| --- | --- |
| Code | [MIT](LICENSE) |
| Written content: concept summaries, explanations and chapter introductions | [CC BY 4.0](LICENSE-CONTENT) |

Reuse of the content requires credit, for example: "AI Engineering Atlas by Sawab Sarkavri, CC BY 4.0", with a link to this repository and a note of any changes.

Neither licence covers third-party material: the linked pages and their titles, the site favicons (`data/favs.json`, also embedded in `legacy/index.html`) and the search result excerpts in `data/research/`. These remain the property of their owners.

## Author

Designed and built by **Sawab Sarkavri** ([@SawabS](https://github.com/SawabS)).

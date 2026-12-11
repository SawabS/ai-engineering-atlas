# AI Engineering Atlas

244 AI engineering concepts in nine communities (Python, LLMs, RAG, System Design, Agents, Backend, Evals, Security, Deployment), presented three ways:

- **Graph**: a Neo4j-style force graph. Category hubs, `PART_OF` and `RELATED_TO` relationships, a hover card, an inspector panel, drag-to-pin, pinch and wheel zoom, and camera fling.
- **Table**: every concept, sortable and filterable by category, level and text.
- **Read**: a Medium/Notion-style chapter per category, with a table-of-contents rail, a scroll-progress search capsule and a navigator sheet on phones.

Every concept has a summary, an explanation, cross-links and 3 to 4 official sources (854 in total), each with the site's favicon. Sources were found with a dedicated Firecrawl web search per concept, and every link was fetched to confirm it resolves (December 2026).

Designed and built by **Sawab Sarkavri** ([@SawabS](https://github.com/SawabS)).

## Repository layout

```
index.html                 built single-file app (open directly in a browser)
src/template.html          app source: CSS, markup and JS, with a /*__DATA__*/ placeholder
data/concepts_final.json   final knowledge base (concepts, levels, bodies, sources, related)
data/favs.json             base64 favicons keyed by host
data/hosts.json            source domains
data/content/*.py          authored concept content (common.py, c01_03.py, c04_05.py, c06_09.py) and chapter meta (meta.py)
data/research/             original concept list (csv/json), Firecrawl search results, link verification
scripts/load.py            validates authored content against the CSV and writes data/research/concepts.json
scripts/finalize.py        merges search results and verification into data/concepts_final.json
scripts/build.py           inlines the data into src/template.html and writes index.html
tests/                     Playwright checks (phone, tablet, desktop, themes, reduced motion, interactions)
docs/UI_UX_Design_Guide.md the "Glass & Spring" design and motion system
docs/AGENT_PROMPT.md       handoff brief for migrating to a framework and next UI work
```

## Build and test

```bash
python3 scripts/build.py                       # regenerates index.html
pip install playwright && playwright install chromium
python3 tests/t4.py                            # desktop + phone regression
python3 tests/t8.py                            # navigator, theme, dock, light mode
```

The next step is described in [`docs/AGENT_PROMPT.md`](docs/AGENT_PROMPT.md): move the app to a proper framework while keeping the data pipeline and design system.

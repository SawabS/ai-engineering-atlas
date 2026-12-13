# Contributing

Thank you for improving the atlas. Small, focused pull requests are the easiest to review.

## Report a problem

Open an issue with one of the templates: a broken link, a correction or new concept, or a bug in the app. For a factual correction, include a source that supports it.

## Change the content

`data/content/*.py` holds the authored text and sources. `data/concepts_final.json` is generated, so do not edit it by hand.

To add a concept:

1. Append a `C(...)` entry at the end of `data/content/c10_more.py`, which keeps the codes of existing concepts stable.
2. Add its row to `data/research/ai_engineering_concepts.csv`. Names in `related` must match existing concepts exactly.
3. Give it 3 to 4 sources, preferring official documentation and papers, and open each link to confirm that it resolves.
4. Do not use em or en dashes in `summary` or `body`; the loader reports them.

Then regenerate the data and commit the results:

```bash
python3 scripts/load.py
python3 scripts/finalize.py
python3 scripts/build.py
```

`load.py` should report no `missing`, `extra` or `badrel` entries.

## Change the code

```bash
npm ci
npm run dev
npm run typecheck
npx playwright install chromium
npm run test:e2e
```

CI runs the type check, the build and the Playwright suite (four widths, dark, light, reduced motion and axe) on every pull request. For visual changes, attach before and after screenshots in both themes. The design and motion rules are in [`docs/UI_UX_Design_Guide.md`](docs/UI_UX_Design_Guide.md).

## Licensing of contributions

By opening a pull request you agree that your code is released under the [MIT licence](LICENSE) and your written content under [CC BY 4.0](LICENSE-CONTENT), and that you have the right to contribute it.

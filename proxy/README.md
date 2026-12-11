# Graph API (Neo4j)

A read-only API between the Atlas site and Neo4j AuraDB. It runs as Vercel functions and keeps the
database credentials server side. It only runs the fixed, parameterised queries in `lib/atlas.mjs`.

| Endpoint | Returns |
|---|---|
| `GET /api/graph` | every `Category`, `Concept`, `Source` and `Website` node with its degree, and every relationship |
| `GET /api/path?from=<key>&to=<key>` | Neo4j `shortestPath` between two node keys (`c-…`, `k:…`, `s:…`, `w:…`) |
| `GET /api/health` | `{ ok: true }` when the database answers |

Responses are cached at the edge for an hour, and the last good copy is served for up to a week when
Aura is paused or unreachable (`stale-if-error`). The data is public and read-only, so CORS allows any
origin (`*`). A per-origin header would not work with the edge cache, because Vercel's CDN ignores
`Vary: Origin`. The address to use is the production domain; per-deployment URLs sit behind Vercel's
deployment protection.

## Set up

1. Create a free AuraDB instance at https://console.neo4j.io and save the credentials file.
2. In the repository root, copy `.env.neo4j.example` to `.env.neo4j` (gitignored) and fill it in.
3. `npm run graph:load` loads `data/` into Aura (idempotent; run it again after `data/` changes).
4. Run `npx vercel login` once, then `bash scripts/neo4j/deploy-proxy.sh`. The script links this
   folder to a Vercel project, sets `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD` and `NEO4J_DATABASE`
   from `.env.neo4j` (each value goes in on stdin and is never printed), deploys to production, checks
   `/api/health` and prints the API address.
   Deploying with the CLI from inside this repository also connects the GitHub repo to the Vercel
   project, and Vercel would then build the repository root (the site, which has no `api/`) as the
   API's production on every push. The root `vercel.json` turns those git deployments off, so the API
   only changes when this script runs.
5. Set the repository variable `ATLAS_GRAPH_API` to `https://<project>.vercel.app/api`. The Pages build
   passes it to the site as `VITE_GRAPH_API`.

Locally, `npm run graph:api` serves the same handlers on http://127.0.0.1:8787/api from `.env.neo4j`,
and `npm run dev` proxies `/api` to it. `node scripts/neo4j/check.mjs` compares what Neo4j returns with `data/`.

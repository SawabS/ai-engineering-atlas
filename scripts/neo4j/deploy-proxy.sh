#!/usr/bin/env bash
# Deploys proxy/ (the read-only Neo4j graph API) to Vercel and prints its /api address.
# Needs `npx vercel login` once. Reads NEO4J_* from .env.neo4j and hands each value to Vercel on
# stdin, so no secret is printed or put on a command line.
#   bash scripts/neo4j/deploy-proxy.sh            deploy to production
set -euo pipefail
cd "$(dirname "$0")/../.."
ENV_FILE=.env.neo4j
VERCEL="npx --yes vercel@latest"
[ -f "$ENV_FILE" ] || { echo "missing $ENV_FILE (copy .env.neo4j.example)"; exit 1; }
$VERCEL whoami >/dev/null 2>&1 || { echo "not logged in: run  npx vercel login"; exit 1; }

cd proxy
# link (or create) the Vercel project for this folder
[ -f .vercel/project.json ] || $VERCEL link --yes --project ai-engineering-atlas-graph >/dev/null

value() { grep -E "^$1=" "../$ENV_FILE" | head -1 | cut -d= -f2- | sed -E "s/^['\"](.*)['\"]$/\1/"; }
for name in NEO4J_URI NEO4J_USERNAME NEO4J_PASSWORD NEO4J_DATABASE; do
  v="$(value "$name")"
  [ -n "$v" ] || continue
  $VERCEL env rm "$name" production --yes >/dev/null 2>&1 || true
  printf '%s' "$v" | $VERCEL env add "$name" production >/dev/null
  echo "set $name"
done

url="$($VERCEL deploy --prod --yes 2>/dev/null | tail -1)"
echo "deployed: $url"
code="$(curl -s -o /dev/null -m 30 -w '%{http_code}' "$url/api/health" || true)"
echo "health: $code"
echo "graph API: $url/api"

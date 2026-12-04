#!/usr/bin/env bash
# Guarded deploy (Amogh, 3 Dec). Deploys ONLY a committed, pushed commit with passing CI.
#  1. build that commit from a clean export (git archive) and run the browser smoke test on it
#  2. deploy it to Vercel WITHOUT switching production (--skip-domain)
#     - if VERCEL_AUTOMATION_BYPASS_SECRET is set (env or gitignored .env.deploy), smoke that URL too;
#       without it the URL sits behind Vercel login and step 1 stands in for it
#  3. promote it to production
#  4. check production serves the hash and passes the smoke test; otherwise roll back
#     to the previous production deployment automatically and say so.
#  --local-ci <logfile> (4 Dec, GitHub Actions not starting jobs): instead of a passing hosted CI run, a full local
#     run by scripts/local-ci.sh whose log names HEAD and ends "LOCAL CI: ALL PASSED <HEAD>". Everything else as before.
set -euo pipefail
LOCAL_CI=""
if [ "${1:-}" = "--local-ci" ]; then LOCAL_CI=$(cd "$(dirname "${2:?--local-ci needs a log file}")" && pwd)/$(basename "$2"); fi
cd "$(git rev-parse --show-toplevel)"
ROOT=$PWD
SCOPE=amoghggs-projects
DOMAIN=https://assignment.amoghbajpai.com
[ -f .env.deploy ] && set -a && . ./.env.deploy && set +a
if [ -n "$(git status --porcelain)" ]; then echo "REFUSED: uncommitted or untracked changes"; git status --short; exit 1; fi
BRANCH=$(git rev-parse --abbrev-ref HEAD)
HASH=$(git rev-parse HEAD)
git fetch -q origin
if [ "$(git rev-parse "origin/$BRANCH" 2>/dev/null)" != "$HASH" ]; then echo "REFUSED: $HASH is not what origin/$BRANCH points to. Push first."; exit 1; fi
if [ -n "$LOCAL_CI" ]; then
  [ -f "$LOCAL_CI" ] || { echo "REFUSED: no local CI log at $LOCAL_CI"; exit 1; }
  [ "$(head -1 "$LOCAL_CI")" = "hash: $HASH" ] || { echo "REFUSED: the local CI log is for '$(head -1 "$LOCAL_CI")', not $HASH"; exit 1; }
  [ "$(tail -1 "$LOCAL_CI")" = "LOCAL CI: ALL PASSED $HASH" ] || { echo "REFUSED: the local CI log does not end in an all-passed summary for $HASH"; exit 1; }
  echo "local CI: $LOCAL_CI passed on $HASH"
fi
CI=0
[ -n "$LOCAL_CI" ] && CI=local
for i in 1 2 3 4 5 6; do
  [ -n "$LOCAL_CI" ] && break  # the runs list lags a few seconds behind a finished run
  CI=$(gh api "repos/amoghgg/bangkok-envelope/actions/runs?head_sha=$HASH&status=success" -q '.total_count')
  [ "$CI" != "0" ] && break; sleep 5
done
if [ "$CI" = "0" ]; then echo "REFUSED: no passing CI run for $HASH. Run scripts/push.sh first."; exit 1; fi

DIR=$(mktemp -d); PREVIEW_PID=""
cleanup() { [ -n "$PREVIEW_PID" ] && kill "$PREVIEW_PID" 2>/dev/null || true; rm -rf "$DIR"; }
trap cleanup EXIT
git archive "$HASH" | tar -x -C "$DIR"

echo "== 1. build $HASH from a clean export and smoke-test it"
( cd "$DIR" && npm ci --silent >/dev/null 2>&1 && VITE_COMMIT="$HASH" VITE_BRANCH="$BRANCH" npm run build >/dev/null )
PORT=4391
( cd "$DIR" && exec npx vite preview --port $PORT --strictPort --bypass-lock >/dev/null 2>&1 ) & PREVIEW_PID=$!
for i in $(seq 1 30); do curl -s -o /dev/null "http://localhost:$PORT/" && break; sleep 1; done
if ! node "$ROOT/e2e/smoke.mjs" "http://localhost:$PORT"; then echo "REFUSED: smoke test failed on the build of $HASH. Production unchanged."; exit 1; fi
kill "$PREVIEW_PID" 2>/dev/null || true; PREVIEW_PID=""
rm -rf "$DIR/node_modules" "$DIR/dist"

echo "== 2. deploy without switching production"
PREV=$(vercel inspect "${DOMAIN#https://}" --scope $SCOPE 2>&1 | sed -n 's/^ *url[[:space:]]*\(https:[^ ]*\).*/\1/p' | head -1)
echo "previous production deployment: ${PREV:-unknown}"
mkdir -p "$DIR/.vercel" && cp .vercel/project.json "$DIR/.vercel/"
URL=$( cd "$DIR" && vercel deploy --prod --skip-domain --yes --scope $SCOPE \
    --build-env VITE_COMMIT="$HASH" --build-env VITE_BRANCH="$BRANCH" 2>/dev/null | grep -Eo 'https://[^ ]+\.vercel\.app' | tail -1 )
if [ -z "$URL" ]; then echo "REFUSED: deploy produced no URL. Production unchanged."; exit 1; fi
echo "candidate deployment: $URL"
if [ -n "${VERCEL_AUTOMATION_BYPASS_SECRET:-}" ]; then
  if ! node "$ROOT/e2e/smoke.mjs" "$URL"; then echo "REFUSED: smoke test failed on $URL. Production unchanged."; exit 1; fi
else
  echo "candidate URL is behind Vercel login (no VERCEL_AUTOMATION_BYPASS_SECRET); step 1 tested the same commit's build"
fi

echo "== 3. switch production"
vercel promote "$URL" --yes --scope $SCOPE >/dev/null 2>&1 || { echo "promote failed. Production unchanged."; exit 1; }

echo "== 4. check production"
rollback() {
  echo "PRODUCTION CHECK FAILED: $1"
  if [ -n "$PREV" ]; then
    if vercel promote "$PREV" --yes --scope $SCOPE >/dev/null 2>&1; then
      echo "ROLLED BACK production to $PREV"
      for i in $(seq 1 12); do
        NOW=$(curl -s "$DOMAIN/?nocache=$(date +%s)" | sed -n 's/.*name="build-commit" content="\([^"]*\)".*/\1/p')
        [ "$NOW" != "$HASH" ] && break; sleep 5
      done
      echo "production now serves ${NOW:-unknown}"
    else echo "ROLLBACK FAILED: restore $PREV by hand"; fi
  else echo "ROLLBACK NOT POSSIBLE: previous deployment unknown"; fi
  exit 1
}
LIVE=""
for i in $(seq 1 12); do
  LIVE=$(curl -s "$DOMAIN/?nocache=$(date +%s)" | sed -n 's/.*name="build-commit" content="\([^"]*\)".*/\1/p')
  [ "$LIVE" = "$HASH" ] && break; sleep 5
done
[ "$LIVE" = "$HASH" ] || rollback "live page says '$LIVE', expected $HASH"
# Rollback drill (pillar 1b): DEPLOY_DRILL_FAIL_PROD_CHECK=1 forces this check to fail once.
if [ "${DEPLOY_DRILL_FAIL_PROD_CHECK:-}" = "1" ]; then rollback "DRILL: post-switch production check forced to fail"; fi
node "$ROOT/e2e/smoke.mjs" "$DOMAIN" || rollback "smoke test failed on $DOMAIN"
echo "production serves $HASH from $BRANCH"

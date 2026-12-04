#!/usr/bin/env bash
# Full local CI (4 Dec): GitHub Actions stopped starting jobs (billing), so the final builds are verified here.
# Runs exactly what .github/workflows/ci.yml runs on main, on a clean checkout of one commit:
#   typecheck, the test-split check, vitest on the ui and engine lists, property.test.ts in 5 slices of 100 seeds
#   (500), limit.test.ts in 3 slices of 100 plots (300), build, and every browser test incl. routes.mjs.
# Usage: scripts/local-ci.sh [commit]   (default HEAD). Writes docs/evidence/local-ci-<hash>.log.
# The log's first line names the hash; it ends "LOCAL CI: ALL PASSED <hash>" only if every step passed.
# The known flaky smoke test (LIMITATIONS 7) is re-run alone up to twice, and each re-run is recorded.
set -uo pipefail
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"
HASH=$(git rev-parse "${1:-HEAD}")
LOG="$ROOT/docs/evidence/local-ci-${HASH:0:7}.log"; mkdir -p "$ROOT/docs/evidence"
WT=$(mktemp -d)/wt; FAILS=0; PREVIEW=""
cleanup() { [ -n "$PREVIEW" ] && kill "$PREVIEW" 2>/dev/null; cd "$ROOT"; git worktree remove --force "$WT" >/dev/null 2>&1; }
trap cleanup EXIT
exec > >(tee "$LOG") 2>&1
echo "hash: $HASH"
echo "start: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "node: $(node -v)  machine: $(uname -sm), $(sysctl -n hw.ncpu 2>/dev/null) cores"
git worktree add --detach "$WT" "$HASH" >/dev/null 2>&1 || { echo "worktree failed"; exit 1; }
cd "$WT"
step() { local name=$1; shift; echo; echo "== $name ($(date +%H:%M:%S))"; if "$@"; then echo "-- PASS: $name"; else echo "-- FAIL: $name"; FAILS=$((FAILS+1)); fi; }
step "npm ci" npm ci --no-audit --no-fund
step "typecheck" npm run typecheck
step "test split covers every test file exactly once" ./scripts/ci-split.sh check
echo "test files in the repo: $(git ls-files '*.test.ts' '*.test.tsx' | grep -c .)"
step "vitest: ui list" npx vitest run $(./scripts/ci-split.sh ui)
step "vitest: engine list" npx vitest run $(./scripts/ci-split.sh engine)
echo; echo "== property (5 x 100 seeds) and limit (3 x 100 plots), in parallel ($(date +%H:%M:%S))"
P=$(mktemp -d); pids=()
for b in 0 100 200 300 400; do PROPERTY_N=100 PROPERTY_SEED_BASE=$b npx vitest run src/engine/__tests__/property.test.ts > "$P/property-$b.txt" 2>&1 & pids+=("$!:property seeds after $b:$P/property-$b.txt"); done
for f in 0 100 200; do LIMIT_FROM=$f LIMIT_N=100 npx vitest run src/engine/__tests__/limit.test.ts > "$P/limit-$f.txt" 2>&1 & pids+=("$!:limit plots from $f:$P/limit-$f.txt"); done
for e in "${pids[@]}"; do pid=${e%%:*}; rest=${e#*:}; name=${rest%%:*}; out=${rest#*:}
  echo; echo "-- $name"; if wait "$pid"; then cat "$out"; echo "-- PASS: $name"; else cat "$out"; echo "-- FAIL: $name"; FAILS=$((FAILS+1)); fi; done
step "build" env VITE_COMMIT="$HASH" npm run build
echo; echo "== browser tests on the local build ($(date +%H:%M:%S))"
npx vite preview --port 4173 --strictPort >/dev/null 2>&1 & PREVIEW=$!
for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:4173/ && break; sleep 1; done
for t in smoke drawing road build result design routes use-toggle details; do
  echo; echo "-- e2e/$t.mjs ($(date +%H:%M:%S))"
  if node "e2e/$t.mjs" http://localhost:4173; then echo "-- PASS: e2e/$t.mjs"; continue; fi
  ok=0
  if [ "$t" = smoke ]; then for r in 1 2; do
    echo "-- RE-RUN $r of the known flaky smoke test alone (LIMITATIONS 7)"
    if node "e2e/$t.mjs" http://localhost:4173; then echo "-- PASS on re-run $r: e2e/$t.mjs"; ok=1; break; fi
  done; fi
  [ $ok = 1 ] || { echo "-- FAIL: e2e/$t.mjs"; FAILS=$((FAILS+1)); }
done
echo
echo "end: $(date '+%Y-%m-%d %H:%M:%S %Z')"
if [ $FAILS = 0 ]; then echo "LOCAL CI: ALL PASSED $HASH"; else echo "LOCAL CI: $FAILS FAILED $HASH"; exit 1; fi

#!/usr/bin/env bash
# Deploy ONLY a committed, pushed commit (Amogh, 3 Dec). Never the working tree.
# Builds from a clean export of HEAD (git archive), stamps the hash and branch
# into the page, and checks that the live page carries that hash.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain)" ]; then echo "REFUSED: uncommitted or untracked changes"; git status --short; exit 1; fi
BRANCH=$(git rev-parse --abbrev-ref HEAD)
HASH=$(git rev-parse HEAD)
git fetch -q origin
if [ "$(git rev-parse "origin/$BRANCH" 2>/dev/null)" != "$HASH" ]; then echo "REFUSED: $HASH is not what origin/$BRANCH points to. Push first."; exit 1; fi
CI=0
for i in 1 2 3 4 5 6; do  # the runs list lags a few seconds behind a finished run
  CI=$(gh api "repos/amoghgg/bangkok-envelope/actions/runs?head_sha=$HASH&status=success" -q '.total_count')
  [ "$CI" != "0" ] && break; sleep 5
done
if [ "$CI" = "0" ]; then echo "REFUSED: no passing CI run for $HASH. Run scripts/push.sh first."; exit 1; fi
DIR=$(mktemp -d)
git archive "$HASH" | tar -x -C "$DIR"
mkdir -p "$DIR/.vercel" && cp .vercel/project.json "$DIR/.vercel/"
( cd "$DIR" && vercel deploy --prod --yes --scope amoghggs-projects \
    --build-env VITE_COMMIT="$HASH" --build-env VITE_BRANCH="$BRANCH" ) | tail -1
rm -rf "$DIR"
LIVE=$(curl -s "https://assignment.amoghbajpai.com/?nocache=$(date +%s)" | sed -n 's/.*name="build-commit" content="\([^"]*\)".*/\1/p')
if [ "$LIVE" != "$HASH" ]; then echo "MISMATCH: live page says '$LIVE', expected $HASH"; exit 1; fi
echo "production serves $HASH from $BRANCH"

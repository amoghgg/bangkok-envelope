#!/usr/bin/env bash
# State block for every report (Amogh, 3 Dec): production, branches, CI, local work.
set -euo pipefail
cd "$(dirname "$0")/.."
git fetch -q origin
LIVE=$(curl -s https://assignment.amoghbajpai.com | sed -n 's/.*name="build-commit" content="\([^"]*\)".*/\1/p')
LIVEB=$(curl -s https://assignment.amoghbajpai.com | sed -n 's/.*name="build-branch" content="\([^"]*\)".*/\1/p')
echo "production: ${LIVE:-unknown} from ${LIVEB:-unknown}"
for b in $(git for-each-ref --format='%(refname:short)' refs/remotes/origin | grep -v HEAD | grep -vx origin); do
  h=$(git rev-parse --short "$b")
  inN=$(git merge-base --is-ancestor "$b" origin/night-work && echo yes || echo no)
  inM=$(git merge-base --is-ancestor "$b" origin/main && echo yes || echo no)
  echo "branch ${b#origin/}: head $h; in night-work: $inN; in main: $inM"
done
BR=$(git rev-parse --abbrev-ref HEAD)
HEAD_SHA=$(git rev-parse HEAD)
CI=$(gh api "repos/amoghgg/bangkok-envelope/actions/runs?head_sha=$HEAD_SHA" -q '.workflow_runs[0] | "\(.status) \(.conclusion // "-")"' 2>/dev/null || echo "unknown")
echo "CI on $BR head $(git rev-parse --short HEAD): ${CI:-no run}"
DIRTY=$([ -n "$(git status --porcelain)" ] && echo yes || echo no)
UNPUSHED=$([ "$(git rev-parse "origin/$BR" 2>/dev/null)" != "$HEAD_SHA" ] && echo yes || echo no)
echo "uncommitted work: $DIRTY; unpushed commits on $BR: $UNPUSHED"

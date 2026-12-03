#!/usr/bin/env bash
# Push the current branch and run CI on exactly that commit.
# Push events have not been starting Actions runs on this repo (3 Dec, cause
# unknown), so CI is started by workflow_dispatch and waited for here.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
BRANCH=$(git rev-parse --abbrev-ref HEAD)
HASH=$(git rev-parse HEAD)
REPO=amoghgg/bangkok-envelope
git push -q origin "$BRANCH"
gh workflow run ci.yml -R "$REPO" --ref "$BRANCH" >/dev/null
for i in $(seq 1 30); do
  ID=$(gh api "repos/$REPO/actions/runs?head_sha=$HASH" -q '.workflow_runs[0].id // empty')
  [ -n "$ID" ] && break; sleep 2
done
[ -n "${ID:-}" ] || { echo "CI run for $HASH did not start"; exit 1; }
gh run watch "$ID" -R "$REPO" --interval 30 --exit-status >/dev/null 2>&1 && R=success || R=failure
gh api "repos/$REPO/actions/runs/$ID/jobs" -q '.jobs[] | "  \(.conclusion)\t\(.name) (\(if .completed_at then (((.completed_at|fromdate) - (.started_at|fromdate))/60|floor|tostring) + " min" else "running" end))"'
echo "CI $R for $HASH on $BRANCH: https://github.com/$REPO/actions/runs/$ID"
[ "$R" = success ]

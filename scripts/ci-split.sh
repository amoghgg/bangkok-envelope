#!/usr/bin/env bash
# CI (4 Dec): splits the vitest files between the always-run "ui" job and the path-filtered "engine" jobs.
#   ci-split.sh engine   pure engine test files: under src/engine/__tests__ and reading nothing outside the engine
#   ci-split.sh ui       every other test file (property.test.ts and limit.test.ts have their own jobs)
#   ci-split.sh check    fails unless ui + engine + the two = every test file, each exactly once
# In doubt a file goes to "ui", which runs on every push: any mention of ui/, map/, state/, App, e2e/, scripts/,
# docs/, data/, public/ or a file read (readFileSync, import.meta.url) makes it a ui file.
set -euo pipefail
cd "$(dirname "$0")/.."
all=$(git ls-files '*.test.ts' '*.test.tsx' | sort)
own='src/engine/__tests__/property.test.ts
src/engine/__tests__/limit.test.ts'
rest=$(comm -23 <(echo "$all") <(echo "$own" | sort))
engine=$(echo "$rest" | grep '^src/engine/__tests__/' | while read -r f; do
  grep -qE "(^|[^a-zA-Z])(ui|map|state|e2e|scripts|docs|data|public)/|App\.tsx|readFileSync|import\.meta\.url" "$f" || echo "$f"
done | sort)
ui=$(comm -23 <(echo "$rest") <(echo "$engine"))
case "${1:-}" in
  engine) echo "$engine" ;;
  ui) echo "$ui" ;;
  check)
    n_all=$(echo "$all" | grep -c .); n_e=$(echo "$engine" | grep -c .); n_u=$(echo "$ui" | grep -c .)
    dup=$(printf '%s\n%s\n%s\n' "$engine" "$ui" "$own" | sort | uniq -d)
    echo "test files: $n_all = ui $n_u + engine $n_e + property + limit"
    [ -z "$dup" ] && [ $((n_e + n_u + 2)) -eq "$n_all" ] || { echo "split is not exact"; echo "$dup"; exit 1; } ;;
  *) echo "usage: ci-split.sh engine|ui|check" >&2; exit 2 ;;
esac

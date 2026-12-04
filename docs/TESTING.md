# Testing

The layers of verification, with the numbers each one produced and how to run it.
Numbers marked **run 3 Dec 2026** were produced on commit 75a758d for this document.
Other numbers come from the record named beside them.

All commands need Node from nvm on the author's machine:
`export PATH=~/.nvm/versions/node/v25.6.0/bin:$PATH` (CLAUDE.md).

## Summary

| Layer | What it proves | Result | Record |
|---|---|---|---|
| Whole suite | Everything below that runs in `npm run test` | 472 passed, 4 skipped, 71 files, 166 s (run 3 Dec 2026) | this page |
| Golden cases | Hand-worked plots give the hand-worked numbers | 7 cases | `src/engine/__tests__/cases.json` |
| Threshold cases | Each legal line on both sides | 68 cases | `cases.json` |
| Property tests | Eight invariants on random plots | 500 plots in the suite; 15,000 in the large sweep, all passed (run 3 Dec 2026) | `property.test.ts` |
| Break-it proof | Each module's tests catch a deliberate one-line bug | 7 modules; 4 needed new tests | NIGHT-REPORT.md §B, `docs/night/proof-*.txt` |
| Independent review | A fresh session attacked the engine | 16 findings, 33 failing tests, all resolved | `docs/review/findings.md`, REVIEW-FIXES.md |
| Edge-case coverage | Each row of EDGE-CASES.md has a test | 23 covered, 17 partly, 15 not covered (at 15d42e5) | EDGE-CASES-COVERAGE.md |
| Dead ends | Every "nothing to show" says why and what to change | 24 reasons, one test each | `src/ui/__tests__/dead-ends.test.ts` |
| Smoke test | The built page loads, computes and draws | runs in CI and in every deploy | `e2e/smoke.mjs` |
| Deploy guard | Nothing untested reaches production | 2 real refusals recorded or claimed; see below | `scripts/deploy.sh` |
| Frame rate | Orbit at 1366 × 768 | 60 fps, worst frame 17.7 ms (Apple M5) | `docs/review-fixes/fps-3d.json` |

## 1. The whole suite

```
npm ci
npm run test
```

Result on 75a758d, run 3 Dec 2026:

```
 Test Files  67 passed | 4 skipped (71)
      Tests  472 passed | 4 skipped (476)
   Duration  166.42s
```

The 4 skipped tests are the on-demand scripts in `scripts/` that only run when an
environment variable is set: `findplot.test.ts` (ROADLINES), `trace.test.ts`
(TRACE_OUT), `scenarios.test.ts` (SCENARIOS), `soi39-review.test.ts` (SOI39).

CI (`.github/workflows/ci.yml`) runs `npm run typecheck`, `npm run test`,
`npm run build` and the smoke test on every push. `scripts/state.sh` reported CI
"completed success" on 75a758d (run 3 Dec 2026).

## 2. Golden cases

Seven plots worked by hand in GEOMETRY.md and `src/engine/__tests__/cases.notes.md`,
stored in `cases.json`: A (40 × 60 m, 12 m road), B (same plot, 8 m road), C-height,
C-area, D-no-station, D-station (office), E (8 × 30 m top floor). Each states the
numbers the engine must give and the rules the design must fail. A separate test
(`golden-fails.test.ts`, e6f65f6) asserts each golden design fails exactly the rules
its case names.

AI sessions may not edit `cases.json` (CLAUDE.md). Each edit was a ruling with its own
commit and diff in `docs/review-fixes/` (c0b7f03, 7f1c8ce, 4f8f3e8).

```
npx vitest run src/engine/__tests__/golden.test.ts src/engine/__tests__/golden-fails.test.ts
```

## 3. Threshold cases

68 cases in `cases.json`, run by `thresholds.test.ts`. They sit on each legal line:
22.99 / 23.00 m; 9,999 / 10,000 m²; 30,000 / 30,001 m²; roads 5.99, 6, 9.99, 10, 20,
20.01 m; frontage 11.9 m; overrun counted and not counted; planted ground with surface
parking; basement distance.

```
npx vitest run src/engine/__tests__/thresholds.test.ts
```

## 4. Property tests, including the 15,000-plot run

`src/engine/__tests__/property.test.ts` draws seeded random plots (rectangles, skewed
quads, L-shapes, any rotation, road widths at every threshold) and checks on each:

1. only planning outcomes (`null`, `no-footprint`, `no-legal-design`), never a
   calculation error;
2. the capacity names the smallest of its own limits;
3. design A has at least B's floor area (within 1 m²); a lone design says why;
4. no offered design has a failing row, and no row passes with nothing measured;
5. class equals `classify(height, floor area)`;
6. floor area within FAR; on a road under 10 m, neither high-rise nor extra-large;
7. height = floors × 3 + 3, and every floor inside the plot;
8. every floor corner under the 2:1 line, computed from the road geometry, not the
   engine's own frame; the same result when computed again (every tenth plot).

The suite runs 500 plots. The two clipping failures it found (seeds 130 and 169)
were fixed at the cause in 71f9cb9.

The large sweep runs 5,000 plots on each of three new seed bases:

```
PROPERTY_N=5000 PROPERTY_SEED_BASE=100000 npx vitest run src/engine/__tests__/property.test.ts
PROPERTY_N=5000 PROPERTY_SEED_BASE=200000 npx vitest run src/engine/__tests__/property.test.ts
PROPERTY_N=5000 PROPERTY_SEED_BASE=300000 npx vitest run src/engine/__tests__/property.test.ts
```

STATUS.md records the first run (pillar 1a, before d924861): 15,000 plots, 25,736
designs, zero calculation errors. Its logs were in a session scratchpad and are not
in the repo.

Re-run on 75a758d, 3 Dec 2026, three runs in parallel on an Apple M5:

| Seed base | Plots | Tests | Duration |
|---|---|---|---|
| 100000 | 5,000 | 101 passed (101) | 2,118 s |
| 200000 | 5,000 | 101 passed (101) | 2,123 s |
| 300000 | 5,000 | 101 passed (101) | 2,106 s |

Every one of the 15,000 plots met all eight invariants, so none ended in a calculation
error (invariant 1 fails the batch on the first one). The design count was not captured
in this run: the summary is a `console.log` that Vitest does not print for a passing
test. To capture it, add `PROPERTY_OUT=<file>` to each command; the summary line is
then appended to that file.

## 5. Break-it proof (mutation by hand)

Decision 24 in DECISIONS.md: keep the first engine and prove its tests. For each of
seven modules a one-line bug was put in, the suite run, the code restored, and the
suite run again (NIGHT-REPORT.md §B; full logs in `docs/night/proof-*.txt`).

| Module | Mutation | Caught by the existing tests? | Then |
|---|---|---|---|
| footprint | drop the discs at reflex corners | no | L-plot test added; it found a real bug (inscribed 16-gon, 2.94 m on a 3 m line, AI-MISSES 47) |
| height field | half the road width in the limit | indirectly (design search) | direct height tests added |
| floor slices | remove the per-floor coverage cap | no | slice tests with hand arithmetic (11,203 broken vs 10,080) |
| classifier | `>= 23` to `> 23` | yes (T-h-2300, T-os-large) | none needed |
| checks | always pass; road setback measures the side distance | first yes, second no | row-by-row check tests |
| design search | widen the 2% band (a no-op); reverse the ranking | second yes, after new search tests | search tests |
| compute | origin returned as [0, 0] | no | placement test on the drawn plot |

## 6. Independent review

A fresh session reviewed night-work at 29663d3. It changed nothing in `src/` or
rules.json, and wrote a failing test for each finding (branch `review-findings`).
Result on 29663d3: 33 tests failed (the findings), 23 passed (6 preconditions and 17
boundary attacks the engine survived).

Findings by severity (docs/review/findings.md):

| Severity | Count | Findings |
|---|---|---|
| False pass | 3 | F1 parking that cannot fit reads pass; F2 a lane behind the plot never reaches the height line; F3 a zigzag frontage passes 12 m on 11.79 m |
| False pass (latent) | 1 | F5 roof-deck square accepts a U-shaped plate |
| Misleading | 9 | M1 about 60% of orientations lose a footprint; M2 capacity names the wrong limit; M3 a bent side reads zero frontage; R1 22.996 m shown as 23.0; M4 hotel told "no design passes"; M5 corner plot computed; M10 dropped candidates hidden; M6 rule off not shown on the design; M7 2,000 m² parking line basis |
| Misleading (latent) | 2 rows | P1 to P3 legal numbers typed in `src/`; M9 a long road line wipes the footprint |
| Cosmetic | 1 | M8 "basement included" with no basement modelled |

All were fixed or resolved by ruling; each fix has its commit and before/after in
REVIEW-FIXES.md. Six review tests were edited under explicit rulings; their old and
new assertions are listed there.

```
npx vitest run src/engine/__tests__/adversarial src/state/__tests__/adversarial src/ui/__tests__/adversarial
```

**Second reviewer pass:** see the placeholder in README.md. Its verdict is not written
here.

## 7. Smoke test

`e2e/smoke.mjs` (Playwright, Chromium) opens a URL and fails on any page or console
error, or if there is no result, no design drawn, or an empty panel. It also fails if
the opening example shows a road warning (d924861), and requires the warning when Soi
39 is opened after the first example (d4b3d9d).

```
npm run build
npx vite preview --port 4173 --strictPort &
npm run smoke -- http://localhost:4173
```

A Playwright run against production at f3ba796 covered the presets, Replay, the Soi 39
scenarios, the second road, the near-road warning and "Not a public road", with no page
errors (`docs/review-fixes/playwright-production/run.txt`).

## 8. Deploy guard and its catches

`scripts/deploy.sh` refuses uncommitted or unpushed work and any commit without a
passing CI run; builds the commit from `git archive`; smoke-tests that build; deploys
without switching the domain; promotes; checks that production serves the hash and
passes the smoke test; and rolls back automatically if not.

Recorded catches:

1. **fd46439 opened blocked.** The first road-through-the-plot check (fd46439) treated
   a mapped road along an edge of the opening example as a road through the plot, so the
   example opened blocked. The smoke guard
   caught it before production; fixed in 6542c8b (commit message: "the smoke guard
   caught fd46439 opening blocked").
2. **Second catch: not identified with certainty.** The git log records d4b3d9d (Soi
   39 opened without its road warning after a preset jump), but that commit added the
   smoke check at the same time as the fix ("fails 3/3 on the old code"), so it reads
   as a guard added for a bug found another way. See the "could not verify" list in the
   pass report.

Proofs:

- **Render-loop proof** (deliberate, branch `throwaway/render-loop-proof`, d86cf4f):
  8965a80's selector put back. CI run 47062775036 passed typecheck, tests and build,
  and failed the smoke step on React error #185; `deploy.sh` refused the commit
  (`docs/review-fixes/deploy-guard-proof.md`).
- **Rollback drill** (c585873): `DEPLOY_DRILL_FAIL_PROD_CHECK=1 ./scripts/deploy.sh`
  forced the post-switch check to fail; production rolled back to df4602d
  automatically (`docs/review-fixes/rollback-drill.md`).

Known gap: the candidate URL is not smoke-tested, because Vercel preview URLs sit
behind login. Step 1 tests a clean build of the same commit instead (STATUS.md,
deviation).

## 9. The production outage

- **What:** 8965a80 crashed on load in production with React error #185 (maximum
  update depth). A zustand selector in the map-road warning built a new array on every
  store read.
- **When:** live from about 12:35 to 12:41 IST on 3 Dec, about six minutes (STATUS.md).
- **Fix:** 1696e10 wrapped the selector in `useShallow`.
- **Why CI missed it:** no unit test rendered `App`.
- **What changed afterwards:**
  - the Playwright smoke test runs in CI and in `deploy.sh` on a clean build before
    any deploy (ea84d33);
  - the guard was proven by reintroducing the bug (1f78c40);
  - automatic rollback, with a drill switch, was added and exercised (c585873,
    6e89a21);
  - every report opens with `scripts/state.sh` (production hash and branch, branch
    containment, CI, local state).

## 10. Frame rate

`e2e/fps.cjs` orbits the camera (0.6° per frame for 6 s) over the Soi 35 example with
design A and the allowed space at 1366 × 768. Result: 60.0 fps, worst frame 17.7 ms,
ANGLE Metal on an Apple M5, headed Chrome for Testing (`docs/review-fixes/fps-3d.json`,
3 Dec). Not measured on other hardware.

## 11. Hand checks of the examples

Each bundled example has five figures worked by hand beside the engine's (PRESETS.md).
TRACEABILITY.md maps every number on screen for the two Soi 35 examples to its
rules.json id, generated from live results:

```
TRACE_OUT=docs/TRACEABILITY.md npx vitest run scripts/trace.test.ts
```

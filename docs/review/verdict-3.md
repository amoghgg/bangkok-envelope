**Verdict: No, not yet. S1 and S4–S15 hold, but S2 and S3 are only closed for a single jump: dragging the plot with the mouse at street zoom keeps every "not a public road", marked-road and road-through answer, and the front road width is never cleared on a drag (V1, V2, both reproduced on production). Fix those two, then V3/V4 (the road named alone as the limit).**

# Independent review, third pass: verification of REVIEW-2-FIXES

Reviewed: `night-work` at `b750cf5` (REVIEW-2-FIXES.md says production serves `ccab083`, the same code;
the two live checks below were run against https://assignment.amoghbajpai.com on 3 Dec).
Branch `review-findings-3` is `b750cf5` plus files under `docs/review/` and `src/**/__tests__/adversarial/`
only. Nothing else was changed. Nothing was deployed.

Run the review tests with:

    npx vitest run src/engine/__tests__/adversarial src/state/__tests__/adversarial src/ui/__tests__/adversarial

New files: `src/engine/__tests__/adversarial/third-pass.test.ts`, `src/state/__tests__/adversarial/third-pass.test.ts`,
`src/ui/__tests__/adversarial/third-pass.test.tsx`, the opt-in sweep `sweep-limits.test.ts`, and in `docs/review/`:
`limits-300.txt`, `live-drag-probe.mjs`, `live-drag-3*.json/png`.

## 1. My tests pass unedited

- `git diff 956421c b750cf5` on my files: the second-pass files (`second-pass.test.ts`, `.tsx`, `live-vs-engine.test.ts`,
  the two sweeps, `helpers.ts`) are **byte-for-byte unchanged**.
- Two first-pass files were changed, each in a declared `ruling:` commit:
  - `false-pass.test.ts`: 16dc8c8, the ruling-4 test loosened from provided = required to "required ≤ provided ≤
    required + 1, spare space stated on the row" (ruling A); c7ad83d added the restored 150-flat and parking-value tests.
  - `app-path.test.ts`: 06815ef, the restored lane test.
- On `b750cf5`: `npm run typecheck` exits 0. My tests: **89 pass, 0 fail**, 2 sweeps skipped (as before, opt-in).
- My one-line cast fix (`956421c`) was merged unchanged.

## 2. The three restored tests fail against their original defects

Run against the code that had each defect, not only the builder's injected ones
(`docs/review-fixes/restored-tests-red.txt`).

| Test (commit) | Run against | Result |
|---|---|---|
| Design B difference, `search.test.ts` (8108381) | night-work `29663d3`, the code of review 1 | **fails**: B 6 floors, plate 1,680 vs A's 1,672 m², planted 720 vs 728: no meaningful difference |
| 150 flats entered, `false-pass.test.ts` (c7ad83d) | `29663d3` (F1 defect) | **fails**: a design offered with 4,200 m² of non-parking floor area for 150 flats (needs 9,000) |
| Parking required as a value, same commit | `75a758d` (S6 defect) | **fails**: 20 m² flats, expected 30 spaces, engine 175 |
| Lane behind the plot, `app-path.test.ts` (06815ef) | `b750cf5` with the defect re-made three ways (the map-road detection did not exist at `29663d3`) | **fails** each time: height check ignores the near-road flag (`pass` not `manual`); the store never passes the flag (`pass`); the detection finds nothing (`[]` does not include edge 2) |

All three restored tests now assert on values and statuses, so they no longer depend on the wording on screen.
One thing they gave up: the restored lane test no longer checks that the warning is shown on screen (it asserted
"The map shows a road along edge N" before). The panel's wording is covered by S1 and `verdict.test.ts`; the
warning's own text is not covered by any test.

## 3. S1–S5 re-attacked with new inputs

| # | New inputs | Result |
|---|---|---|
| S1 | Four new needs-review sources on new plots: road near an unmarked edge (55 × 35, 10 m), road just inside the boundary (25 × 70, 15 m), map too far out (30 × 30, 8 m), office with a marked rear road (60 × 45, 18 + 8 m). Both A and B cards | **Holds.** Every card with a `manual` check reads "No rule fails; N items need a person to confirm"; none says "Passes every". `verdictText` has one caller (the card); the app has no copy-summary or separate headline, so the fixes doc's "cards, headline and copy-summary" overstates what exists (nothing else claims a pass) |
| S2 | New drawing, Clear, example load (`draw.load` publishes `'new'`), a 30 m drag | New plot, clear and example **hold**. **V2:** on a drag the front road width is kept whatever the front side does |
| S3 | Same move as review 2 but made as the map makes it: an `'edit'` on every pointer move | **V1:** every answer survives a drag in steps under 1 m. Reproduced on production at zoom 20 |
| S4 | 300 new random plots (seed 9191, rectangles, L-shapes, trapezoids, any bearing, 6–25 m roads, 20% offices), each sentence checked from outside: switch off every named rule together and search again | **269 of 278 hold** (96.8%; review 2 found 25.8% wrong). FAR named with A under 99% of FAR: 0. 3 of the 9 are the search, not the sentence (note N1). 6 name the road alone when the road is not what stops A: **V3, V4** |
| S5 | Half the 300 plots carry a second road (rear or side, 4–12 m); a corner plot with a 6 m side road | **Holds.** Allowed space below Design A: 0 of 278. Binding FAR only when A is within 1% of FAR. The builder's two worked cases reproduce (11,268 m², 12,811 m²) |

## 4. New findings

Each has a failing test on `b750cf5`. Severity as before.

| # | Title | Severity |
|---|---|---|
| V1 | A drag in pointer steps keeps every answer, however far the plot goes | path to a false pass |
| V2 | The front road width is never tied to the front side | misleading (path to a false pass) |
| V3 | An office plot capped by the office rule is "limited by its road" alone | misleading |
| V4 | "Limited by its 8 m road" where a wider road would allow nothing larger | misleading |

### V1. A drag in pointer steps keeps every answer (S3 not closed)

- **Where:** `src/state/store.ts` `setPlot` → `edgesMoved(prev, ring)`; `src/map/draw.ts` change handler.
- **What:** the map publishes an `'edit'` on every pointer move while the plot or a corner is dragged ("Live updates
  while dragging a vertex"), and the whole plot is draggable (`feature: { draggable: true }`). `setPlot` compares
  each update only with the previous one, so no single step moves a side more than 1 m and nothing is cleared. The
  corners stored with each answer (`at` in `clearedFor` and `sideRoads`) are written and never read.
- **Live (production, 3 Dec):** 20 × 30 m plot at zoom 20, front road 12 m, rear edge marked as a 6 m road, then
  the whole plot dragged 19.9 m east with the mouse. Before and after, the panel says "Your answers this result relies
  on: The north side: marked as a road, 6.0 m (your answer)" (`live-drag-3-z20.json/png`). At zoom 18 the map's
  drag starts with a jump of over 1 m and the answer is dropped (`live-drag-3.json`), so whether the fix works
  depends on the zoom level.
- **Why it matters:** a "not a public road" answer takes a mapped road out of the height check, and a road-through
  confirmation lets a plot across a road compute. Carried to a different place, either can give a pass the rules
  do not allow, which is the S3 failure.
- **Test:** `src/state/__tests__/adversarial/third-pass.test.ts`, V1 (three tests: cleared edge, marked side road,
  road-through confirmation; each a 32 m drag in 0.8 m steps). The precondition shows that the same 32 m in one
  update does clear.
- **Fix direction (not done):** compare with the corners stored when the answer was given (`at`), not with the
  previous frame.

### V2. The front road width is never tied to the front side (S2 not closed for drags)

- **Where:** `setPlot`, edit branch: `frontWidth` is not touched.
- **What:** REVIEW-2-FIXES says "A side moved further loses the answers given for it", and the front width is the
  answer given for the front side. A drag that moves the front side 30 m (onto another street) keeps the width and
  computes at once, which is the S2 live case (a width typed for one road used for another) reached by a drag.
- **Live:** the width box read 12 before and after both drags above.
- **Test:** third-pass V2 (one 30 m `'edit'` update: width should be null and no input built).

### V3. Office plot: the road is named, the office rule is left out

- **Where:** `src/engine/engine.ts` `limitsOf`: "A variant that tips into a class this road does not allow fails
  because of the class line; … only the class is named." This drops every other failing rule, including ones that
  cap A whatever the road.
- **Case:** 60 × 50 m office, 8 m road, station 2 km. Design A 9,999 m², 18 m. Sentence: "This plot is limited by its
  8 m road: on a road under 10 m a building must stay under 23 m and under 10,000 m2". With the road rule off, A is
  10,000 m² (+1 m²), because the office rule (over 10,000 m² needs a 12 m road or a station within 500 m) still caps
  it; with both off, 20,400 m². A reader concludes that a 10 m road would allow more; it would not.
- **Sweep:** 3 of the 300 plots (all offices with no station near).
- **Test:** engine third-pass V3.

### V4. "Limited by its 8 m road" where a wider road would allow nothing larger

- **Same cause as V3.**
- **Case:** 73.8 × 25.9 m condo, 8 m road, 4 m public road behind. Design A 6,422 m², 21 m. One more floor (24 m) is a
  high-rise, so only the road is named. With the road rule off Design A is still 6,422 m²: on a 25.9 m deep plot a
  high-rise keeps 6 m from every boundary plus the rear road's height line, and comes out smaller.
- **Sweep:** 3 of the 300 plots (narrow condo plots).
- **Test:** engine third-pass V4.

## 5. Notes (no finding)

- **N1. Search not monotone when rules are switched off.** On 3 plots, switching off a named rule makes Design A
  *smaller* (e.g. 30.4 × 38.5 trapezoid, 9.99 m road: A 4,154 m²; R-SMALL-SIDE off: 4,016 m², though the 4,154 m² design
  still exists). The search is not a true maximum when its rules change. Users do not see it: the app hides the
  designs when a rule is switched off (Group A3). It does mean "Design A is the largest design that keeps to
  them" rests on the search's candidate set, which no test here checks against a true optimum.
- **N2.** REVIEW-2-FIXES says S4 was checked with "the reviewer's 500-plot sweep". The repo has no output of a re-run
  (`sentence-500.txt` is mine from review 2). `limits-300.txt` is this pass's equivalent.
- **N3.** The lane test's on-screen warning text is no longer asserted anywhere (section 2).

## 6. Not tested

- A vertex drag on the live site (only the whole-plot drag; the code path is the same `'edit'`).
- Roads missing from the map tiles (the lane test still draws its own lane line).
- Whether Design A is the true maximum beyond the candidates the search tries (N1).

## 7. Suite results on `b750cf5` plus this pass's tests

- `npm run typecheck`: exit 0.
- Review tests: **6 fail** (V1 ×3, V2, V3, V4), **100 pass**, 3 sweeps skipped.
- Whole suite, run alone (`npx vitest run`, 340 s): **6 failed | 547 passed | 7 skipped (560)**. The 6 are V1–V4 above;
  the builder's own tests all pass (447 pass, 4 skipped). A first run alongside my 300-plot sweep timed out on 7
  long property tests (`limit.test.ts`, `manual.test.ts`, the bearing and plot-range sweeps); run alone they pass.

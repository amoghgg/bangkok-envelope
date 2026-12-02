# Coverage of docs/EDGE-CASES.md

Every row of EDGE-CASES.md, marked as one of:

- **tested**: the behaviour holds, with a test that proves it (existing or adversarial).
- **blocked with a message**: the case is refused with a sentence to the user.
- **not handled**: the behaviour asked for is missing or wrong. Failing tests are
  named where they exist; see findings.md.

Reviewed at `night-work` `29663d3`. Test paths are under `src/`.

## 1. Legal thresholds

| Case | Mark | Evidence |
|---|---|---|
| Height exactly 23.00 m | tested | `engine/__tests__/adversarial/boundaries-hold.test.ts` (22.99 / 23.00 with overrun); `thresholds.test.ts`. Display of 22.996 as "23" is wrong: R1 |
| Lift overrun (both settings) | tested (formula); not handled (UI) | `thresholds.test.ts` covers `overrunCounts` both ways. The parameter is not exposed in the app; the overrun box accepts 0, which removes it silently |
| Floor area exactly 10,000 m2 | tested | `boundaries-hold`: 9,999 / 9,999.5 / 10,000; 8 m soi never reaches 10,000 |
| Floor area 30,000 m2 | tested | `boundaries-hold`: `r33Road` at 30,000 / 30,001; 100 x 100 plot on 17.99 vs 18 m. Capacity line ignores it: M2 |
| Road exactly 6, 10, 20 m | tested | `boundaries-hold`: 5.99, 6, 9.99, 10, 20, 20.01 (cl41 both bands), 9.99 vs 10 (class) |
| Road 9.99 m, FAR allows 19,200 | tested | `boundaries-hold` (no large design under 10 m); `search.test.ts` Case B |
| Class flip-flop | tested | `boundaries-hold` "derived class always matches"; random sweep, 561 designs, 0 mismatches |
| Open-space test changes at the class line | tested | `boundaries-hold` "open-space tests applied by class and use"; `checks.test.ts` |
| Office over 10,000 m2, hotel over 80 rooms | tested (office); not handled (hotel message) | `boundaries-hold` 11.99 / 12 m and station 500 m; `golden.test.ts`. Hotel gets "No design passes every rule": M4 |
| Frontage under 12 m | tested (straight edge); not handled (bent edge) | `boundaries-hold` 11.99 / 12. Bent road side over-counts (F3) or reads 0 (M3) |
| Top floor under 10 x 10 m | tested (reachable plates); not handled (non-convex) | `boundaries-hold`, `checks.test.ts`. `largestSquare` passes a U plate: F5 (latent) |
| Planted vs fire road vs surface parking | tested (fire ring); not handled (parking) | `firering.test.ts`, `boundaries-hold` (exactly 6 m, and closer). Surface parking is never modelled: all parking is inside the building, so "add parking: planted falls, open does not" cannot arise |
| Basement | not handled | No basement is modelled; the R-33-cl4 row still says "basement included": M8 |
| A rule switched off | not handled | Engine returns `off` rows, but there is no overall green label to disable, no toggle in the app, and the design summary does not say so: M6 |
| Plot straddles two zones | blocked with a message | `state/__tests__/zone.test.ts` (`zonesForPolygon` straddling); `store.ts:35` "This plot crosses a zone boundary ..." |
| Plot outside the bundled slice | blocked with a message | `zone.test.ts`; `store.ts:33` "outside the demo area". Asok shows "zone พ.5 ... assesses ย.10 only" |

## 2. Roads

| Case | Mark | Evidence |
|---|---|---|
| Lane behind or beside the plot | not handled | Engine handles it when given the road; the app never sends one and never warns: F2 |
| Corner plot, two fronting roads | not handled | Computed on the first road, not blocked: M5 |
| Road not parallel to the front edge | not handled (engine); n/a (app) | The app always draws the road on the frontage chord, so it is parallel by construction. Engine fed a road 10° off a 50 m frontage finds no front edge and treats frontage as 0 (probe; same mechanism as M3) |
| Curved or bent road | not handled | One straight segment only; a bent frontage drawn as a group can read as zero frontage: M3 |
| Width unknown | blocked with a message | The app does not compute until a width is entered ("Choose the road edge and its width to run it"). The "Use suggested 8 m" button is a one-click default, but an explicit one |
| Width meaning | tested | `App.tsx:65` label "road right-of-way width (full width between property lines)" |
| Road split across tile edges | not handled (n/a today) | Roads are not read from tiles yet. When they are, long segments hit M9 |
| Road missing at low zoom | not handled (n/a today) | Same: user clicks the plot edge; no tile road is used |

## 3. Plot geometry

| Case | Mark | Evidence |
|---|---|---|
| Clockwise ring, repeated closing point, collinear points | tested | `state/__tests__/geom.test.ts`; engine `ccw()`; probe: clockwise 50 x 60 gives the same designs as CCW |
| Self-intersecting polygon | blocked with a message | `geom.test.ts` bow-tie; `validatePlotRing` at draw time. The engine never returns `plot-self-intersecting` itself |
| Edges under 0.1 m, area under 100 m2, span over 500 m | blocked with a message | `validatePlotRing`; `geom.test.ts` covers under 100 m2 only (0.1 m edge and 500 m span untested) |
| L-shaped or concave plot | tested | `footprint.test.ts`; random sweep included about 80 L-plots with no clearance violation |
| Setbacks split the footprint in two | not handled | `largest()` (`geometry.ts:21`) keeps the largest piece and drops the rest silently |
| Setbacks consume the plot | not handled | `no-footprint` message, but it names no setback. Clipping failures produce the same message on buildable plots: M1 |
| Tapered plot | tested | Plates are clipped to the footprint (`bandPlate`); `golden.test.ts` "every floor plate lies inside the plot buildable footprint"; random sweep trapezoids |
| Front made of several edges | not handled | The store groups within 15°; the engine re-derives within 15° and 3 m, so the two disagree: F3, M3 |
| Near-coincident edges crash the clipping library | not handled | No 1 mm snap. Errors are swallowed as null and the user gets "no-footprint" at about 60% of bearings: M1 |
| Sliver floor slices | tested | Plates under 36 m2 are not stacked (`engine.ts:585, 591`); min plate and slenderness are design assumptions (decision 5) |

## 4. Search and designs

| Case | Mark | Evidence |
|---|---|---|
| No candidate passes | tested | `golden.test.ts` office at 10 m reports the rejection; `appliedRules` puts the failing check in the rule note |
| Only one distinct design exists | not handled | `pick()` returns A alone without saying why |
| A and B nearly identical | tested | `search.test.ts` "B differs from A" (more than 1 m2 or a different floor count). No minimum height or planted difference is enforced |
| Search too slow while dragging | not tested | Not reviewed (browser timing). Probe compute time 20-100 ms in Node |
| Parking does not fit | not handled | Offered with PARK-BMA pass: F1 |

## 5. Data and rendering

Not in the brief's attack list. Marked from code reading only.

| Case | Mark | Evidence |
|---|---|---|
| Building with no height | tested | `data/__tests__/heights.test.ts` (estimated fallback) |
| Same building in two tiles | not tested | Not reviewed |
| Existing building on the drawn plot | not tested | Not reviewed |
| Tile server down | not tested | Not reviewed |
| WebGL2 missing or context lost | not tested | Not reviewed |
| Stale worker result | tested | `state/__tests__/engineClient.test.ts` |
| 80 floors x 2 designs | not tested | Not reviewed |
| Wedge z-fighting | not tested | Not reviewed |
| Small laptop screen | not tested | Not reviewed |

## 6. What reviewers will try first

| Case | Mark | Evidence |
|---|---|---|
| A tiny plot | blocked with a message | 10 x 10 m: `no-footprint`; under 100 m2 refused at draw time |
| A huge plot | tested | 350 x 350 m on a 30 m road: 979,999 m2 in 12 floors, all checks pass or manual; over 500 m span refused at draw time |
| A plot drawn across a road | not handled | Nothing detects it; the plot is taken as drawn |
| A plot on a narrow soi | tested | `boundaries-hold`, `search.test.ts` Case B |
| Every rule switched off | not handled | No toggles in the app; engine-level: M6 |
| Dragging a vertex quickly | tested | `engineClient.test.ts` (latest request only) |
| Three preset plots | not tested | Not reviewed |

## Inputs tried

About 2,000 distinct engine inputs:

| Source | Inputs |
|---|---|
| Targeted threshold and geometry probes | about 45 |
| Footprint stage only: 3 plot sizes x 360 bearings | 1,080 |
| App-path sweep, 5° steps | 72 |
| Random oracle sweep (rectangles, L-plots, trapezoids; 14 road widths; condo and office; flat counts; overruns 0, 1.5, 3 and 1.996; rear lanes; stations) | 400, giving 561 offered designs checked against rules re-derived independently from RULES.md |
| The adversarial test files | about 350, mostly the 72-bearing sweep and the class-logic plots |

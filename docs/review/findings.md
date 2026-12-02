# Independent review: findings

Reviewed: `night-work` at `29663d3`. Branch `review-findings` adds only
`docs/review/` and `src/**/__tests__/adversarial/`. Nothing in `src/` or
`rules.json` was changed. Nothing was deployed.

Every finding has a test that fails on `29663d3` and passes once the defect is
gone. Run them with:

    npx vitest run src/engine/__tests__/adversarial src/state/__tests__/adversarial src/ui/__tests__/adversarial

Result on `29663d3`: 33 tests fail (the findings) and 23 pass. Of the 23, 6 are
preconditions inside the findings files and 17 are in `boundaries-hold.test.ts`,
the boundary attacks the engine survives. The existing suite is unchanged:
193 pass, 1 skipped.

Severity key
- **false pass**: a design is offered, or a check reads "pass", where the rules forbid it.
- **misleading**: not strictly wrong under the rules, but a client would draw the wrong conclusion.
- **cosmetic**: wording or display only.

`(latent)` marks a defect that the current app cannot reach but that a planned or
plausible change would expose.

Ranked by how badly a client would be misled.

| # | Title | Severity |
|---|---|---|
| F1 | Parking that cannot fit in the building reads "pass" | false pass |
| F2 | A lane behind the plot never reaches the height line | false pass |
| F3 | Frontage summed along a bent boundary passes 12 m on an 11.79 m road edge | false pass |
| M1 | About 60% of plot orientations lose a footprint: "nothing buildable", or the high-rise silently dropped | misleading |
| M2 | Capacity line names FAR as binding when the 30,000 m2 road cap or the office cap binds | misleading |
| M3 | A gently bent road side reads as zero frontage; the high-rise is "ruled out" | misleading |
| R1 | 22.996 m is shown as "23" / "23.0 m, under 23 m" | misleading |
| M4 | A hotel is told "No design passes every rule on this plot" | misleading |
| M5 | Corner plot with two fronting roads is computed, not blocked | misleading |
| M10 | Candidates dropped by a failed calculation are never shown | misleading |
| M6 | A design checked with a rule off has no sign of it in its summary | misleading |
| M7 | 2,000 m2 large-building parking line taken on floor area without parking | misleading (depends on reading) |
| M8 | 6 m clearance row says "basement included"; no basement is modelled | cosmetic |
| P1-P3 | Legal numbers typed into src/; three rules.json parameters never read | misleading (latent) |
| F5 | Roof-deck square test accepts a U-shaped top plate | false pass (latent) |
| M9 | A road given as a long segment wipes out the footprint | misleading (latent) |

---

## F1. Parking that cannot fit in the building reads "pass"

**Severity:** false pass

**Input:** 50 x 40 m plot (2,000 m2), 8 m soi, condo, flats entered = 400,
floor 3.0 m, overrun 3 m. `computeLocal(rect(50, 40), [road(8)], {use: 'condo', units: 400, ...})`.

**Engine returns:** design A is 8,400 m2 in 6 floors, 21 m. Parking is 400 spaces
and 11,200 m2, which leaves 0 m2 of flats. PARK-BMA reads **pass**
("Parking inside the building: 400 spaces (11,200 m2, counted in floor area)").
With 150 flats on the same plot, A has 4,200 m2 of flats for 150 flats of
60 m2 or more (9,000 m2), and PARK-BMA again reads pass.

**Rule broken:** BMA 2544 ข้อ 84(3), 1 space per flat of 60 m2 or more. RULES.md
Parking: "Cannot be left out of a design." EDGE-CASES §4: "Parking does not fit:
candidate fails; parking is a check, not a footnote."

**Where:** `src/engine/formulas.ts:178-184`: `splitParking` steps F down to 0 when
no F fits and returns it without a failure. `src/engine/engine.ts:427-432`:
PARK-BMA compares `m.parking.spaces` with `parkingFor(..., m.parking.flats, ...)`,
the same function on the same input, so it cannot fail.

**Why it matters:** a client is shown an 8-storey condo that "passes" parking while
the building is made entirely of car park. The flat count is the one input a
developer will enter, and the random sweep hit this 26 times in 400 inputs.

**Test:** `src/engine/__tests__/adversarial/false-pass.test.ts`, "F1 ...". It has three
failing assertions: parking area within the building, PARK-BMA not "pass", and the
flats able to hold the flat count.

---

## F2. A lane behind the plot never reaches the height line

**Severity:** false pass

**Input (app path):** 50 x 40 m plot drawn at Soi 39 (ย.10), front edge clicked,
8 m road entered. In reality a 4 m public lane runs along the rear boundary.

**Engine returns:** through the app, design A is 8,400 m2. Given the same plot with
the lane added to `roads`, the engine itself caps A at 7,001 m2. The app has no way
to enter the lane and gives no warning, so it offers 20% more floor area than the
2:1 line from the lane allows.

**Rule broken:** MR55 ข้อ 44, height at most 2 x the distance to the far side of
the **nearest** public road. rules.json R-55-cl44: `to: farSideOfNearestPublicRoad`,
`conservativeMinOverAllNearbyRoads: true`. EDGE-CASES §2: "Every public road within
reach feeds the height line." CHALLENGE C.13: "If OSM shows a nearer public road, warn."

**Where:** `src/state/store.ts:88-108`: `deriveRoads` returns only the clicked
frontage road. No other road, and no warning, is ever built. The engine is correct
when it is given the lane (`engine.ts:170`, `limitAt`).

**Why it matters:** Sukhumvit sois commonly have service lanes behind plots. The
tool's height limit is then the wrong one, too generous, with no hint that it is
incomplete.

**Test:** `src/state/__tests__/adversarial/app-path.test.ts`, "F2 ...".

---

## F3. Frontage summed along a bent boundary passes 12 m on an 11.79 m road edge

**Severity:** false pass

**Input (app path):** plot whose road side is drawn as three 4.01 m edges at
+14°, 0° and -14°, so the middle edge sits 0.97 m back from the road line. The
plot widens behind to 68 x 40 m. The middle edge is clicked and a 12 m road
entered. The store groups all three edges (each is within 15° of the clicked one).

**Engine returns:** frontage 12.03 m, **R-33-road "Frontage on that road at least
12 m": pass**. Design A is a high-rise, 10,271 m2, 18 floors, 57 m. Along the road
the plot spans only 4.01 + 2 x 4.01 cos 14° = **11.79 m**, and it touches the road
line only at its two corners.

**Rule broken:** MR33 ข้อ 2: 12 m of frontage on the road. The large class
(23 m or 10,000 m2 and over) is unavailable under 12 m (rules.json R-33-road note).

**Where:** `src/engine/engine.ts:141` (`frontage = sum of edgeLength`) and
`src/engine/geometry.ts:122-133` (`frontEdgesOf` accepts edges within 15° and 3 m).
Measured along the road, a 15° zigzag adds up to 3.5%.

**Why it matters:** the input sits on the exact line where the class flips, and
the result is a 57 m tower the law does not allow there. The plot shape needs a
kink in the road side, which hand-drawn plots often have.

**Test:** `src/state/__tests__/adversarial/app-path.test.ts`, "F3 ...".

---

## M1. About 60% of plot orientations lose a footprint

**Severity:** misleading (a false "no" and an understatement, never a false pass)

**Input:** 50 x 60 m plot, 12 m road, condo. The same plot and road are rotated
together, either at engine level (`computeLocal`) or drawn through the app at
different compass bearings.

**Engine returns:**

| Bearing (app path) | Result |
|---|---|
| 0° | A high-rise 24,000 m2, 54 m; B 9,999 m2. Correct. |
| 5° | Only 9,999 m2 designs. The high-rise is silently gone. |
| 15° | `no-footprint`: "After the road setback and the boundary distances nothing buildable is left. Draw a larger or wider plot." |

App path, 72 bearings in 5° steps: 31 correct, 17 lose the high-rise, 24 say
nothing is buildable. Engine level, 360 bearings and three plot sizes: the small
footprint is lost at 160-181 angles and the large at 159-174.

**Rule broken:** none directly. This breaks LLD §11 and decision 7 ("a calculation
that fails is never silent"), and EDGE-CASES §3 ("Near-coincident edges crash the
clipping library: snap to a 1 mm grid; wrap in try/catch; error state, never a
blank screen").

**Where:** `src/engine/engine.ts:165-167`: `intersect(fp, halfPlaneV(front, f))`.
The half-plane's edge lies exactly on the edge `buildableFootprint` has just cut at
the same distance f, and polygon-clipping throws "Unable to complete output ring".
At other angles `difference` inside `buildableFootprint` throws ("r is not
iterable"). `src/engine/geometry.ts:35-41` and `:54-60` swallow both errors and
return null, and `engine.ts:846` then reports `no-footprint`. This is the same
failure mode as AI-MISSES 48, which was fixed for the fire ring only.

**Why it matters:** real plots arrive in lng/lat at arbitrary bearings. A client
with a perfectly ordinary plot is told it is unbuildable, or is shown 9,999 m2
where 24,000 m2 is legal. The existing tests use axis-aligned plots and the one
Soi 39 plot, which happens to fall on a good angle.

**Tests:** `src/engine/__tests__/adversarial/misleading.test.ts` "M1 ..." (37°, 180°,
full sweep), and `src/state/__tests__/adversarial/app-path.test.ts` "M1 through the app ..." (5°, 15°).

---

## M2. Capacity line names FAR as binding when the road or use cap binds

**Severity:** misleading

**Input:** (a) 100 x 100 m condo plot, 12 m road. (b) 60 x 60 m office, 10 m road,
station 2 km away.

**Engine returns:** (a) capacity `{byFar: 80,000, binding: 'FAR'}`, which the panel
prints as "Capacity: FAR allows 80,000 m2 ... Binding: FAR". Design A is 30,000 m2,
because a road under 18 m caps the area at 30,000 m2. (b) "FAR allows 28,800 m2,
Binding: FAR", while the ย.10 office condition caps it at 10,000 m2.

**Rule broken:** MR33 ข้อ 2 (over 30,000 m2 needs an 18 m road); CP2556 ข้อ 17
office condition. The checks are right; the summary line overstates capacity 2.7x
and names the wrong limit.

**Where:** `src/engine/engine.ts:227-250` (`capacityOf` knows only FAR, envelope
and the 9,999 class cap). The search applies the other caps (`engine.ts:523-529`)
but they never reach the capacity line.

**Test:** `misleading.test.ts` "M2 ...".

---

## M3. A gently bent road side reads as zero frontage

**Severity:** misleading (false fail)

**Input (app path):** 59.6 x 60 m plot whose road side is two 30 m edges at +7°
and -7°, with the middle vertex 3.66 m back from the chord. Edge 0 is clicked and a
12 m road entered. The store groups both edges and highlights the whole side.

**Engine returns:** only designs under 23 m and 10,000 m2 (A 9,999 m2). The rule
note reads: "Not applicable here: road 12.0 m, frontage 0.0 m rules out buildings
of 23 m or 10,000 m2 and more (MR33 ข้อ 2)".

**Where:** the store groups edges within 15° (`src/state/frontage.ts:26`) and
draws the road on the chord. The engine re-derives the front with its own rule,
within 15° **and both ends within 3 m** of the road line
(`src/engine/geometry.ts:122-133`, called at `engine.ts:139`), finds no edge and
sets frontage 0. The two definitions of "front" disagree.

**Test:** `app-path.test.ts` "M3 ...".

---

## R1. 22.996 m is shown as "23" and "23.0 m, under 23 m"

**Severity:** misleading (display)

**Input:** 50 x 60 m plot, 8 m soi, condo, floor 3.0 m, lift overrun 1.996 m. The
panel accepts any value from 0 to 8 typed into the overrun box (`App.tsx:141-142`).
The same happens for any height in [22.95, 23).

**Engine returns:** design B, 7 floors, 22.996 m. The goal line reads "9,063 m2 in
7 floors, **23.0 m, under 23 m** and under 10,000 m2". The checks table shows
R-CLASS-HIGH as measured **23**, limit **< 23 m**, result **pass**. The random
sweep hit this 65 times.

**Where:** `src/engine/engine.ts:680` (`fmt(height, 1)`); `src/ui/Result.tsx:16, 33`
(`maximumFractionDigits: 2` rounds 22.996 to 23).

**Test:** `src/ui/__tests__/adversarial/display.test.tsx` "R1 ...".

---

## M4. A hotel is told "No design passes every rule on this plot"

**Severity:** misleading

**Input:** any plot, use = hotel (for example 50 x 60 m, 12 m road, 50 rooms).

**Engine returns:** `error: 'no-legal-design'`, which the panel prints as "No design
passes every rule on this plot. The rule notes below say what rules the candidates
out." Hotels are out of scope (decision 4) and no hotel design was searched. A rule
note says so, but the red headline says the plot fails the law.

**Where:** `src/engine/engine.ts:845`; `src/ui/Result.tsx:11`.

**Test:** `display.test.tsx` "R2 ...".

---

## M5. Corner plot with two fronting roads is computed, not blocked

**Severity:** misleading

**Input:** 50 x 60 m plot with a 12 m road south and a 12 m road east, both `fronting: true`.

**Engine returns:** a normal result (`error: null`) computed on the first road only.
Clauses 45/46 (corner plots) are not implemented.

**Rule broken:** EDGE-CASES §2: "Corner plot, two fronting roads: clauses 45 and
46 not implemented: block, do not guess." The error code `unsupported-corner-plot`
exists in `types.ts` and `Result.tsx` but nothing produces it.

**Where:** `src/engine/engine.ts:136` (`findIndex(r => r.fronting)` takes the first).

**Test:** `misleading.test.ts` "M5 ...".

---

## M10. Candidates dropped by a failed calculation are never shown

**Severity:** misleading

**Input:** 50 x 60 m plot, 12 m road, rotated 17°.

**Engine returns:** 5 large candidates disqualified ("fire-road ground could not be
modelled"). The only trace is `console.warn`; `disqualified` is returned but
nothing in the rules, the error or the designs mentions it, and `App.tsx` never
renders it. A client sees the surviving design as the best one.

**Where:** `src/engine/engine.ts:856-858`; `App.tsx` (no use of `disqualified`).

**Test:** `misleading.test.ts` "M10 ...".

---

## M6. A design checked with a rule off has no sign of it in its summary

**Severity:** misleading (engine API; the app has no rule toggles yet)

**Input:** 50 x 60 m plot, 8 m soi, `active: { 'R-33-road': false }`.

**Engine returns:** design A is an 18-floor, 57 m high-rise on an 8 m soi. Its goal
line is "Most floor area: 22,914 m2 in 18 floors, 57.0 m, high-rise." The only sign
is an "off" row in the table.

**Rule broken:** EDGE-CASES §1: "A rule switched off: Status off; green label
disabled while any rule is off." There is no overall label at all, green or
otherwise, and `Design` has no field saying it was checked with rules off.

**Where:** `src/engine/engine.ts:627` (only `fail` rejects), `:678-684` (`goalOf`).

**Test:** `misleading.test.ts` "M6 ...".

---

## M7. 2,000 m2 large-building parking line taken on floor area without parking

**Severity:** misleading. It is a false pass if the 2,000 m2 line is total floor
area, as RULES.md's "Large building (BMA: over 2,000 m2)" reads.

**Input:** `splitParking(2400, 'condo', 10)`.

**Engine returns:** 2,000 m2 flats, 10 spaces (280 m2), no 1-per-120 m2 floor. The
building is 2,400 m2 in total, which is over 2,000. Taking the line on the total
gives 1,920 m2 flats and 16 spaces.

**Where:** `src/engine/formulas.ts:142` (`largeBuilding = nonParkingGfa > 2000`).
rules.json `parkingBasis` defines the base of the **rate**, not of the **trigger**.

**Test:** `misleading.test.ts` "M7 ...".

---

## M8. "basement included" in a row that checks no basement

**Severity:** cosmetic

**Input:** any large design (for example 50 x 60 m, 12 m road).

**Engine returns:** R-33-cl4 "6 m from every boundary, road side and basement
included: pass". No basement exists in the model, and parking is placed in
above-ground floors, so the basement half of the row is vacuous.

**Where:** `src/engine/engine.ts:390`.

**Test:** `misleading.test.ts` "M8 ...".

---

## P1-P3. Legal numbers typed into src/; three parameters never read

**Severity:** misleading (latent). Today every typed number equals rules.json, so
no output is wrong yet. Editing rules.json would change some results and not others.

The tests change a value **in memory** (rules.json on disk is untouched) and check
that the engine follows.

**P1. ย.10 FAR, OSR and planted share do not come from rules.json.**
- `src/engine/engine.ts:123` `DEFAULT_ZONE = { far: 8, osr: 0.04, plantedShare: 0.5 }`.
- `src/state/store.ts:26` `ZONE_Y10`, the same values. This is what the app sends.
- rules.json `Z10-FAR.params.far`, `Z10-OSR.params.osrOfGfa` and
  `Z10-PLANTED.params.plantedShareOfOsr` are read by nothing in src/.
- Also `formulas.ts:120` (`plantedCheck` defaults 0.04 / 0.5) and the label
  "Floor area within FAR 8" (`engine.ts:343`).

**P2. Check rows that type their limit.**
- `engine.ts:357` office "not over" row limit `10000` (should be `areaOver`); `:358` hotel `80` (`roomsOver`).
- `engine.ts:381` R-33-strip limit `12` (`minStripWidth`).
- `engine.ts:384` R-33-cl3 limit `6` (`minWidth`).
- `engine.ts:152, 815`: `cl41Setback(w, 3, 10)` probes with a fixed 3-storey,
  10 m building to force the tall band. It stops forcing it if `tallTrigger` in
  rules.json is raised.
- `engine.ts:815` formula text hard-codes the 10 m and 20 m bands. `engine.ts:822`
  hard-codes frontage `12`.
- Labels with numbers in the text: `engine.ts:346, 355, 357, 361, 374, 381, 384, 387, 390, 398, 416, 421, 425, 436`; `engine.ts:679` "under 23 m and under 10,000 m2".

**P3. Parameters declared in rules.json that nothing reads.**
- `parkingCountsInFAR`: FAR always counts parking.
- `condoPerUnitParking`: the per-flat rate always applies when a count is given.
- `plantedShareBasis`: always taken of the required OSR space.

**Tests:** `src/engine/__tests__/adversarial/parameters.test.ts` (10 tests).

---

## F5. (latent) Roof-deck square test accepts a U-shaped top plate

**Severity:** false pass (latent)

**Input:** `largestSquare(frame, U)`, where U is two 4 m arms 3 m apart on a 4 m
base (outline 11 x 12 m).

**Engine returns:** 10.96 m. The largest square that truly fits is 4 x 4 m.

**Rule broken:** MR33 ข้อ 29, a clear 10 x 10 m roof deck on a high-rise.

**Where:** `src/engine/geometry.ts:305-321`. Intersecting the four corner-shifted
copies of the plate is the erosion only for **convex** plates.

**Why latent:** today's plates are a rectangle clipped by the footprint. Setbacks
widen any notch to at least 12 m, wider than the square, so the search cannot
produce such a plate yet. Any future plate shape (courtyard, U-block, a plate
clipped by a second road's height line) would pass a roof deck it does not have.

**Test:** `false-pass.test.ts` "F5 ...".

---

## M9. (latent) A road given as a long segment wipes out the footprint

**Severity:** misleading (latent)

**Input:** 50 x 60 m plot, 12 m road whose line runs from x = -1,200 to +1,300.

**Engine returns:** `no-footprint`. With the line from -100 to +200, the result is normal.

**Where:** `src/engine/geometry.ts:119`: `halfPlaneV` is a rectangle 1 km either
side of the road's **start point**, used at `engine.ts:166`. Today the store always
starts the road at the plot corner. Taking road lines from the map tiles, as the
LLD plans, would break every plot more than 1 km along the road from the
segment's start.

**Test:** `misleading.test.ts` "M9 ...".

---

## Attacked and held

These are in `boundaries-hold.test.ts` (17 passing tests) and in the random sweep
described in coverage.md:

- Height 22.99 / 23.00 m with the overrun.
- Floor area 9,999, 9,999.5, 10,000, 30,000 and 30,001 m2.
- Every road width asked for, from 5.99 to 20.01 m.
- Frontage 11.99 / 12 m on a straight edge.
- BMA 55 at 15 m.
- The class always matches the rule set it was checked under.
- No large design on a road under 10 m.
- Every offered high-rise has a passing 10 x 10 m roof-deck row.
- The fire ring with the building exactly 6 m from the boundary, and closer.
- Open-space tests picked by class and use.

In 561 offered designs over 400 random inputs, the independent oracle found no
violation of the 2:1 height line, road setback, 6 m clearance, FAR, open space,
class or narrow-road rules **when the engine was given every road**.

**Verdict: No, the "Engine under review" banner is not safe to remove. Fix S1, S2 and S3 first, then S4/S5. S1: a design whose height check needs review is headlined "Passes every modelled rule". S2: a new plot silently reuses the last road width. S3: a "Not a public road" answer outlives the road it was given for. S4/S5: the site sentence and capacity name the wrong limit.**

# Independent review, second pass: findings

Reviewed: `night-work` at `75a758d` (production serves the same engine: the live
site's figures matched the engine for every input below). Branch
`review-findings-2` adds only `docs/review/` and `src/**/__tests__/adversarial/`.
Nothing in `src/`, `rules.json` or `cases.json` was changed. Nothing was deployed.

Every finding has a test that fails on `75a758d`. Run them with:

    npx vitest run src/engine/__tests__/adversarial src/state/__tests__/adversarial src/ui/__tests__/adversarial

New files: `src/engine/__tests__/adversarial/second-pass.test.ts`,
`src/state/__tests__/adversarial/second-pass.test.ts`,
`src/ui/__tests__/adversarial/second-pass.test.tsx`. The first-pass files are
untouched: their 56 tests (as edited by the builder's rulings) all pass.
Result on `75a758d`: **21 tests fail** (the findings S1–S15) and 66 pass. The 66 are the 56 first-pass tests, 4 live-vs-engine replays, preconditions and the "holds" re-attacks. 2 sweeps are skipped unless `OUT` is set (`sweep-oracle`, `sweep-sentence`). The builder's suite is unchanged: 416 pass, 4 skipped.

Severity key, as before: **false pass** (offered or "pass" where the rules forbid it),
**misleading** (a client would draw the wrong conclusion), **cosmetic** (wording or display).

Ranked by how badly a client would be misled.

| # | Title | Severity |
|---|---|---|
| S1 | "Passes every modelled rule" on a design whose height check needs review | misleading (presents needs review as pass) |
| S2 | A new plot silently takes the previous plot's road width | false pass path |
| S3 | "Not a public road" outlives the road it was given for (drag) | false pass path |
| S4 | Site sentence names the wrong limit in 26% of plots | misleading |
| S5 | A marked second road cuts Design A by a third; capacity and sentence still say FAR | misleading |
| S6 | Flats under 60 m2 are charged one parking space each | misleading (understates capacity) |
| S7 | The 400 m2 plate assumption is reported as "Nothing can be built on this plot" | misleading |
| S14 | A top plate exactly 10 m wide fails the 10 x 10 m roof deck | misleading (understates capacity) |
| S9 | The 4 m road-through tolerance lets a road centreline lie inside the plot | misleading |
| S8 | Floor area left over after the flat/parking split is not counted for parking | false pass (one space) |
| S10 | Soi 39 preset: Design A is larger than the "allowed space" the panel quotes | cosmetic |
| S12 | Golden Case C-area's design does not add up; measureBlock mixes regimes | cosmetic (test fixture) |
| S13 | B "differs from A" on half a square metre of planted ground | cosmetic |
| S15 | 1 mm snapping inflates plot area; FAR exceeded by up to 0.4 m2 | false pass (negligible size) |

The other sections follow the brief's order: (1) ruling edits to my tests,
(2) cases.json, (3) re-attacks on the fixes, (4) new features, (5) site sentence,
(6) presets, (7) live site, (8) parameters.

---

## S1. "Passes every modelled rule" on a design whose height check needs review

**Severity:** misleading. This is the needs review → "pass" path the brief asks about.

**Input:** 40 x 60 m plot, 12 m road in front, 6 m road along the west side (corner plot,
decision 1), condo. The same happens on the **Soi 39 preset as it opens**: the map shows Soi
Phrom Sak along edge 2 and nothing is marked. It also happens on any plot with a marked
second road. Live site, Soi 39 preset: "Passes every modelled rule; 3 need a person to check."

**Engine returns:** R-55-cl44 is `manual`, with "needs review: clauses 45 and 46 may allow
more". The design card's headline is still **"Passes every modelled rule; 7 need a person
to check."** The height line is a modelled rule, and this design has not passed it.
On Soi 39 the unmarked road would forbid Design A. Marking it as a 6 m road cuts
A from 6,258 to 5,824 m2. The card reads "Passes" either way.

**Rule:** CLAUDE.md "A rule that cannot be evaluated returns manual, never pass"; ruling 2 (no overall pass while the
height check needs review).

**Where:** `src/ui/Checks.tsx:140` (`allPass = c.fail === 0 && off === 0` ignores manual rows) and
`:157` (the headline).

**Test:** `ui/.../second-pass.test.tsx`, "S1 ...". It fails with: `expected 'Design A ... Passes every modelled rule; 7 need a person to check ...' not to match /Passes every modelled rule/`.

Related, under (1) below: the ruling test for F2 checks for `/passes every rule/`. That pattern
misses this exact wording, so it passes while the defect is on screen.

## S2. A new plot silently takes the previous plot's road width

**Severity:** false pass path (no record on the result).

**Input:** on the live site, draw a plot on a 30 m road. Then press Clear, draw a new plot
elsewhere and click its front edge. Do not type a width.

**Engine returns:** the width box is already filled with 30. The result appears at once:
Design A is 19,200 m2, 18 floors, 57 m. The user never said this plot is on a 30 m road. If
the new plot is on an 8 m soi, the 8 m class cap (under 23 m) is gone. Nothing on the
result says the width was carried over. Live runs: the width box was pre-filled in all 7
draws (see `docs/review/live-runs-2.json`, field `widthPrefilledAfterFrontClick`).

**Rule:** R-33-road (MR33 ข้อ 2), R-55-cl41/44: every road figure depends on the width. A
width the user did not give for this plot is an unentered input.

**Where:** `src/state/store.ts:198` (`setPlot` derives roads with `get().frontWidth`; a new plot
resets edges, side roads and confirmations but not `frontWidth`).

**Test:** `state/.../second-pass.test.ts`, "S2 ...": `expected { …(14) } to be null`.

## S3. "Not a public road" outlives the road it was given for

**Severity:** false pass path. It is recorded only generically ("the road through the plot
confirmed by user"), never naming the road.

**Input:** draw a plot. A driveway runs through it, and the user answers "Not a public road".
Then drag the plot 25 m (same four corners) so that Sukhumvit Road runs through it.

**Engine returns:** `setRoadThrough('Sukhumvit Road')` finds `roadThroughConfirmed` still
true. No block appears and the result computes. The height row reads "the road through the
plot confirmed by user as not a public road". That confirmation was given for the driveway.
Cleared edges carry over the same way: an edge index cleared for one mapped road stays
cleared when a different road appears along that edge after the drag. `unmarkedRoadNear` is
false and the height check passes.

**Rule:** pillar 1c (a public road through the plot blocks the result); ruling 3 (the user's
answer is recorded on the result).

**Where:** `src/state/store.ts:181-197`. `newPlot` is true only when the vertex count changes,
so a drag keeps `roadThroughConfirmed` and `clearedEdges`. `setRoadThrough` (`:228-232`) does not
compare the new name with the one confirmed.

**Test:** `state/.../second-pass.test.ts`, "S3 ...": two tests fail (`expected null not to be null`,
`expected false to be true`).

## S4. The site sentence names a limit that is not what stops Design A

**Severity:** misleading. These are the user's two hand cases, and they generalise.

**Input:** 30 x 56.8 m plot (1,704 m2), condo, floors 3 m, overrun 3 m.

**Engine returns:**
- **12 m road:** "This plot is limited by its floor area ratio: FAR 8 allows at most 13,632 m2."
  Design A is **11,268 m2** (20 floors, 63 m), 17% under FAR. Relaxing FAR changes nothing.
  Relaxing the open/planted-ground rules, the setbacks or the height line each raises A by
  about 12–33%. The binding constraint is the 6 m fire ring round the plate plus the planted
  ground (2% of floor area), together with the height line.
- **8 m road:** "limited by its setbacks and height line: they leave room for about 7,156 m2".
  Design A is 6 floors, 21 m, 7,157 m2. A 7th floor would make 24 m, over the under-23 m class
  line the 8 m road imposes. The class cap and the 30% open ground set this. Switching off
  R-33-road raises A by about 20%.

**Sweep:** over 500 random plots, the sentence names the wrong limit in **116 of 449 decided plots (25.8%)**. In 87 of those it says FAR binds. Of the 188 plots where it names FAR, Design A is under 80% of FAR in 58 and as low as 45%. Details are in (5).

**Rule:** moment 3 (one sentence naming what limits the plot).

**Where:** `src/engine/engine.ts:332-350`. `byEnvelope` is the front road's height line over the
footprint, capped only by the open-ground share. It ignores the fire ring and planted ground,
any second road, the plate and slenderness assumptions and parking. `binding` is then the
minimum of three numbers that are not what the search is bound by. The sentence is produced at
`src/engine/display.ts:96-99`.

**Test:** `engine/.../second-pass.test.ts`, "S4 ...": `expected 11267.99 to be greater than or equal to 13359.36`
and `expected 'This plot is limited by its setbacks …' to match /23/`.

## S5. A marked second road cuts Design A by a third; capacity and sentence still say FAR

**Severity:** misleading.

**Input:** 40 x 60 m, 12 m road in front, a 6 m public road marked along the rear (live site:
"Mark another road edge", width 6).

**Engine returns:** Design A falls from 19,200 to **12,811 m2** (11 floors, 36 m). The sentence
still reads "This plot is limited by its floor area ratio: FAR 8 allows at most 19,200 m2". The
capacity line reads "about 19,200 m2, set by the floor area ratio". byEnvelope is still 35,616
m2. The live site shows exactly this. The Soi 39 preset does the same: marking Soi Phrom Sak
cuts A by 7%, and "room for about 6,255 m2" is unchanged.

**Rule:** decision 1 (the height line is the lowest over every road given).

**Where:** `src/engine/engine.ts:343` (`faceForHeight` is the front road's only; `limitAt`, which
the search uses, is not used here).

**Test:** "S5 ...": `expected 'FAR' not to be 'FAR'`; `expected 35616 to be less than 15360`.

## S6. Flats under 60 m2 are charged one parking space each

**Severity:** misleading (the parking demanded is too high, so the flat area and capacity are understated).

**Input:** 40 x 60 m, 8 m road, condo, average flat size 30 m2 (the panel allows down to 20).

**Engine returns:** Design A: 172 flats and **172 spaces (4,816 m2)**. The rule gives 1 per 120 m2
of 5,160 m2 = 43 spaces. At 59 m2 the engine wants 115 spaces; at 60 m2 it wants 114. The law
goes the other way: under 60 m2 the per-flat rate does not apply. The panel's own help text
says "Parking is 1 space per flat of 60 m² or more".

**Rule:** PARK-BMA, BMA 2544 ข้อ 84(3) (rules.json `perUse.condo.minUnitArea: 60`; RULES.md line 80).

**Where:** `src/engine/formulas.ts:164-167`. The per-unit part applies to every flat. `minUnitArea`
is read only for the `units` path (`engine.ts:638`).

**Test:** "S6 ...": `expected 172 to be 43`; `expected 115 to be less than 114`.

## S7. The 400 m2 plate assumption is reported as "Nothing can be built on this plot"

**Severity:** misleading (a design assumption stated as a legal conclusion).

**Input:** lots 8–14 m wide, 40 m deep, on an 8 m soi, condo.

**Engine returns:** `no-legal-design`. Every candidate was set aside by `minFloorPlate`
(74 drops), and no candidate failed a rule. The site sentence reads "Nothing can be built on
this plot: no design passes every rule." The error box reads "No design passes every rule on
this plot …". Neither mentions the assumption. PRESETS.md notes this for 8–12 m lots, but
the screen does not say it.

**Rule:** ruling 3 ("a result resting on a design assumption says so"); `minFloorPlate` is
"DESIGN ASSUMPTION, NOT LAW".

**Where:** `src/engine/display.ts:87`; `src/ui/Result.tsx:14,66-71` (no rejected candidate to name,
so it falls back to the generic text).

**Test:** `ui/.../second-pass.test.tsx`, "S7 ...": 2 fail.

## S14. A top plate exactly 10 m wide fails the 10 x 10 m roof deck

**Severity:** misleading (understates; a fail on a rounding artefact).

**Input:** 22 x 60 m plot, 12 m road, condo. The large footprint is 22 − 6 − 6 = 10.000 m wide.

**Engine returns:** every high-rise candidate fails R-33-roof. `largestSquare` finds 9.9999 by
binary search, and the `>= 10` test fails. Design A drops to 6 floors, 5,280 m2. At 22.5 m wide,
A is 17 floors, 6,962 m2. Separately, `deckWithCore` returns `no-room` (which the code calls
"proven") for a 10 x 17.2 m top plate. That plate holds the 10 x 10 deck with a 10 x 7.2 strip
beside it for the 7.07 m core. The centres region of a deck exactly as wide as the plate has
zero area, so it comes back empty.

**Rule:** R-33-roof (≥ 10 x 10 m); decision 2 (core beside the deck).

**Where:** `src/engine/geometry.ts:455-465` (`largestSquare` never reaches the upper bound);
`src/engine/geometry.ts:476` (empty centres → `no-room`); `src/engine/engine.ts:573`.

**Test:** "S14 ...": `expected false to be true`; `expected 'no-room' to be 'fits'`.

## S9. The 4 m road-through tolerance lets a road centreline lie inside the plot

**Severity:** misleading.

**Input:** a mapped road whose centreline runs 3.9 m inside the north edge of a 40 x 60 m plot,
along its full width.

**Engine returns:** `lineThroughPlot` → false, so there is no block. The edge is flagged "near",
and the user may mark it as a road or answer "Not a public road". If marked, the store puts
the centreline half the width *outside* the drawn edge. The plot then keeps 3.9 m plus half the
road's width of public road. That strip counts towards plot area and FAR (40 x (3.9 + 3) =
276 m2, about 2,200 m2 of FAR, for a 6 m road). The tolerance does not depend on the road's
width. The Soi 39 preset itself was moved to sit 3.96 m off its soi's centreline.

**Rule:** pillar 1c (a plot cannot include a public road).

**Where:** `src/state/roadsNear.ts:64` (`margin = 4`).

**Test:** `state/.../second-pass.test.ts`, "S9 ...".

## S8. Floor area left over after the flat/parking split is not counted for parking

**Severity:** false pass (one space short; small but real).

**Input:** `randomPlot(50011)`: a quad 32.9 x 25.8 m, 12 m road, office.

**Engine returns:** Design A is 2,960.6 m2, with 560 m2 of parking (20 spaces) and "flats" of 2,400 m2. The
other 0.6 m2 is neither. Its non-parking floor area is 2,400.6 m2, so 21 spaces are due. The
engine requires 20, and PARK-BMA passes. Seed 50009, design B: 13.3 m2 left over, 49 due, 48
required. The oracle sweep found it in 93 of 2,409 designs (3.9%).

**Where:** `src/engine/formulas.ts:198-206`. `F` is floored, and `required` is computed on `F`, not
on `total − parking`.

**Test:** "S8 ...": `design A: expected 20 to be greater than or equal to 21`.

## S10. Soi 39 preset: Design A is larger than the "allowed space" the panel quotes

**Severity:** cosmetic. The capacity line says "the allowed space could hold about 6,255 m2",
but Design A, inside that space, is 6,258 m2. PRESETS.md gives the capacity as 6,256, but the
screen shows 6,255 (areas round down).
**Where:** `engine.ts:332-347` (see S4). **Test:** "S10 ...".

## S12. Golden Case C-area's design does not add up; measureBlock mixes regimes

**Severity:** cosmetic (test fixture; the expected values still hold). The stated design is
6 floors and 10,000 m2, but its floors are 6 x 1,344 = 8,064 m2. The ruling fixed this for
C-height and E but not C-area. `measureBlock` takes planted ground from the
*geometric* class (small, no fire ring: planted = open = 1,056). It then labels the block
large. **Where:** `src/engine/engine.ts:441-455`. **Test:** "S12 ...".

## S13. B "differs from A" on half a square metre of planted ground

**Severity:** cosmetic. `bMinPlantedDiff` is relative to A's planted ground. When A has 5 m2,
a B with 5.5 m2 is "10% more planted ground". The search test (ruling 26f0faa) accepts any such
string. **Where:** `src/engine/engine.ts:912-915`. **Test:** "S13 ...".

## S15. 1 mm snapping inflates plot area; FAR exceeded by up to 0.4 m2

**Severity:** false pass, negligible in size but outside the LLD's 0.01 m2 tolerance. **Input:**
`randomPlot(70042)`: an 82.3 x 84.9 m rectangle at 328°, 20.01 m road. **Engine returns:** plot
6,982.2885 m2, against 6,982.2278 m2 as drawn. Design A is 55,858.23 m2, against a true FAR of 55,857.82.
74 of 2,409 oracle designs are over FAR this way; 27 are below BMA-52-1's 30% by under 0.1 m2.
**Where:** `src/engine/engine.ts:164,181` (`snap` to 1 mm after rotation; `plotArea = area(ring)` of
the snapped ring, `:199`). **Test:** "S15 ...".

---

## (1) The builder's edits to my tests (every "ruling:" commit)

Only five ruling commits touched my files. The other ten changed the builder's own tests
and source; I judged the tests among them as well.

| Commit | Test | Still catches the original defect? |
|---|---|---|
| a37bc7f | F1, 400 flats | **Yes, stronger.** It now asserts that a design with less parking provided than required fails PARK-BMA, instead of the precondition. |
| f687d40 | F1, 150 flats | **Easier.** It no longer gives a flat count: it uses `avgFlatSize` and checks only `provided === required`. It never checks that `required` is right, and S6 shows it is not (172 for 30 m2 flats). The original path (`units: 150`) is not tested any more; my "holds" test shows the engine.ts:639 guard does catch it. The UI never sends `units` (store.ts:263), so that path is unreachable from the app. |
| 10db9cc | F2, lane behind the plot | **Easier, twice.** (a) The "no overall pass" check is `/all checks pass\|passes every rule\|compliant\|all pass/i`. The card's wording, "Passes every modelled rule", does not match it, and that wording is on screen in this very case (S1). (b) The test injects `setMapRoadEdges([rear])` itself, so the tile detection is not exercised. A lane that is not in the map tiles (most private-looking sois) still gives a silent false pass. That is ruling 2's accepted limit, but the test name claims more. |
| 4f5ab47 | M10, dropped candidates | **Moved.** It now asserts that no candidate is dropped at 17°, which tests the M1 fix. Visibility is tested elsewhere (dropped-visible.test.ts). Acceptable, but it no longer guards M10 itself. |
| 2c4a496 | M5, corner plot | **Acceptable** under decision 1: computed conservatively, height check "needs review". It is weakened by S1, because the card still says "Passes". |
| 26f0faa | builder's search test, Design B | **Easier.** The "same-class B within 10% of A" bound was removed. Any difference string passes, including S13's. On the Soi 39 preset, B is 63% of A. |
| 78e5e55 | builder's pick test | Correct for `pick`, but on synthetic candidates. "A is the true maximum" holds only among the candidates the search evaluated (`engine.ts:900` keeps 12 near the best estimate). That set is not proven complete. |
| 75ea119 | builder's assumes test | Sound. The roof row shows "pass (assumes a 50 m2 lift core)". |
| 7f1c8ce, 4f8f3e8, c0b7f03 | cases.json | See (2). |
| 1c6791e, bc3bbf6, 6a4acc5, df4602d | rules.json/docs | Parameters only; read through (8). |

## (2) cases.json edits, by hand

All expected values reproduce from RULES.md and rules.json. I recomputed every check of
the three edited designs through `measureBlock` + `runChecks`:

- **C-height** (8 floors on 25 x 45 = 1,125 m2; 9,000 m2; 8 x 3 + 3 = 27 m). It is high-rise
  (≥ 23), not extra-large, large regime; road 8 < 10, so R-33-road fails. Front 6 m (−24 to −30),
  sides 7.5, rear 9 ≥ 6. Height line 2 x (6 + 8) = 28 ≥ 27. Open 2,400 − 1,125 = 1,275 ≥ 720
  (30% of the plot). Fire ring (25 + 12)(45 + 12) − 1,125 = 984, so planted 1,275 − 984 = 291 ≥
  0.5 x 0.04 x 9,000 = 180. Roof 25 x 45 with the 50 m2 core fits. **Only R-33-road fails** ✓.
- **D** (9 floors on 28 x 42 = 1,176; 10,584 m2; 30 m). Height at the large front face is
  2 x (6 + 10) = 32 ≥ 30 ✓. R-33-cl6 for an office is 10% x 2,400 = 240 ✓. R-33-road: 10 ≥ 10, 40 ≥ 12 ✓.
  Office: 10,584 > 10,000, road 10 < 12, station 1,100 > 500 → fail ✓; at 400 m → pass ✓. Planted
  2,400 − 1,176 − (40 x 54 − 1,176) = 240 ≥ 211.68 ✓. Parking: F = 8,568, 72 spaces, 8,568 + 2,016 = 10,584 ✓.
- **E** (10 x 1,176 + 240 = 12,000 m2; 11 x 3 + 3 = 36 m). Height line 2 x (6 + 12) = 36: exactly at the limit ✓.
  Top 8 x 30, side 8 < 10 → R-33-roof fails ✓. **Planted 240 ≥ 240, exactly at the limit,
  with no margin.** One surface parking space, or any change in the ring arithmetic, flips E
  to a second failure. That is fragile for a golden case but correct.
- **A, B** (edited by 188788a, overrun 3 m): all 25 + 31 values reproduce. B: F = 8,095 → 68
  spaces → 9,999; total basis ceil(9,999/120) = 84 → 7,647. A: F = 15,560 → 130 → 19,200.
- **C-area** (not edited): its expected values hold, but its design does not add up (S12).

## (3) Re-attacking the fixes with new inputs

- **Orientation (M1):** the M1 tests pass. The oracle sweep below rotates every plot at random:
  0 clipping failures in 1,500 plots.
- **Seeds 130/169** and their neighbours (129, 131, 168, 170): no clipping failure (test "holds").
- **Parking:** S6 and S8 are new. The F1 guard holds for flat counts.
- **Multi-road height limits:** in the oracle, half the plots get a second road on edge 2
  (widths 4–12 m). There were 0 height-line violations over both roads. The capacity and sentence ignore the second road (S5).
- **Straight-line frontage (F3/M3):** the first-pass tests pass.
- **Roof deck with the 50 m2 core:** S14 (exactly-10 m plates). 12 x 13, 11 x 14 and 15 x 15
  plates return `unknown` (needs review), which is correct: no 7.07 m square fits beside the deck.
- **Rounding at every limit:** exactly 23 m, exactly 10,000 m2, road exactly 10 m, frontage
  exactly 12 m, height exactly at the line (Case E) and planted exactly at the limit (Case E)
  all hold. Displayed values stay on the right side (`rowValues`). The one boundary that breaks
  is the roof deck at exactly 10 m (S14).
- **Independent oracle** (my own geometry, not the engine's): 1,500 random plots (seed base 70000, rectangles, skewed quads and L-shapes at random rotation, road widths 4–30 m including 5.99/9.99/20.01; half with a second road of 4–12 m along edge 2), 2,409 offered designs, checked against my own geometry: floors inside the plot; every floor vertex under 2 x the distance to the far side of **every** road; 2 m clearance over 15 m; 6 m for a large building; no large class on a road under 10 m; FAR; BMA-52-1 30%; OSR; parking provided ≥ required ≥ ceil(non-parking/120); parking ≥ 1 per flat; floors sum to the stated area.

  - **0** clipping failures, **0** height-line violations (including the second road), **0** setback, class, OSR or outside-plot violations.
  - **93** designs (3.9%) require one space fewer than their non-parking floor area needs (S8).
  - **74** designs exceed FAR, and 27 are below BMA-52-1's 30%, by 0.06–0.4 m2: the engine snaps the plot to 1 mm in its canonical frame, which inflates the plot area by 0.02–0.06 m2 (S15).

## (4) New features

- **More than one road; near-road warning; "Not a public road":** S1, S3, S5. The answer is
  recorded on the height row's label (live: "edge 2 confirmed by user as not a public road").
  That label is inside the collapsed row, and the card does not show it.
- **Road through the plot, 4 m tolerance:** S9. A plot drawn across Soi Phrom Sak on the live
  site is blocked correctly ("Soi Phrom Sak runs through this plot").
- **Design assumptions:** the minimum floor plate is S7. Slenderness behaves as documented (the
  drops are counted on the card). `minAvgFlatSize` 20 refuses smaller sizes with its own message.
  The three A/B thresholds: S13, plus the 26f0faa note.
- **Design A as the true maximum:** true among the evaluated candidates; see (1), 78e5e55.
- **"pass (assumes …)":** the roof row says so ✓. The card's "Passes every modelled rule"
  does not mention it (S1 covers the headline).
- **Needs review / blocked → pass without a record:** S2 (no record at all), S3 (a record
  naming the wrong road), S1 (the headline).

## (5) Site sentence over 500 random plots

Method: for each plot (seed 4242; rectangles, notched and tapered quads; widths 15–90 m, depths 20–95 m; random rotation;
roads 6, 8, 9.99, 10, 12, 15, 18 and 25 m; 80% condo, 20% office with a station at 300 or 2,000 m), I computed Design A. I then recomputed
with one group of rules relaxed at a time: FAR off; R-33-road off (class); the five open-ground rules off; the four setback rules off;
the height-line ratio raised to 50; the office rule off; the plate and slenderness assumptions removed. A rule group "stops A from being
larger" if relaxing it raises A by more than 2%. The sentence is right if the group it names is one of them. FAR maps to FAR; class and road
map to class; use maps to office; envelope maps to setbacks or height line.

Result: 500 plots, 18 errors or no design, 33 where no single relaxation raised A by more than 2% (co-binding; not counted),
**449 decided, 116 mismatches (25.8%)**:

| Sentence says | What actually raises A | Plots |
|---|---|---|
| FAR | setbacks | 38 |
| FAR | height line | 36 |
| FAR | open/planted ground (fire ring) | 9 |
| FAR | plate/slenderness assumptions | 4 |
| setbacks and height line | the under-23 m / 10,000 m2 class (road under 10 m) | 21 |
| setbacks and height line | open ground | 7 |
| road (18 m above 30,000 m2) | height line | 1 |

Where FAR is named (188 plots), Design A is under 95% of FAR in 85 and under 80% in 58. The lowest is 45%.

Examples (all condo unless noted; the full list is in `docs/review/sentence-500.txt`):
- 3,220 m2 plot (88.2 x 41.7, tapered), 10 m road: "limited by its floor area ratio: FAR 8 allows at most 25,758 m2". A is 20,496 (80%), 14 floors, 45 m. Setbacks or height line +26%.
- 1,807 m2 (39.4 x 45.8), 10 m: "limited by FAR … 14,454". A is 10,676 (74%). Height line +35%.
- 2,163 m2 (29.8 x 72.5), 9.99 m: "limited by its setbacks and height line … 9,085". A is 6 floors, 21 m. Class +84%.
- 3,966 m2, 12 m: "limited by its 12 m road: above 30,000 m2 …". A is 28,710 (under 30,000). Height line +4%.
- The user's cases (30 x 56.8, 1,704 m2): at 12 m, "FAR" with A 11,268 (83%); at 8 m, "setbacks and height line" with A at the class height (test S4).

Cause: `capacity.binding` compares FAR with `byEnvelope`, which is not the search's constraint (S4, S5). Rerun:
`SEED=4242 N=500 OUT=<file> npx vitest run sweep-sentence` (about 40 minutes).

## (6) The four examples (docs/PRESETS.md), recomputed

| Preset | Figure | By hand (mine) | PRESETS.md | Engine / production |
|---|---|---|---|---|
| Soi 35, 8 m | plot area | shoelace of the lng/lat ring: 2,400.33 | 2,400.2 | 2,400.33 (FAR 19,202.6, shown 19,202) |
| | FAR | 8 x 2,400.33 = 19,202.6 | 19,202 | 19,202 ✓ |
| | road setback | 6 − 8/2 = 2 | 2 | 2.0 ✓ |
| | footprint | 34 x 55 = 1,870 | 1,870 | envelope 10,081 ✓ |
| | Design A | 6 floors, 21 m, 6 x 1,870 > 9,999, so A = 9,999 less rounding | 9,998 | 9,998 (9,998.9) ✓; B 6,672 |
| Soi 35, 12 m | large allowed | 12 ≥ 10, 40 ≥ 12 | yes | yes ✓ |
| | FAR binds | 19,202 | 19,202 | A 19,202 ✓ |
| | height | 20 x 3 + 3 = 63 | 63 | 63.0 ✓ |
| | B | 9,998 | 9,998 | 9,998 ✓ |
| | envelope | | 35,626 | 35,626 ✓ |
| Soi 39 | plot area | 1,497.34 | 1,497.3 | 1,497.34 ✓ |
| | FAR | 11,978.7 | 11,978.7 | 11,978 shown ✓ |
| | road setback | 2 | 2 | 2.04 measured ✓ |
| | footprint | ≈ 1,044 | 1,044.2 | ✓ |
| | capacity / A | 6 floors at 21 m need the face at 21/2 − 8 = 2.5 m, not 2 m; so not "6 x 1,044" | 6,256; A 6,258 | **6,255** shown; A 6,258; B 3,957 (S10) |
| Blocked 6 m lot | area | 6 x 30 ≈ 179.6 | 179.6 | ✓ |
| | result | 6 − 3 − 3 = 0 m wide | no-footprint | "Nothing can be built … leave no ground" ✓ |

PRESETS.md row 3.5's working ("2 x (8 + 2) = 20 m at the face; 6 floors x 1,044 = 6,265 m2 at 21 m")
contradicts itself: 21 m does not fit under a 20 m line at the face. The engine's 6,258 comes from a
top floor set back 0.5 m. The capacity figure is 6,256 in the doc but 6,255 on screen.

## (7) The live site (Playwright, read only)

Script: `docs/review/live-probe.mjs`. Raw output: `docs/review/live-runs-2.json`. Each drawn plot
was re-run through the store and engine from the ring the map held. **Screen and engine agreed on
every one** (`src/state/__tests__/adversarial/live-vs-engine.test.ts`, 4 pass).

| Input | Screen | Engine (same ring, width) |
|---|---|---|
| 4 presets | see (6) | same |
| 40 x 60 rotated 37°, 12 m | A 19,200, 20 fl, 63 m; B 9,998 | same |
| L-shape 50 x 50 − 25 x 25, 10 m | FAR 15,000 named; A 8,320 (55% of FAR), 12 fl, 39 m | same (S4 pattern) |
| tiny 8 x 8 | "This plot is 32 m²; the tool needs at least 100 m²" | ✓ |
| huge 300 x 250 | "crosses a zone boundary (ย.10 and ย.9)"; also "A mapped road runs through this plot" | ✓ |
| across Soi Phrom Sak | blocked: "Soi Phrom Sak runs through this plot" | ✓ |
| Clear, then redraw 40 x 60 | width pre-filled with the previous **8**; typed 12 → A 19,200 | same |
| new plot, width not typed | pre-filled **30** from the previous plot; computed A 19,200, 57 m | S2 |
| second road marked on the rear, 6 m | A 12,811; sentence still "limited by FAR … 19,200" | S5 |
| Soi 39 → "Not a public road" | warning gone; card "Passes every modelled rule; 2 need…"; the record is inside the collapsed height row | S1, S3 |

State left over from a previous plot: **the road width** (S2). After a drag: **the confirmations**
(S3). Use, flat size, floor height, overrun and the rule switches also persist, but they are
visible in the panel. No console or page errors.

Drawing note: "New plot" while a preset is loaded did not start a drawing in my script. The clicks
went to the existing plot, and the front-edge click plus the width changed the *preset's* road
width (Soi 39 at 12 m). I pressed Clear first after that. A user doing the same would silently edit
the old plot.

## (8) Parameters

- `R-33-cl3.mayUseRoadSideSetback` is **the only rules.json key never read** (every rule param
  and every `parameters[].id` was checked against the non-test source).
- Legal numbers still typed in: `formulas.ts:128` `plantedCheck(…, osr = 0.04, plantedShare = 0.5)`
  defaults. They are unused by the engine (it passes the zone from rules.json) but used by a test
  with the defaults. `display.ts:53` `heightText(…, line = 23)` default: every caller passes the
  rules.json value. Neither changes a result today.
- Tool thresholds that are not law but decide outcomes, and are not in rules.json: near-road
  12 m and 30° (`roadsNear.ts:10`), road-through 4 m and 5 m (`roadsNear.ts:64`, S9), front-edge
  grouping 15° / 3 m (`geometry.ts:172`, `frontage.ts:26`), the search window 0.97–1.01 and its 12
  candidates (`engine.ts:900`), and the floor-height input bounds 2.5–6 m (`App.tsx:231`).

## Rule inconsistencies noticed

- The panel's flat-size help says "1 space per flat of 60 m² or more", but the engine charges
  every flat (S6).
- App.tsx "Not modelled: the fire road round the building …", but the fire ring *is* reserved
  from the planted ground in every large design (`fireRoadGround: ringRoundBuilding`). Only the
  access route is "needs review".
- PRESETS.md Soi 39 row 5 working is self-contradictory (see (6)).

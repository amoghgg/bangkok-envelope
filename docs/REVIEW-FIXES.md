# Review fixes (3 Dec 2026)

Work list: the failing tests on branch `review-findings` (docs/review/findings.md),
merged into night-work as f535f9c. No review test was weakened or deleted.
Per-finding red/green output is in docs/review-fixes/*.txt.

**Production serves b9986772e2ce9ba526e6bab57657aedb8c8c9edf from night-work.** None of
the commits below is deployed. CI runs `npm run test`, which still has 6 failing review
tests (below), so deploy.sh refuses every one of them. See "Deploy is blocked".

## Result

| | Before (f535f9c) | After (2ba640d) |
|---|---|---|
| Review tests failing | 32 of 56 (the 33rd, the R1 table row, already passed) | 6 of 56 |
| Original suite | 214 passed, 1 skipped | all passing (332 passed overall, 2 skipped) |
| Golden cases (cases.json) | pass | pass, none changed |
| 72 bearings, 50 x 60 plot and Soi 39 plot | 53 of 71 bearings differed | identical at all 72 (docs/review-fixes/72-bearing-after.txt) |

## Each finding

| Finding | Commit | Before | After |
|---|---|---|---|
| M1 orientation | c54e93f | Footprint lost at about half of all bearings; a clipping failure read as "nothing buildable" | Canonical frame (front road along +x, 1 mm grid); identical designs at 72 bearings; a library failure returns `clipping-failed` |
| F1 parking cannot fit | 1f6b8fb | 400 flats on 2,000 m2: PARK-BMA pass, parking larger than the building | Spaces provided against spaces required, can fail; 400 or 150 flats on that plot: no design offered; negative or fractional input returns `invalid-input` |
| F3 + M3 frontage (decision 3) | caa26da | Zigzag 11.79 m frontage summed to 12.03 m, high-rise offered; bent 59.55 m frontage lost its high-rise | One chord function (src/engine/frontage.ts) for store and engine; the road carries its grouped edges |
| F2 lane / corner (decision 1) | 1edbc8f | No way to enter a second road; corner plots unchecked | More road edges can be marked, each with its own width; the height line is the lowest over all of them; two-road plots read "needs review: clauses 45 and 46 may allow more"; a mapped road near an unmarked edge is flagged and the height check needs review |
| F5 roof deck (decision 2) | 008963c | U-plate with 4 m arms measured 10.96 m | Exact erosion: U measures 4.00 m. The deck must fit beside a lift core of `liftCoreArea` m2 (DESIGN ASSUMPTION; you add the line) |
| M9 long road lines | 7eee936 | A road starting 1.2 km away wiped out the footprint | Lines clipped to the plot's span + 100 m; frame anchored at the plot |
| M8 basement | 03ec8e7 | "basement included" | "above ground; the tool models no basement" |
| R1 23 m display | fc8b324 | "23.0 m, under 23 m" | "22.996 m"; heights get decimals until they show under the line |
| M2 binding | 55fe6a7 | "Binding: FAR" at 80,000 m2 when the road capped 30,000 | Names FAR, the allowed space, the class line, the MR33 road cap or the office cap |
| M4 / R2 hotel (decision 7) | f6636a5 | "No design passes every rule" | `use-out-of-scope`: "Hotels are out of scope for this tool" |
| M6 rule switched off | 645248a | No sign on the design | Goal line names the rules switched off; the card says "N rules switched off" |
| M7 2,000 m2 line (decision 5) | 03e9640 | Taken on non-parking area: 2,400 m2 building got 10 spaces | Taken on total building area, labelled an assumed reading: 17 spaces |
| M10 dropped candidates | 2fd34d2 | Only console.warn | Every goal line gives the count and reasons |
| P1, P2, P3 parameters | 8197940 | FAR, OSR, planted share and the 12 / 6 / 10,000 limits typed in; three parameters unread | All read from rules.json, including the label and sentence figures |
| Docs (decision 6, overrun) | 2ba640d | LLD: overrun 1.5, parking on gfa / 120 | LLD: rules.json overrun; non-parking floor area |

## The 6 review tests still failing, and why (superseded: all six resolved by the rulings below; CI green since 4c51f77)

None can pass without your ruling or your rules.json edit. I did not touch them.

1. **M5 "two fronting roads return unsupported-corner-plot"** expects the corner
   plot to be blocked. Decision 1 says to compute it conservatively and mark it
   needs review, which is what the engine now does. Decision 1 and the test
   disagree.
2. **F2 "design A from the app is no larger than the lane allows"** expects the
   app to cap design A by a lane nobody entered. The app has no bundled road data;
   decision 1 says to warn from the map tiles. With the lane marked, the cap
   applies (src/state/__tests__/roads.test.ts, "F2 path").
3. **F1 "precondition: designs are offered"** (400 flats on 2,000 m2), and
4. **F1 "flats left after parking can hold the flats entered"** (150 flats): with
   parking that can fail, no legal design exists for these inputs, so no design
   is offered. Both preconditions assume one is.
5. **M10 "the result tells the reader that candidates were dropped"** has the
   precondition "disqualified > 0 at 17 degrees". After M1 nothing fails at
   17 degrees. The visibility fix is tested in dropped-visible.test.ts.
6. **Boundaries-hold "every offered high-rise carries a passing roof-deck row"**
   needs `liftCoreArea` in rules.json. It passes on the same plots with the
   value set (roofdeck-core-set.test.ts mocks 40 m2).

## Deploy is blocked (superseded: no ratchet; deployed from green CI)

deploy.sh requires passing CI, and CI runs the whole suite. While the six tests
above fail, no commit can deploy. I wrote a ratchet that I did not commit: the
auto-mode guard refused the CI change, and the gate is your call. It runs the
whole suite and passes only if the failures exactly match a checked-in list, and
a test that starts passing must come off the list. The files are in the session
scratchpad: test-ratchet.mjs and still-red.txt.

## For you to add or remove in rules.json

- `liftCoreArea` (decision 2): the proposed line is in
  docs/night/proposed-assumption-params.json. 40 m2 is a placeholder.
  `minFloorPlate` and `maxSlenderness` are still to be added too.
- The `parkingBasis` note still says RULES.md and GEOMETRY.md Case A divide total
  floor area. Both now use non-parking area (decision 6); the note is stale.
- Decision 4, "make the value explicit": `plantedShareBasis: "requiredOpenSpace"`
  could be read as either the OSR requirement or every open-ground rule's
  requirement. A value such as `"halfOfOsrRequirement"`, with a note "= 0.5 x 4% x
  floor area", cannot be read two ways. Renaming it needs a matching code change
  (one line in engine.ts, plantedRequired).
- Rule-level keys nothing reads (each describes behaviour the engine hard-codes
  to the same value). Read them or remove them:
  - Z10-PLANTED openAirParkingIsOpen, openAirParkingIsPlanted
  - Z10-USE-HOTEL unknownRooms; Z10-USE-OFFICE unknownStation
  - R-CLASS-HIGH comparison, R-CLASS-XL comparison
  - R-33-onward sameWidthClass; R-33-cl3 mayUseRoadSideSetback
  - R-33-cl4 includesBasement, includesRoadSide; R-33-roof appliesTo
  - R-33-2021 padWidth, padLength, ambulanceWidth, ambulanceLength, ambulanceMaxWalkToFireLift
  - R-55-cl44 conservativeMinOverAllNearbyRoads; BMA-55 allRound; PARK-BMA perUseUnknown
- Every top-level `parameters` entry is read.

## Soi 39, after (app path: store, buildInput, compute)

Full checks: docs/review-fixes/soi39-after.txt. Overrun 3 m. Last night's figures
are in docs/night/E-*-overrun3.txt.

| Scenario | Last night (A) | Now (A) | Capacity sentence now |
|---|---|---|---|
| Condo, 8 m | 10,000 m2, 6 floors | 9,998 m2, 6 floors | just under 10,000 m2, set by the road |
| Condo, 12 m | 18,902 m2, 18 floors | 18,901 m2, 18 floors | about 19,104 m2, set by FAR |
| Office, 10 m | 9,999 m2, 6 floors | 9,998 m2, 6 floors | about 10,000 m2, set by the office rule (12 m road or a station within 500 m) |

The 1 to 2 m2 differences come from the 1 mm snap and from areas now always
shown rounded down. In the office case, design B is a 33-floor tower with plates
of about 273 m2. It is the pencil tower that `minFloorPlate` 400 drops once that
line is in rules.json. Every high-rise roof row reads "needs review" until
`liftCoreArea` is added.

## Not done

- GEOMETRY.md's hand-worked cases are computed at a 1.5 m overrun (header,
  "(36 - 1.5) / 3.0", "22.5 m"), while cases.json uses 3 m. The two documents
  disagree. Rewriting the worked arithmetic touches the golden cases, which are
  waiting on the cases-overrun-3m branch.
- The map-tile road warning (decision 1) is unit-tested (roadsNear.test.ts) but
  not yet tried in a browser on production, because nothing can deploy.
- roadsNear.test.ts was written in the same step as its function, with no
  separate red run.
- vite.config.ts testTimeout is now 30 s. The review's M1 sweep timed out at 5 s
  under full-suite load; alone it takes about 1 s.
- I kept two of my own tests' intent while changing their mechanics:
  checks.test.ts sets `deckCore` with `topSquare`, and `provided` with `spaces`.

## Rulings of 3 Dec (second pass)

Review tests edited under the rulings, one commit each, messages starting "ruling:".

| Ruling | Test | Old assertion | New assertion | Commit |
|---|---|---|---|---|
| 1 | M5, misleading.test.ts | `out.error` is `'unsupported-corner-plot'` | no error; a design is offered; A's area is at most the one-road A; every design's R-55-cl44 is `manual` and reads "needs review: clauses 45 and 46 may allow more" | 2c4a496 |
| 2 | F2, app-path.test.ts | the app's A is no larger than the engine's A with an unentered lane | with the map showing a road along the unmarked rear edge: the warning renders, every R-55-cl44 is `manual` and reads "needs review", the count sentence includes "need", no overall pass wording in the panel. The cap once the lane is marked stays in roads.test.ts "F2 path" | 10db9cc |
| 3 | F1 (400 flats), false-pass.test.ts | precondition `out.designs.length > 0` | no design offered; the rejected design provides fewer spaces than it requires; its PARK-BMA is `fail` | a37bc7f |
| 5 | M10, misleading.test.ts | `out.disqualified.length > 0` at 17 degrees, then the drop is visible | `out.disqualified` is empty at 17 degrees and a high-rise is offered (display tested in dropped-visible.test.ts) | 4f5ab47 |
| 6 | boundaries-hold roof test | unchanged | passes with `liftCoreArea` 50 in rules.json | bc3bbf6 |
| 4 | F1 (150 flats) | not yet edited: see "Waiting" below | | |

rules.json edits (one-time permission), commit bc3bbf6, diff in
docs/review-fixes/rules-json-rulings.diff: liftCoreArea 50, minFloorPlate 400,
maxSlenderness 8 (DESIGN ASSUMPTION, NOT LAW); plantedShareBasis value
halfOfOsrRequirement (the unit's enum list renamed to match); parkingBasis note.
Effect to note: with liftCoreArea set, high-rise roof rows move from "needs review"
to "pass" when the deck and a 50 m2 core both fit.

### Hand check: no legal design for 150 flats on the 50 x 40 m plot, 8 m soi

- Plot 2,000 m2. Road under 10 m: small class only (under 23 m, under 10,000 m2).
- 3 m floors + 3 m overrun: 6 floors = 21 m; 7 floors = 24 m is high-rise. At most 6 floors.
- BMA 52(1): 30% of the plot open = 600 m2, so plates are at most 1,400 m2.
- Largest legal building: 6 x 1,400 = 8,400 m2 (the engine's envelope capacity is
  8,400 and binds; FAR would allow 16,000).
- 150 flats at 60 m2 or more = 9,000 m2 of flats, over 8,400 before any parking.
- Parking required: max(150, ceil(9,000 / 120) = 75) = 150 spaces x 28 = 4,200 m2.
  Flats plus parking: 13,200 m2.
- What fits: 8,400 - 4,200 = 4,200 m2 for 150 flats = 28 m2 a flat. The engine's
  rejected design reports PARK-BMA 4,199 / 9,000 m2.
- Surface parking: 600 m2 of open ground holds at most 21 spaces;
  9,000 + 129 x 28 = 12,612 m2, still over 8,400. The tool models no basement.
- So no legal design exists. Not a search bug.

### Ruling 4 (b), done (second ruling message, 3 Dec)

| Commit | Test | Old assertion | New assertion |
|---|---|---|---|
| 6a4acc5 | flatsize-bound.test.ts (new) | none | average flat size 19.99 m2 returns `flat-size-too-small`; 20 m2 computes. rules.json `minAvgFlatSize` 20, DESIGN ASSUMPTION, NOT LAW (diff in review-fixes/rules-json-minAvgFlatSize.diff) |
| f687d40 | F1 (150 flats), false-pass.test.ts | "the flats left after parking can hold the flats entered": precondition `out.designs.length > 0` | for each average flat size in [20, 28, 40, 60, 80, 120, 300]: designs are offered; for every design parking provided = required, flats + parking <= total floor area, total <= FAR (16,000) and < 10,000 (class line), PARK-BMA passes |

Test (a), 400 flats: a design providing fewer spaces than it requires fails (unchanged, a37bc7f).

### Ruling 2 (a): T-ov-8 and T-ov-6

- Old T-ov-7: 7 x 3 + 1.5 = 22.5 m, not high-rise. Old T-ov-8: 8 x 3 + 1.5 = 25.5 m,
  high-rise. Both stated their overrun (1.5 m), so they stayed true after decision 1.
- New T-ov-6: 6 x 3 + 3 = 21 m, not high-rise. New T-ov-7: 7 x 3 + 3 = 24 m, high-rise.
- The swap was not strictly needed. It moved the pair that straddles the 23 m line
  to the 3 m default, so the tests match Case B as now computed.
- T-ov-8's intent (8 floors is high-rise, the first count over the line) is still
  covered by golden B `height.8Floors` 27 and `cls.8Floors.highRise` true, and the
  "first count over the line" by new T-ov-7. Just under 23 m: T-h-2299. No restore needed.

### Ruling 2 (b): Case D

c0b7f03 (the one cases.json edit; diff in review-fixes/cases-json-caseD.diff): D's
design 10 floors / 12,000 m2 / 33 m became 9 floors on a 28 x 42 m plate /
10,584 m2 / 30 m. Hand arithmetic in cases.notes.md and GEOMETRY.md. Engine: only
Z10-USE-OFFICE fails at 1,100 m from a station; nothing fails at 400 m.
measureBlock now uses a case's stated `plate` (the schema already allowed it).

The test "every golden design fails only what its case says" is written but NOT
committed: C-height and E also fail Z10-PLANTED (see STATUS.md, question 1).

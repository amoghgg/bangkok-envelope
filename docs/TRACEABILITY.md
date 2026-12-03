# Traceability (pillar 1e, 3 Dec)

Every number on screen and the rules.json id it comes from. Generated from live results of the two
Soi 35 presets by `TRACE_OUT=docs/TRACEABILITY.md npx vitest run scripts/trace.test.ts` (table below),
then a scan of the source for numbers typed into displayed text.

## Orphans

**Legal figures:** none left. The scan found 14 legal figures typed into labels: class lines 23 m and
10,000 m2, frontage 12 m, the office rule's 12 m and 500 m, roof deck 10 x 10 m, the 3 m side
distance, EIA 4,000 m2 and 80 units, BMA-55's 2 m and 15 m, and the cl41 working. Each is now read
from rules.json (commit after f55307b).

**Measured, not law (Method and limits, "Design A"):** 172 random test plots measured against an extended
finer search (seeds 900000 to 900198), 151 with a design, 132 within 0.01%, 16 more than 2% smaller, worst 24.1%
smaller (seed 900143; a lower bound). Source: docs/review-fixes/finer-search-ext-900000.jsonl (branch
search-fix-v34, 6e24514). Earlier, coarser run over all 200 seeds (15 over 2%, worst 19.4%):
docs/review-fixes/finer-search-200.jsonl (commit fbe7258 on finer-search-200).

**The limit sentence (what limits this plot):** evidence is src/engine/__tests__/adversarial/fourth-pass.test.ts
(the reviewer relaxes each rule itself, on fixed plots). src/engine/__tests__/limit.test.ts is kept but is not evidence for the sentence: it reads the
engine's own gains back (review 4, docs/review/limit-test-4.md).

**Each rule's off switch is honoured by the search and the allowed space:** evidence is the reviewer's
src/engine/__tests__/adversarial/off-switch.test.ts (each space-shaping rule switched off must give the same
Design A and allowed space as the rule neutralised by its own parameters). src/engine/__tests__/rule-off-audit.test.ts
is not evidence for this claim: the reviewer planted four bugs where the search ignores an off switch
(R-33-cl4, BMA-52-1, R-55-cl41, and the allowed space dropping the user's switches) and rule-off-audit passed
all four; off-switch.test.ts failed on each (docs/review/planted-4.txt, planted-4-offswitch.txt). The audit is
kept for what it does check: an off rule's row reads 'off' and its status is never pass or fail.

**Tool limits, not law (flagged; not in rules.json):**

| Number | Where | What it is |
|---|---|---|
| 10 cm | geom.ts validatePlotRing | shortest plot side the tool accepts |
| 100 m2 | geom.ts validatePlotRing | smallest plot the tool accepts |
| 500 m | geom.ts validatePlotRing | largest plot span the tool accepts |
| 36 m2 | geometry.ts buildableFootprint | smallest footprint piece counted as buildable |
| zoom 15 | MapView road check | below it the tiles omit small sois, so the check waits |
| 1 m2 | engine pick() | design A tie band (ruling of 3 Dec) |
| 0.5 m | geometry.ts setback strips | numerical margin outside the plot; changes no result |

## Table

### Soi 35, 8 m road

Site sentence: This plot is limited by its 8 m road: on a road under 10 m a building must stay under 23 m and under 10,000 m2.
Capacity sentence: Capacity: just under 10,000 m2, set by the road: it only allows a building under 23 m and under 10,000 m2. FAR alone would allow 19,202 m2; the largest design this search found in the allowed space holds about 10,081 m2.
Design sentence: Design A: 6 floors, 21.0 m high, 9,998 m2 of floor area, neither high-rise nor extra-large (under 23 m and under 10,000 m2).
Design sentence: Design B: 6 floors, 21.0 m high, 9,315 m2 of floor area, neither high-rise nor extra-large (under 23 m and under 10,000 m2).

| Shown on | Number(s) | Rule id | In rules.json | Clause | Working |
|---|---|---|---|---|---|
| Design A check row | 9,998.95 / 19,202.64 m2 | Z10-FAR | yes | CP2556 ข้อ 17 | Floor area within FAR 8 (<=) |
| Design A check row | 731.01 / 399.96 m2 | Z10-OSR | yes | CP2556 ข้อ 17 | Open space at least 4% of floor area (>=) |
| Design A check row | 731.01 / 199.98 m2 | Z10-PLANTED | yes | CP2556 ข้อ 17; open-space definition MR55 ข้อ 1 / MR33 ข้อ 1 | Planted ground at least 50% of the required open space (4% of floor area) (>=) |
| Design A check row | 21 / 23 m | R-CLASS-HIGH | yes | MR33 ข้อ 1; MR55 ข้อ 44 ¶2 | Under 23 m (not high-rise), to the highest part (<) |
| Design A check row | 9,998.95 / 10,000 m2 | R-CLASS-XL | yes | MR33 ข้อ 1 | Under 10,000 m2 (not extra-large) (<) |
| Design A check row | 2 / 2 m | R-55-cl41 | yes | MR55 ข้อ 41 | Road setback from the boundary (road 8.0 m) (>=) |
| Design A check row | 21 / 21 m | R-55-cl44 | yes | MR55 ข้อ 44 | Height within 2 x distance to the far side of the road (<=) |
| Design A check row | 731.01 / 500.8 m2 | R-55-cl33 | yes | MR55 ข้อ 33 | Open ground at least 30% of the largest floor (>=) |
| Design A check row | 731.01 / 720.1 m2 | BMA-52-1 | yes | BMA 2544 ข้อ 52(1) | Open ground at least 30% of the plot (Bangkok, residential) (>=) |
| Design A check row | 2 / 2 m | BMA-55 | yes | BMA 2544 ข้อ 55 | Over 15 m: 2 m from every boundary (>=) |
| Design A check row | 3 / 3 m | R-SMALL-SIDE | yes | MR55 ข้อ 50 / BMA 2544 ข้อ 54 (walls with openings above 9 m) | 3 m from side and rear boundaries (assumed) (>=) |
| Design A check row | 68 / 68 spaces | PARK-BMA | yes | BMA 2544 ข้อ 84(16), 84(3) | Parking inside the building: 68 of 68 spaces required (1,904 m2, counted in floor area); over 2,000 m2 of total floor area (assumed reading): at least 1 space per 120 m2 of non-parking floor area; the per-unit part needs the unit count (>=) |
| Design A check row | 9,998.95 / 4,000 m2 | EIA-FLAG | yes | MoNRE notification (No. 2) 2561 under NEQA s.48 (ONEP); research/regulations.md E1 and §8 call 14 | EIA report required (4,000 m2 or 80 units or more) (<) |
| Design B check row | 9,315.98 / 19,202.64 m2 | Z10-FAR | yes | CP2556 ข้อ 17 | Floor area within FAR 8 (<=) |
| Design B check row | 720.1 / 372.64 m2 | Z10-OSR | yes | CP2556 ข้อ 17 | Open space at least 4% of floor area (>=) |
| Design B check row | 720.1 / 186.32 m2 | Z10-PLANTED | yes | CP2556 ข้อ 17; open-space definition MR55 ข้อ 1 / MR33 ข้อ 1 | Planted ground at least 50% of the required open space (4% of floor area) (>=) |
| Design B check row | 21 / 23 m | R-CLASS-HIGH | yes | MR33 ข้อ 1; MR55 ข้อ 44 ¶2 | Under 23 m (not high-rise), to the highest part (<) |
| Design B check row | 9,315.98 / 10,000 m2 | R-CLASS-XL | yes | MR33 ข้อ 1 | Under 10,000 m2 (not extra-large) (<) |
| Design B check row | 2 / 2 m | R-55-cl41 | yes | MR55 ข้อ 41 | Road setback from the boundary (road 8.0 m) (>=) |
| Design B check row | 21 / 21 m | R-55-cl44 | yes | MR55 ข้อ 44 | Height within 2 x distance to the far side of the road (<=) |
| Design B check row | 720.1 / 504.07 m2 | R-55-cl33 | yes | MR55 ข้อ 33 | Open ground at least 30% of the largest floor (>=) |
| Design B check row | 720.1 / 720.1 m2 | BMA-52-1 | yes | BMA 2544 ข้อ 52(1) | Open ground at least 30% of the plot (Bangkok, residential) (>=) |
| Design B check row | 2 / 2 m | BMA-55 | yes | BMA 2544 ข้อ 55 | Over 15 m: 2 m from every boundary (>=) |
| Design B check row | 3 / 3 m | R-SMALL-SIDE | yes | MR55 ข้อ 50 / BMA 2544 ข้อ 54 (walls with openings above 9 m) | 3 m from side and rear boundaries (assumed) (>=) |
| Design B check row | 63 / 63 spaces | PARK-BMA | yes | BMA 2544 ข้อ 84(16), 84(3) | Parking inside the building: 63 of 63 spaces required (1,764 m2, counted in floor area); over 2,000 m2 of total floor area (assumed reading): at least 1 space per 120 m2 of non-parking floor area; the per-unit part needs the unit count (>=) |
| Design B check row | 9,315.98 / 4,000 m2 | EIA-FLAG | yes | MoNRE notification (No. 2) 2561 under NEQA s.48 (ONEP); research/regulations.md E1 and §8 call 14 | EIA report required (4,000 m2 or 80 units or more) (<) |
| Rules list | 19,202.64 m2 | Z10-FAR | yes | CP2556 ข้อ 17 | 8 x 2,400 m2 |
| Rules list | 4 % of floor area | Z10-OSR | yes | CP2556 ข้อ 17 | open ground / floor area |
| Rules list | 50 % of required open space | Z10-PLANTED | yes | CP2556 ข้อ 17; open-space definition MR55 ข้อ 1 / MR33 ข้อ 1 | permeable, planted |
| Rules list | 23 m | R-CLASS-HIGH | yes | MR33 ข้อ 1; MR55 ข้อ 44 ¶2 | height to the highest part, overrun included |
| Rules list | 10,000 m2 | R-CLASS-XL | yes | MR33 ข้อ 1 | total floor area |
| Rules list | 10 m | R-33-road | yes | MR33 ข้อ 2 (as amended by ฉบับ 50, 2540) | road 8.0 m, frontage 40.0 m |
| Rules list | 6 m | R-33-cl4 | yes | MR33 ข้อ 4 | from every boundary |
| Rules list | 2 m from the boundary | R-55-cl41 | yes | MR55 ข้อ 41 | 6 - 8.0 / 2 |
| Rules list | 16 m at the boundary | R-55-cl44 | yes | MR55 ข้อ 44 | 2 x (road 8.0 m + distance back) |
| Rules list | 2 m | BMA-55 | yes | BMA 2544 ข้อ 55 | over 15 m, all round |
| Rules list | 3 m | R-SMALL-SIDE | yes | MR55 ข้อ 50 / BMA 2544 ข้อ 54 (walls with openings above 9 m) | side and rear (assumed) |

### Soi 35, 12 m road

Site sentence: This plot is limited by its floor area ratio: FAR 8 allows at most 19,202 m2 of floor area.
Capacity sentence: Capacity: about 19,202 m2, set by the floor area ratio (FAR). FAR alone would allow 19,202 m2; the largest design this search found in the allowed space holds about 35,626 m2.
Design sentence: Design A: 20 floors, 63.0 m high, 19,202 m2 of floor area, high-rise and extra-large.
Design sentence: Design B: 6 floors, 21.0 m high, 9,998 m2 of floor area, neither high-rise nor extra-large (under 23 m and under 10,000 m2).

| Shown on | Number(s) | Rule id | In rules.json | Clause | Working |
|---|---|---|---|---|---|
| Design A check row | 19,202.58 / 19,202.64 m2 | Z10-FAR | yes | CP2556 ข้อ 17 | Floor area within FAR 8 (<=) |
| Design A check row | 1,440.2 / 768.1 m2 | Z10-OSR | yes | CP2556 ข้อ 17 | Open space at least 4% of floor area (>=) |
| Design A check row | 548.72 / 384.05 m2 | Z10-PLANTED | yes | CP2556 ข้อ 17; open-space definition MR55 ข้อ 1 / MR33 ข้อ 1 | Planted ground at least 50% of the required open space (4% of floor area) (>=) |
| Design A check row | 12 / 10 m | R-33-road | yes | MR33 ข้อ 2 (as amended by ฉบับ 50, 2540) | Road right-of-way at least 10 m (>=) |
| Design A check row | 40 / 12 m | R-33-road | yes | MR33 ข้อ 2 (as amended by ฉบับ 50, 2540) | Frontage on that road at least 12 m (>=) |
| Design A check row | (none: needs review)  | R-33-onward | yes | MR33 ข้อ 2 | The road connects onward to a road at least as wide (check on site) (>=) |
| Design A check row | 12 m | R-33-strip | yes | MR33 ข้อ 2 ¶3; CHALLENGE.md C.12 | A strip at least 12.0 m wide runs from the road to the building (check the access layout) (>=) |
| Design A check row | 6 m | R-33-cl3 | yes | MR33 ข้อ 3 | A 6.0 m fire road reaches the building (kept clear of planting in this design) (>=) |
| Design A check row | 6 / 6 m | R-33-cl4 | yes | MR33 ข้อ 4 | 6 m from every boundary, road side included (above ground; the rule includes basements, the tool models none) (>=) |
| Design A check row | 1,440.2 / 720.1 m2 | R-33-cl6 | yes | MR33 ข้อ 6 | Open ground at least 30% of the plot (large building) (>=) |
| Design A check row | 28 / 10 m | R-33-roof | yes | MR33 ข้อ 29 | Clear roof deck at least 10 x 10 m (side of the largest square), beside a lift core of 50 m2 (design assumption, not law) (>=) |
| Design A check row | (none: needs review)  | R-33-2021 | yes | MR33 ข้อ 29/1 (amendment 69, 2564) | Fire-engine pad 3 x 10 m and ambulance bay 2.4 x 7 m within 60 m of the fire lift (>=) |
| Design A check row | 19.5 / 1.2 m | R-55-cl41 | yes | MR55 ข้อ 41 | Road setback from the boundary (road 12.0 m) (>=) |
| Design A check row | 63 / 63 m | R-55-cl44 | yes | MR55 ข้อ 44 | Height within 2 x distance to the far side of the road (<=) |
| Design A check row | 1,440.2 / 288.04 m2 | R-55-cl33 | yes | MR55 ข้อ 33 | Open ground at least 30% of the largest floor (>=) |
| Design A check row | 1,440.2 / 720.1 m2 | BMA-52-1 | yes | BMA 2544 ข้อ 52(1) | Open ground at least 30% of the plot (Bangkok, residential) (>=) |
| Design A check row | 6 / 2 m | BMA-55 | yes | BMA 2544 ข้อ 55 | Over 15 m: 2 m from every boundary (>=) |
| Design A check row | 130 / 130 spaces | PARK-BMA | yes | BMA 2544 ข้อ 84(16), 84(3) | Parking inside the building: 130 of 130 spaces required (3,640 m2, counted in floor area); over 2,000 m2 of total floor area (assumed reading): at least 1 space per 120 m2 of non-parking floor area; the per-unit part needs the unit count (>=) |
| Design A check row | 19,202.58 / 4,000 m2 | EIA-FLAG | yes | MoNRE notification (No. 2) 2561 under NEQA s.48 (ONEP); research/regulations.md E1 and §8 call 14 | EIA report required (4,000 m2 or 80 units or more) (<) |
| Design B check row | 9,998.94 / 19,202.64 m2 | Z10-FAR | yes | CP2556 ข้อ 17 | Floor area within FAR 8 (<=) |
| Design B check row | 733.84 / 399.96 m2 | Z10-OSR | yes | CP2556 ข้อ 17 | Open space at least 4% of floor area (>=) |
| Design B check row | 733.84 / 199.98 m2 | Z10-PLANTED | yes | CP2556 ข้อ 17; open-space definition MR55 ข้อ 1 / MR33 ข้อ 1 | Planted ground at least 50% of the required open space (4% of floor area) (>=) |
| Design B check row | 21 / 23 m | R-CLASS-HIGH | yes | MR33 ข้อ 1; MR55 ข้อ 44 ¶2 | Under 23 m (not high-rise), to the highest part (<) |
| Design B check row | 9,998.94 / 10,000 m2 | R-CLASS-XL | yes | MR33 ข้อ 1 | Under 10,000 m2 (not extra-large) (<) |
| Design B check row | 2 / 1.2 m | R-55-cl41 | yes | MR55 ข้อ 41 | Road setback from the boundary (road 12.0 m) (>=) |
| Design B check row | 21 / 28 m | R-55-cl44 | yes | MR55 ข้อ 44 | Height within 2 x distance to the far side of the road (<=) |
| Design B check row | 733.84 / 499.95 m2 | R-55-cl33 | yes | MR55 ข้อ 33 | Open ground at least 30% of the largest floor (>=) |
| Design B check row | 733.84 / 720.1 m2 | BMA-52-1 | yes | BMA 2544 ข้อ 52(1) | Open ground at least 30% of the plot (Bangkok, residential) (>=) |
| Design B check row | 2 / 2 m | BMA-55 | yes | BMA 2544 ข้อ 55 | Over 15 m: 2 m from every boundary (>=) |
| Design B check row | 3 / 3 m | R-SMALL-SIDE | yes | MR55 ข้อ 50 / BMA 2544 ข้อ 54 (walls with openings above 9 m) | 3 m from side and rear boundaries (assumed) (>=) |
| Design B check row | 68 / 68 spaces | PARK-BMA | yes | BMA 2544 ข้อ 84(16), 84(3) | Parking inside the building: 68 of 68 spaces required (1,904 m2, counted in floor area); over 2,000 m2 of total floor area (assumed reading): at least 1 space per 120 m2 of non-parking floor area; the per-unit part needs the unit count (>=) |
| Design B check row | 9,998.94 / 4,000 m2 | EIA-FLAG | yes | MoNRE notification (No. 2) 2561 under NEQA s.48 (ONEP); research/regulations.md E1 and §8 call 14 | EIA report required (4,000 m2 or 80 units or more) (<) |
| Rules list | 19,202.64 m2 | Z10-FAR | yes | CP2556 ข้อ 17 | 8 x 2,400 m2 |
| Rules list | 4 % of floor area | Z10-OSR | yes | CP2556 ข้อ 17 | open ground / floor area |
| Rules list | 50 % of required open space | Z10-PLANTED | yes | CP2556 ข้อ 17; open-space definition MR55 ข้อ 1 / MR33 ข้อ 1 | permeable, planted |
| Rules list | 23 m | R-CLASS-HIGH | yes | MR33 ข้อ 1; MR55 ข้อ 44 ¶2 | height to the highest part, overrun included |
| Rules list | 10,000 m2 | R-CLASS-XL | yes | MR33 ข้อ 1 | total floor area |
| Rules list | 10 m | R-33-road | yes | MR33 ข้อ 2 (as amended by ฉบับ 50, 2540) | road 12.0 m, frontage 40.0 m |
| Rules list | 6 m | R-33-cl4 | yes | MR33 ข้อ 4 | from every boundary |
| Rules list | 1.2 m from the boundary | R-55-cl41 | yes | MR55 ข้อ 41 | 12.0 x 10% |
| Rules list | 24 m at the boundary | R-55-cl44 | yes | MR55 ข้อ 44 | 2 x (road 12.0 m + distance back) |
| Rules list | 2 m | BMA-55 | yes | BMA 2544 ข้อ 55 | over 15 m, all round |
| Rules list | 3 m | R-SMALL-SIDE | yes | MR55 ข้อ 50 / BMA 2544 ข้อ 54 (walls with openings above 9 m) | side and rear (assumed) |

Parameters used in the sentences (rules.json "parameters"): floorHeight 3, overrun 3, parkingAreaPerSpace 28, liftCoreArea 50, minFloorPlate 400, maxSlenderness 8, minAvgFlatSize 20.
# Presets (block 7), with five figures each to check by hand

Bundled data: src/state/presets.ts. The Soi 39 ring is the plot drawn on the live
site (src/state/__tests__/fixtures/soi39-plot.json). The first preset loads on page
open. Zone ย.10: FAR 8, OSR 4%. Floors 3 m, lift overrun 3 m.

## 1. Soi 35, 8 m road (condo), loads on open

A 40 x 60 m plot on Soi Sukhumvit 35 (40 m along the soi, 60 m deep), found by searching the demo
area's mapped roads for a plot on a minor soi with no other public road within the warning distance of
its side and rear edges, and none through it; checked in the app (no warning on open, smoke-tested).

| # | Figure | By hand | Engine |
|---|---|---|---|
| 1 | Plot area | 40 x 60 = 2,400 m2 | 2,400.2 m2 (19,202 / 8) |
| 2 | FAR cap | 8 x 2,400.2 = 19,202 m2 | 19,202 m2 |
| 3 | Road setback, 8 m soi (MR55 ข้อ 41) | 6 - 8 / 2 = 2 m | 2 m |
| 4 | Footprint after 2 m front, 3 m sides and rear | (40 - 3 - 3) x (60 - 2 - 3) = 34 x 55 = 1,870 m2 | envelope holds about 10,081 m2 |
| 5 | Class cap (road under 10 m) | 6 floors x 3 m + 3 m overrun = 21 m < 23 m; 6 x 1,870 = 11,220 > 10,000, so floor area is cut to just under 10,000 | Design A 6 floors, 21.0 m, 9,998 m2 |

## 2. Soi 35, 12 m road (condo)

| # | Figure | By hand | Engine |
|---|---|---|---|
| 1 | Large buildings allowed | road 12 m and frontage 40 m, both at least 12 m (MR33 ข้อ 2) | high-rise offered |
| 2 | FAR cap binds | 8 x 2,400.2 = 19,202 m2 | Design A 19,202 m2 |
| 3 | Height | 20 floors x 3 m + 3 m = 63 m | 63.0 m |
| 4 | Design B (other class) | the 8 m figures: 6 floors, 21 m, just under 10,000 m2 | 9,998 m2 |
| 5 | Envelope room | well above FAR | about 35,626 m2 |

## 3. Soi 39, second road alongside (condo, 8 m road assumed)

Ruling of 3 Dec. The plot drawn on the live site had Soi Phrom Sak (`minor`) crossing it about 10 m
inside its north edge. Moved south: the north side now runs 4 m off the soi's mapped centreline, the
west side stays on Soi 39 (drawn as two edges). It opens with the road warning on the north edge;
neither road is marked or confirmed by the tool. Figures below are with nothing marked.

Local corners (metres, east and north of the south-east corner): (0, 0), (0.48, 23.92),
(-59.06, 27.36), (-59.00, 21.10), (-60.00, 1.10). Soi Phrom Sak as mapped runs from (-63.3, 31.6)
to (56.2, 24.7): at x = 0.48 it is at y = 27.88 and at x = -59.06 at y = 31.36, 3.96 m off the north
edge at both ends.

| # | Figure | By hand | Engine |
|---|---|---|---|
| 1 | Plot area | shoelace of the corners above = 1,497.3 m2 | 1,497.3 m2 (11,978.7 / 8) |
| 2 | FAR cap | 8 x 1,497.3 = 11,978 m2 | 11,978.7 m2 |
| 3 | Road setback, 8 m soi (MR55 ข้อ 41) | 6 - 8 / 2 = 2 m | 2 m |
| 4 | Footprint after 2 m front, 3 m sides and rear | length 59.5 - 2 - 3 = 54.5 m; mean depth (23.9 + 26.3) / 2 - 3 - 3 = 19.1 m; 54.5 x 19.1 = 1,041 m2 | 1,044.2 m2 |
| 5 | What stops Design A being larger (corrected 3 Dec, review 2 S10) | One more floor: 7 x 3 + 3 = 24 m >= 23, a high-rise, which a road under 10 m does not allow (MR33). A larger plate: it already fills the footprint, so it crosses the 3 m side and rear distance, and the ground it may cover is 70% x 1,497.3 = 1,048.1 m2, while 5% more than 1,044 is 1,096. FAR (11,978) is far off: A uses 52% of it | binding class; limit named: the 8 m road's class, 30% open ground, 3 m side and rear distance; allowed space (search with FAR off) 6,258 m2 = Design A, 6 floors, 21.0 m, 6,258 m2 |

The old row said "capacity 6,256 m2, binding envelope": an estimate that sampled each floor plate and
came out 3 m2 under Design A itself. It is no longer used; the allowed space is now a real search.

Design B (3,957 m2, 6 floors) is shown because it differs from A by 85% more planted ground and a
37% smaller floor plate (A/B ruling, 3 Dec).

## (retired) Soi 39, 12 m road: replaced by Soi 35 at 12 m

1. FAR binds: 19,104.96 m2. Design A is 18,901 m2, at or under that.
2. Height: 18 floors x 3 + 3 = 57 m >= 23, so high-rise; 18,901 >= 10,000, so extra-large.
3. Height line (MR55 ข้อ 44): 2 x (12 + d) >= 57, so the face is at least d = 57 / 2 - 12 = 16.5 m back (the road-setback row measures 16.5).
4. Road setback (MR55 ข้อ 41), road 10 to 20 m: 10% x 12 = 1.2 m (limit shown as ">= 1.2 m").
5. Open space 4% x 18,901.51 = 756.06 m2, and planted ground half of it = 378.03 m2. Open ground 30% of the plot (MR33 ข้อ 6) = 716.43 m2.

## 4. Blocked: 6 m lot (condo, 8 m road)

1. Plot about 6 x 30 = 180 m2 (the engine has 179.6: "FAR alone would allow 1,437 m2" = 8 x 179.6).
2. Road 8 m < 10 m: small class only, so 3 m from every boundary that is not on the road (R-SMALL-SIDE).
3. Width left between the two side boundaries: 6 - 3 - 3 = 0 m.
4. So the buildable footprint is 0 m2 whatever the depth.
5. Result: "nothing buildable is left" (error no-footprint), with no design and capacity 0.

Note: lots 8 to 12 m wide on the same soi end in "no legal design" instead. The footprint
is under the 400 m2 minimum floor plate, which is a design assumption, not law.

## Search fix (4 Dec): what changed in the presets

Every podium height and plates that just fit an area rule (docs/DECISIONS.md D14). Old and new search
compared in one process (docs/review-fixes/search-fix.md, search-fix-presets.jsonl):

| Preset | Design A | Design B | Allowed space (search with FAR and the office rule off) |
|---|---|---|---|
| Soi 35, 8 m | unchanged: 9,998.95 m2, 6 floors (5 x 1,669.3 + top floor 1,652.3), 21 m, planted 731.0 m2 | unchanged: 6,672.26 m2, 6 x 1,112.0, 21 m, planted 1,288.3 m2 | unchanged, 9,998.95 |
| Soi 35, 12 m | unchanged: 19,202.74 m2, 20 x 960.1, 63 m | unchanged: 9,998.94 m2, 6 x 1,666.5 | 19,409 -> 25,375 m2 (the search finds a larger design with FAR off) |
| Soi 39 | unchanged: 6,258.81 m2, 6 floors (5 x 1,044.2 + 1,037.6), planted 453.1 m2 | unchanged: 3,957.84 m2, 6 x 659.6, planted 837.7 m2 | unchanged, 6,258.81 |
| 6 m lot | no design (unchanged) | - | - |

Each B still meets its difference thresholds against A (it is the same B): Soi 35 8 m, 76% more planted
ground and a 33% smaller plate; Soi 39, 85% more planted ground and a 37% smaller plate.

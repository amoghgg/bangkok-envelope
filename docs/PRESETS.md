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

## 3. Soi 39, lanes nearby (condo, 8 m road; was "Soi 39, 8 m road")

No longer opens first (3 Dec): the map shows Soi Phrom Sak (`minor`) crossing the plot about 10 m
inside its north edge, and service ways beside edges 1 and 2. It opens blocked by the road-through
sentence until the user confirms; its figures below are those after confirming.


1. Plot area about 2,388.12 m2, so FAR allows 8 x 2,388.12 = 19,104.96 m2 (panel: "FAR alone would allow 19,104 m2").
2. Road 8 m < 10 m (MR33 ข้อ 2): only a building under 23 m and under 10,000 m2. The capacity is just under 10,000, set by the road.
3. Height: 6 floors x 3 + 3 = 21 m < 23. 7 floors would be 24 m, high-rise, so not allowed. Design A has 6 floors at 21.0 m.
4. Road setback for a building over 2 storeys on a road under 10 m (MR55 ข้อ 41): 6 m from the centreline - 8 / 2 = 2 m from the boundary.
5. Open ground 30% of the plot (BMA 52(1)): 0.30 x 2,388.12 = 716.44 m2. So a plate is at most 2,388.12 - 716.44 = 1,671.7 m2, and 6 plates hold up to 10,030 m2 ("the allowed space could hold about 10,030 m2"). Design A is 9,998 m2.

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

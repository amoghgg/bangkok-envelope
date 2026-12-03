# Presets (block 7), with five figures each to check by hand

Bundled data: src/state/presets.ts. The Soi 39 ring is the plot drawn on the live
site (src/state/__tests__/fixtures/soi39-plot.json). The first preset loads on page
open. Zone ย.10: FAR 8, OSR 4%. Floors 3 m, lift overrun 3 m.

## 1. Soi 39, 8 m road (condo), loads on open

1. Plot area about 2,388.12 m2, so FAR allows 8 x 2,388.12 = 19,104.96 m2 (panel: "FAR alone would allow 19,104 m2").
2. Road 8 m < 10 m (MR33 ข้อ 2): only a building under 23 m and under 10,000 m2. The capacity is just under 10,000, set by the road.
3. Height: 6 floors x 3 + 3 = 21 m < 23. 7 floors would be 24 m, high-rise, so not allowed. Design A has 6 floors at 21.0 m.
4. Road setback for a building over 2 storeys on a road under 10 m (MR55 ข้อ 41): 6 m from the centreline - 8 / 2 = 2 m from the boundary.
5. Open ground 30% of the plot (BMA 52(1)): 0.30 x 2,388.12 = 716.44 m2. So a plate is at most 2,388.12 - 716.44 = 1,671.7 m2, and 6 plates hold up to 10,030 m2 ("the allowed space could hold about 10,030 m2"). Design A is 9,998 m2.

## 2. Soi 39, 12 m road (condo)

1. FAR binds: 19,104.96 m2. Design A is 18,901 m2, at or under that.
2. Height: 18 floors x 3 + 3 = 57 m >= 23, so high-rise; 18,901 >= 10,000, so extra-large.
3. Height line (MR55 ข้อ 44): 2 x (12 + d) >= 57, so the face is at least d = 57 / 2 - 12 = 16.5 m back (the road-setback row measures 16.5).
4. Road setback (MR55 ข้อ 41), road 10 to 20 m: 10% x 12 = 1.2 m (limit shown as ">= 1.2 m").
5. Open space 4% x 18,901.51 = 756.06 m2, and planted ground half of it = 378.03 m2. Open ground 30% of the plot (MR33 ข้อ 6) = 716.43 m2.

## 3. Blocked: 6 m lot (condo, 8 m road)

1. Plot about 6 x 30 = 180 m2 (the engine has 179.6: "FAR alone would allow 1,437 m2" = 8 x 179.6).
2. Road 8 m < 10 m: small class only, so 3 m from every boundary that is not on the road (R-SMALL-SIDE).
3. Width left between the two side boundaries: 6 - 3 - 3 = 0 m.
4. So the buildable footprint is 0 m2 whatever the depth.
5. Result: "nothing buildable is left" (error no-footprint), with no design and capacity 0.

Note: lots 8 to 12 m wide on the same soi end in "no legal design" instead. The footprint
is under the 400 m2 minimum floor plate, which is a design assumption, not law.

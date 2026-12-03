# Hand check: golden case D-station, new Design A (search fix, 4 Dec)

Case D-station (src/engine/__tests__/cases.json): plot 40 m x 60 m (2,400 m2), corners (-20, -30) to
(20, 30). Road along the south side: centreline y = -35, 10 m wide, so the boundary is y = -30 and the
far side of the road is y = -40. Office, nearest station 400 m. Floor height 3 m, overrun 3 m (on the
whole top floor). FAR 8.

Old Design A (before the search fix): 21 floors x 868.0 m2 = 18,228 m2, 66 m, one block.
New Design A: 19,199.94 m2, 18 floors, 57 m: a lower part of 17 floors and 1 floor set back on top.
Every number below can be redone on a calculator; the engine's own figures are in brackets.

## 1. Plates

Lower part, floors 1 to 17: x from -14 to 14, y from -14.5 to 23.7618.
- width 14 - (-14) = 28 m
- depth 23.7618 - (-14.5) = 38.2618 m
- area 28 x 38.2618 = 1,071.33 m2

Set-back floor, floor 18: x from -14 to 14, y from -11.5 to 23.7618.
- width 28 m
- depth 23.7618 - (-11.5) = 35.2618 m
- area 28 x 35.2618 = 987.33 m2
- its front wall is 3 m further back than the lower part's (-11.5 against -14.5)

## 2. Clearance on each side (boundary to wall)

| side | boundary | wall | clearance | needed |
|---|---|---|---|---|
| west | x = -20 | x = -14 | 6.0 m | 6 m (R-33-cl4, large building, every boundary) |
| east | x = 20 | x = 14 | 6.0 m | 6 m |
| rear (north) | y = 30 | y = 23.7618 | 6.24 m | 6 m |
| front (road), lower part | y = -30 | y = -14.5 | 15.5 m | 6 m (R-33-cl4); 1 m (R-55-cl41, 10 m road) |
| front (road), set-back floor | y = -30 | y = -11.5 | 18.5 m | as above |

[engine: R-33-cl4 measured 6, limit 6; R-55-cl41 measured 15.5, limit 1; BMA-55 measured 6, limit 2]

## 3. Height line (R-55-cl44: height at most 2 x the distance to the far side of the road)

Front wall of the lower part:
- distance to the far side of the road = 15.5 + 10 = 25.5 m
- allowed height 2 x 25.5 = 51 m
- the lower part's roof: 17 floors x 3 m = 51 m. 51 <= 51: passes, exactly at the line.

Front wall of the set-back floor:
- distance to the far side of the road = 18.5 + 10 = 28.5 m
- allowed height 2 x 28.5 = 57 m
- the top: 18 floors x 3 m = 54 m, plus the 3 m overrun = 57 m. 57 <= 57: passes, exactly at the line.

[engine: R-55-cl44 measured 51, limit 51 (the lower part's face binds)]

## 4. Floors and height

17 + 1 = 18 floors; 18 x 3 = 54 m to the roof slab; with the 3 m overrun, 57 m.
57 m is 23 m or more, so high-rise; the floor area is over 10,000 m2, so extra-large (large-building rules).
The road is 10 m (at least 10 m: R-33-road passes) and the frontage 40 m (at least 12 m).

## 5. Floor area

- lower part: 17 x 1,071.33 = 18,212.61 m2
- set-back floor: 987.33 m2
- total: 18,212.61 + 987.33 = 19,199.94 m2

## 6. FAR

8 x 2,400 = 19,200 m2 allowed. 19,199.94 <= 19,200: passes, 0.06 m2 under. [engine: 19,199.94]
The office rule (Z10-USE-OFFICE: over 10,000 m2 needs a 12 m road or a station within 500 m) passes
on the station: 400 m <= 500 m.

## 7. Open ground and planted ground

- open ground = plot - ground floor = 2,400 - 1,071.33 = 1,328.67 m2 [engine 1,328.67]
  - Z10-OSR: at least 4% of floor area = 0.04 x 19,199.94 = 768.00. 1,328.67 >= 768.00: passes.
  - R-33-cl6: at least 10% of the plot = 240. Passes.
  - R-55-cl33: at least 10% of the largest floor = 107.13. Passes.
- fire road: a 6 m ring round the building, not counted as planted:
  outer rectangle (28 + 12) x (38.2618 + 12) = 40 x 50.2618 = 2,010.47 m2 (it fits the plot: x from -20
  to 20, y from -20.5 to 29.76); ring = 2,010.47 - 1,071.33 = 939.14 m2.
- planted ground = 1,328.67 - 939.14 = 389.53 m2 [engine 389.53]
  - Z10-PLANTED: at least 50% of the required open space = 0.5 x 768.00 = 384.00. 389.53 >= 384.00: passes.

## 8. What stops it

FAR: at 19,199.94 it is 0.06 m2 under 19,200. The limit sentence names the floor area ratio:
"This plot is limited by its floor area ratio: FAR 8 allows at most 19,200 m2 of floor area; Design A has 19,199 m2."

# Arithmetic for cases.json and the fixtures

Frame: local metres. Plot ring for A to E: x -20..20, y -30..30 (40 m frontage,
60 m deep), front edge y = -30 (south). Road centreline at y = -30 - w/2, far
side at y = -30 - w. Defaults: FAR 8, OSR 4%, planted 50% of REQUIRED open
space, floor 3.0 m, overrun 3 m (counted; decision 1, 3 Dec; was 1.5), 28 m2 per space, parking per 120 m2
of NON-PARKING floor area, parking inside the building and counted in FAR.

Parking with parking inside the floor area (used throughout):
F = flats (non-parking) area, spaces = ceil(F / 120), P = 28 x spaces, total T = F + P.
Largest F for a cap T is found by integer search (checked by brute force):
T 9,999 -> F 8,095, 68 sp, 1,904; T 19,200 -> F 15,560, 130 sp, 3,640;
T 12,782 -> F 10,346, 87 sp, 2,436; T 11,704 -> F 9,480, 79 sp, 2,212;
T 9,996 -> F 8,092, 68 sp, 1,904; T 9,044 -> F 7,320, 61 sp, 1,708.

## Case A (road 12 m, condo)
- plotArea = 40 x 60 = 2,400
- capacity.byFar = 8 x 2,400 = 19,200; >= 10,000 so extra-large is possible
- regimes: road 12 >= 10 and frontage 40 >= 12 -> small and large
- setback.R-55-cl41.front: tall building, road 10..20 -> 12 / 10 = 1.2 m from boundary
- frontDistance.large = max(1.2, MR33 ข้อ 4 6) = 6
- footprint.large = (40 - 2x6) x (60 - 2x6) = 28 x 48 = 1,344 (x -14..14, y -24..24)
- heightAt.large.frontFace = 2 x (12 + 6) = 36 (face y = -24, far side y = -42)
- straightBlock.floors = floor((36 - 3) / 3.0) = floor(11.0) = 11; height 11 x 3 + 3 = 36 (exactly at the 36 m limit; passes, <=)
- straightBlock.gfa = 11 x 1,344 = 14,784
- frontDistance.small.over15m = max(cl41 1.2, BMA 55 2) = 2
- footprint.small.over15m = (40 - 3 - 3) x (60 - 2 - 3) = 34 x 55 = 1,870
- osr.required.atFullFar = 0.04 x 19,200 = 768; planted = 0.5 x 768 = 384
- openGround R-33-cl6 = BMA-52-1 = 0.30 x 2,400 = 720
- parking.atFullFar.totalBasis = 19,200 / 120 = 160 spaces; 160 x 28 = 4,480 (GEOMETRY.md's figure)
- parking.atFullFar.nonParkingBasis: F 15,560 (15,560/120 = 129.67 -> 130), P = 130 x 28 = 3,640, T = 19,200
- check.R-33-road: 12 >= 10, 40 >= 12, area <= 30,000 -> pass

## Case B (road 8 m, condo)
- regimes: 8 < 10 -> small only; largeRegimeSkippedBy R-33-road
- capacity.byClass = 9,999 (strictly: under 10,000); byFar 19,200; binding = class
- setback.R-55-cl41.front = 6 - 8/2 = 2; BMA 55 (> 15 m) 2 -> frontDistance 2
- footprint.small.over15m = (40 - 6) x (60 - 2 - 3) = 34 x 55 = 1,870
- heightAt.2mBack = 2 x (8 + 2) = 20; floors at front line floor((20 - 3)/3) = floor(5.67) = 5
- height.7Floors = 7 x 3 + 3 = 24 (>= 23: HIGH-RISE, forbidden on 8 m); face distance 24/2 - 8 = 12 - 8 = 4.
  The tallest legal small building is now 6 floors: 6 x 3 + 3 = 21 m, face 21/2 - 8 = 2.5 m back.
- height.8Floors = 8 x 3 + 3 = 27 >= 23 -> high-rise -> R-33-road fails on 8 m.
- plate.maxByBMA-52-1 = 2,400 - 720 = 1,680
- plate 1,666 (9,996 / 6): free ground 2,400 - 1,666 = 734; R-55-cl33 0.3 x 1,666 = 499.8
- surfaceParking.maxSpaces.plate1666 = floor((734 - 720) / 28) = floor(0.5) = 0. VERIFIED: parking must go inside.
- nonParkingBasis: F 8,095, 68 spaces (8,095/120 = 67.46 -> 68), P 1,904, T 9,999.
  GEOMETRY.md says "F x 1.233 = 9,999 -> about 8,100": continuous F = 9,999 / (1 + 28/120)
  = 8,107.3, but 8,107 needs 68 spaces = 1,904 -> T = 10,011, over the line. Integer answer 8,095.
- totalBasis: T 9,999 -> ceil(9,999/120) = ceil(83.3) = 84 spaces, P 2,352, F 7,647
- osr.required.at9999 = 0.04 x 9,999 = 399.96; planted 0.5 x 399.96 = 199.98

## Case C
- C-height: 8 floors, 27 m (8 x 3 + 3) >= 23 -> highRise, regime large; road 8 < 10 -> R-33-road fail; not offered
  Plate (ruling 1, 3 Dec; the design had none, so the block filled the 28 x 48 footprint, the
  6 m fire road took all 1,056 m2 of open ground and planted ground was 0): 25 x 45 m from the
  6 m front line (x -12.5..12.5, y -24..21), every floor the same.
  - floor area 8 x 25 x 45 = 8 x 1,125 = 9,000 m2 (< 10,000: not extra-large)
  - clearances: front 6, sides (40 - 25) / 2 = 7.5, rear 60 - 6 - 45 = 9 (all >= 6)
  - height line at the front face: 2 x (8 + 6) = 28 >= 27
  - open ground 2,400 - 1,125 = 1,275; fire road 6 m round the plate (37 x 57 fits in 40 x 60):
    37 x 57 - 1,125 = 2,109 - 1,125 = 984; planted 1,275 - 984 = 291 >= 50% x 4% x 9,000 = 180
  - so the only fail is R-33-road (8 m < 10 m).
- C-area: 10,000 >= 10,000 -> extraLarge, 19.5 m < 23 -> not highRise; R-33-road fail
- C-area, S12 ruling (review 2, 3 Dec). The old design (6 floors, 10,000 m2, no plate) did not add up: in
  the large class the footprint 6 m in from every boundary of the 40 x 60 plot is 28 x 48 = 1,344, and
  6 x 1,344 = 8,064. An extra-large block under 23 m needs 6 floors of at least 10,000 / 6 = 1,666.7 m2,
  which no 40 x 60 plot holds inside 6 m clearances, so the plot is now 50 x 70 (3,500 m2), x -25..25,
  y -35..35, road 8 m (centreline y = -39), and the plate is stated:
  - plate x -16.75..16.75, y -28..22: 33.5 x 50 = 1,675; floor area 6 x 1,675 = 10,050 (>= 10,000: extra-large)
  - height 6 x 3 + 3 = 21 < 23: not high-rise; regime large
  - clearances: front -28 - (-35) = 7, sides 25 - 16.75 = 8.25, rear 35 - 22 = 13; R-33-cl4 6 m: 7 >= 6 pass;
    BMA-55 2 m pass; R-55-cl41 (road 8 < 10): 6 - 8/2 = 2 <= 7 pass
  - R-55-cl44 at the front face: 2 x (8 + 7) = 30 >= 21 pass
  - FAR 8 x 3,500 = 28,000 >= 10,050 pass
  - open ground 3,500 - 1,675 = 1,825; OSR 4% x 10,050 = 402 pass; BMA-52-1 and R-33-cl6 30% x 3,500 = 1,050
    pass; R-55-cl33 30% x 1,675 = 502.5 pass
  - fire road 6 m round the plate: (33.5 + 12) x (50 + 12) = 45.5 x 62 = 2,821, inside the plot
    (x -22.75..22.75, y -34..28); less the plate 1,675 = 1,146. Planted 1,825 - 1,146 = 679 >= 50% x 402 = 201 pass
  - R-33-road: road 8 < 10 -> fail (the case's one fail). Parking and EIA need review (no flat size).
  - engine (measureBlock, now measured in the stated class): open 1,825, planted 679, fails R-33-road only.

## Case D (road 10 m, office 12,000 m2)
- R-33-road: 10 >= 10, frontage 40 >= 12, 12,000 <= 30,000 -> pass
- design (ruling 2b, 3 Dec; was 10 floors, 12,000 m2, 33 m, which breached its own 32 m line
  and left no planted ground): 9 floors on a 28 x 42 m plate from the 6 m front line
  (x -14..14, y -24..18), every floor the same.
  - floor area 9 x 28 x 42 = 9 x 1,176 = 10,584 m2 (> 10,000: extra-large, triggers the office condition)
  - height 9 x 3 + 3 = 30 m (>= 23: high-rise); FAR 8 x 2,400 = 19,200 >= 10,584
  - R-55-cl44 at the front face (6 m back): 2 x (10 + 6) = 32 >= 30 (overrun over the whole top floor)
  - R-55-cl41 tall band, road 10 m: 10% x 10 = 1.0 m <= 6; BMA-55 2 m <= 6;
    R-33-cl4 6 m: front 6, sides (40 - 28) / 2 = 6, rear 60 - 6 - 42 = 12
  - R-33-road: 10 >= 10, frontage 40 >= 12, 10,584 <= 30,000
  - open ground 2,400 - 1,176 = 1,224: OSR 4% x 10,584 = 423.36; R-33-cl6 office 10% x 2,400 = 240
  - fire road 6 m round the plate: (28 + 12) x (42 + 12) - 1,176 = 2,160 - 1,176 = 984;
    planted 1,224 - 984 = 240 >= 50% x 4% x 10,584 = 211.68
  - roof: top plate 28 x 42, square 28 >= 10, beside a 50 m2 core
  - parking (office, 1 per 120 m2 of non-parking area): F + 28 x ceil(F / 120) <= 10,584 ->
    F 8,568, 72 spaces, 2,016 m2 (8,568 + 2,016 = 10,584)
  - so the only fail is Z10-USE-OFFICE (station 1,100 m); with the station at 400 m, nothing fails.
    Needs review, not fail: EIA (10,584 >= 4,000), onward road, access strip, fire road, fire pad.
- heightAt.large.frontFace = 2 x (10 + 6) = 32 (cl41: 10/10 = 1.0 < 6)
- R-33-cl6 office = 0.10 x 2,400 = 240
- Z10-USE-OFFICE: 12,000 > 10,000; road 10 < 12; station 1,100 > 500 -> fail.
  Station 400 <= 500 -> pass.

## Case E
- 11 floors, 11 x 3 + 3 = 36 m -> highRise; top plate 8 x 30: shorter side 8 < 10 -> R-33-roof fail
  Plate (ruling 1, 3 Dec; without one the block filled the 28 x 48 footprint and planted ground
  was 0): floors 1-10 on a 28 x 42 m plate from the 6 m front line (x -14..14, y -24..18), the
  11th floor 8 x 30 m.
  - floor area 10 x 1,176 + 8 x 30 = 11,760 + 240 = 12,000 m2
  - height line at the front face: 2 x (12 + 6) = 36 >= 36 (exactly on the line: passes, <=)
  - clearances: front 6, sides 6, rear 60 - 6 - 42 = 12
  - open ground 2,400 - 1,176 = 1,224; fire road 40 x 54 - 1,176 = 984;
    planted 1,224 - 984 = 240 >= 50% x 4% x 12,000 = 240 (exactly: passes, >=)
  - roof: the top floor's shorter side is 8 < 10, no clear 10 x 10 m deck -> R-33-roof fail,
    the only fail (the reason the case states).

## Thresholds
- height-23: >= 23 -> 22.99 false, 23.00 true
- overrun: 5 x 4.4 = 22.0; +1.5 = 23.5 (counted) -> true; 22.0 (not counted) -> false.
  (Case B pair, 3 m overrun) 6 x 3 + 3 = 21 false (T-ov-6); 7 x 3 + 3 = 24 true (T-ov-7)
- area-10000: >= 10,000 -> 9,999 / 9,999.99 false, 10,000 true
- area-30000: > 30,000 needs 18. 30,000 on 10 -> pass; 30,001 on 10 / 17.99 -> fail; on 18 -> pass
- road-10: 9.99 < 10 -> fail, small only; 10 -> pass, both regimes
- frontage-12: 11.9 < 12 -> fail, small only; 12 -> pass
- cl41-bands (tall: > 2 storeys or > 8 m; from boundary):
  5.99: 6 - 2.995 = 3.005 (general rule 3 - 2.995 = 0.005 is smaller); 6: 6 - 3 = 3.0;
  8: 6 - 4 = 2.0; 9.99: 6 - 4.995 = 1.005; 10: 10/10 = 1.0; 12: 1.2; 20: 20/10 = 2.0; 20.01: 2.0.
  Small (2 storeys, 8 m): 5.99: 3 - 2.995 = 0.005; 6: no band in the docs -> 0
- two-storey-switch: 2 storeys at 8.00 m is not over either -> general -> road 8 >= 6 -> 0;
  8.01 m or 3 storeys -> tall -> 6 - 4 = 2.0
- office-10000: > 10,000 triggers. 10,000 -> pass. 10,001 with road 10 and station 1,100 -> fail;
  road 12 -> pass; road 11.99 -> fail; station 400 -> pass; station unknown -> manual
- station-500: <= 500 -> 500 pass, 500.01 fail
- hotel-80: > 80 rooms triggers. 80 pass; 81 on 10 m fail; 81 on 12 m pass; unknown on 10 m manual;
  unknown on 12 m pass (road satisfies it whatever the count)
- roof-deck: shorter side >= 10. 10 x 10 pass; 9.99 fail; 8 x 30 fail; not high-rise -> does not apply
- open-space-class-switch: office plate 1,000 on 2,400: small 0.10 x 1,000 = 100, open 200 pass;
  large 0.10 x 2,400 = 240, open 200 fail. Condo: BMA 0.30 x 2,400 = 720, open 700 fail
- planted-vs-parking: required 0.5 x 0.04 x 9,999 = 199.98. Open 734 unchanged by surface parking.
  0 spaces: planted 734 pass; 5: 734 - 140 = 594 pass; 20: 734 - 560 = 174 fail
- basement: >= 6. 5.99 fail, 6 pass, 0 fail
- bma55-15m: over 15 m -> 2 m. 15.00 -> limit 0 (1 m branch not in RULES.md); 15.01 at 1.2 fail; at 2 pass
- parking-2000: large building > 2,000 m2. Office 2,000 -> per-use unverified -> manual.
  Office 2,001 -> ceil(2,001/120) = ceil(16.675) = 17, 17 x 28 = 476.
  Condo 2,001 unknown units -> 17 from 1/120, per-unit part manual.
  Condo 2,001, 30 units -> max(17, 30) = 30, 840. Condo 2,000, 10 units -> not large -> 10, 280
- eia: units >= 80 or area >= 4,000. 79/3,999 no; 80 yes; 4,000 yes; unknown units at 3,999 -> manual

## Decision 1 (3 Dec): overrun 3 m. What changed in cases.json, by hand
- defaults.overrun 1.5 -> 3.
- A straightBlock.height: 11 x 3 + 3 = 36 (was 34.5). Floors unchanged: floor((2 x (12 + 6) - 3) / 3) = 11.
- B floors.atFrontLine: floor((20 - 3) / 3) = 5 (was 6).
- B height.7Floors: 7 x 3 + 3 = 24 (was 22.5). faceSetback.for7Floors: 24 / 2 - 8 = 4 (was 3.25).
- B height.8Floors: 8 x 3 + 3 = 27 (was 25.5). cls.8Floors.highRise still true.
- C-height design.height 8 x 3 + 3 = 27; C-area 6 x 3 + 3 = 21; D 10 x 3 + 3 = 33; E 11 x 3 + 3 = 36.
  Their expected classes and check results are unchanged (C-area 21 < 23 still not high-rise).
- T-ov-7 / T-ov-8 (7 and 8 floors at +1.5) replaced by T-ov-6 (6 x 3 + 3 = 21, not high-rise)
  and T-ov-7 (7 x 3 + 3 = 24, high-rise): the Case B pair either side of 23 m under the new overrun.
- Unchanged and still valid: every area, parking, open-space and setback value in A and B.
  Case B's scheme still works: 6 floors x 1,666 = 9,996 at 21 m needs the face 2.5 m back;
  the footprint from 2.5 m is 34 x 54.5 = 1,853 >= 1,666.
- NOT updated: the fixture arithmetic below and fixtures/*.json still use 1.5 m (they are UI
  placeholders, not engine expectations).

## Fixtures (fixtures/output.caseA.json, output.caseB.json)
Hand-built placeholders for the map and UI. They are NOT engine expectations;
golden values are only the ones in cases.json.

Case A design A: plate x -14..14, y -24..17.5 = 28 x 41.5 = 1,162; 11 floors -> 12,782; height 34.5.
- Open ground 2,400 - 1,162 = 1,238.
- Fire road modelled as a 6 m band round the building, all inside the 6 m clearance:
  sides 2 x 6 x 41.5 = 498; front and rear 2 x 28 x 6 = 336; corners 4 x 36 = 144; total 978.
- Planted = 1,238 - 978 = 260 (the rear strip 40 x 6.5).
- Required: OSR 0.04 x 12,782 = 511.28; planted 255.64 <= 260 pass; cl6 and BMA 720.
- cl33: 0.3 x 1,162 = 348.6.
- Parking: F 10,346, 87 spaces, 2,436.
- The 6.5 m rear strip is the least d with 40d >= 0.02 x 308 x (48 - d), i.e. d >= 6.41.
Case A design B: plate 28 x 38 = 1,064; 11 floors -> 11,704 (>= 0.9 x 12,782 = 11,503.8).
- Open 1,336; fire road 456 + 336 + 144 = 936; planted 400 (40 x 10).
- Required planted 234.08; OSR 468.16; cl33 319.2. Parking: F 9,480, 79 spaces, 2,212.
Case A capacity.byEnvelope (LLD §4 floorSlices on the large footprint, slice at z = 3k):
- k = 1..12 full: 12 x 1,344 = 16,128.
- k = 13..43: 28 x (66 - 1.5k), summed 28 x 744 = 20,832 (stop when < 36 m2).
- Total 36,960; ground-coverage cap 2,400 - 720 = 1,680 does not bite; binding FAR.
Case A mesh: wedge over the large footprint, top z = 2 (y + 42): 36 at y -24, 132 at y 24.

Case B design A: plate x -17..17, y -28..21 = 34 x 49 = 1,666; 6 floors -> 9,996; 19.5 m <= 20.
- Open 734 >= 720. Planted 734 (no fire road in the small regime, no surface parking).
- Parking: F 8,092, 68 spaces, 1,904.
Case B design B: plate x -17..17, y -26.5..11.5 = 34 x 38 = 1,292; 7 floors -> 9,044; 22.5 m.
- Height limit at 3.5 m back 2 x 11.5 = 23 >= 22.5. Open and planted 1,108; required planted 180.88.
- Parking: F 7,320, 61 spaces, 1,708.
Case B capacity.byEnvelope: slices k = 1..6 full 1,870, k = 7 (z 21) y >= -27.5 -> 34 x 54.5 = 1,853;
k = 8 is z 24 >= 23, stop. Each slice capped at coverage 1,680 -> 7 x 1,680 = 11,760. byClass 9,999, binding class.
Case B mesh: top z = min(2 (y + 38), 23): 20 at y -28, 23 from y -26.5 to 27.

## Case E, planted-ground margin (review 2 ruling, 3 Dec)
Before: plate 28 x 42 (y -24..18): open 2,400 - 1,176 = 1,224, fire road (28 + 12) x (42 + 12) - 1,176 = 984,
planted 240 against 50% x 4% x 12,000 = 240: a pass only at equality. Now the plate is 28 x 40 (y -24..16):
- plate 28 x 40 = 1,120; floors 10 x 1,120 + the 8 x 30 = 240 top floor = 11,440 m2; height 11 x 3 + 3 = 36 (high-rise)
- open ground 2,400 - 1,120 = 1,280; fire road (28 + 12) x (40 + 12) - 1,120 = 2,080 - 1,120 = 960 (x -20..20,
  y -30..22, inside the plot)
- planted 1,280 - 960 = 320 >= 50% x 4% x 11,440 = 228.8: a margin of 91.2
- OSR 4% x 11,440 = 457.6 <= 1,280; BMA-52-1 and R-33-cl6 720 <= 1,280; R-55-cl33 30% x 1,120 = 336 <= 1,280
- clearances front 6, sides 6, rear 30 - 16 = 14 (R-33-cl4 pass); R-55-cl44 2 x (12 + 6) = 36 >= 36 (unchanged)
- FAR 19,200 >= 11,440; R-33-road 12 >= 10 and 11,440 <= 30,000
- roof: top plate 8 x 30, square 8 < 10 -> R-33-roof fail, the case's one fail (unchanged)
- engine (measureBlock): open 1,280, planted 320, limit 228.8, fails R-33-roof only.

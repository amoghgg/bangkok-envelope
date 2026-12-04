# Geometry engine

Pure functions. No map, no UI. Units are metres, in a local flat frame.

## Steps

1. Project the plot polygon from lat/lng to local metres.
2. Classify each edge: front (touches the chosen road), side, rear.
3. Setbacks: offset each edge inward by its own distance (R1, R5, R7).
   The result is the buildable footprint.
4. Height field: for any point p in the footprint,
       hMax(p) = min( 2 * distance(p, far side of the NEAREST road),
                      just under 23 m in the small regime )
   Height counts the lift overrun. Check every public road touching or
   near the plot, including a lane behind it, and take the lowest limit.
5. Allowed space = the footprint lifted up to hMax. For a straight road this
   is a wedge: a prism with one sloping top face.
6. Floor capacity: slice the solid once per floor and add up the slice areas.
   Floor k counts only if k floors plus the lift overrun fit, so slice k is
   taken at k x 3.0 m + overrun, not at k x 3.0 m (decision 4, 3 Dec).
   Case B at overrun 3 m: 6 floors (21 m; 7 floors would be 24 m), each
   capped at 1,680 m2, so the space could hold 10,080 m2.
7. Compare with FAR x plot area. Whichever is smaller is the real limit.
8. Designs: generate candidates, then run every check on each.

## Why it is a slope

The far side of the road is a line on the ground. The rule says height may
not exceed twice the distance to that line. Points further back are further
from the line, so they may be taller. The limit surface is a plane through
the far road edge, rising at 2:1 (about 63.4 degrees).

For a curved or angled road the surface is not one plane. Compute
distance-to-far-edge per point (or per vertex of a fine grid) instead of
assuming a single plane.

## Hand-worked test cases (zone ย.10: FAR 8, OSR 4%; 3.0 m floors; 3 m overrun, decision 1)

Case A. Plot 40 x 60 m, road 12 m, housing.
- Plot area                        2,400 m2
- FAR allowance                    8 x 2,400 = 19,200 m2  -> extra-large
- Class regime                     large (6 m from every boundary)
- Buildable footprint              28 x 48 = 1,344 m2
- Height limit at front face       2 x (12 + 6)  = 36 m
- Straight block at the front      (36 - 3) / 3.0 = 11 floors = 14,784 m2, 11 x 3 + 3 = 36 m
                                   (exactly at the 36 m line; passes, <=)
- Open space for OSR at full FAR   4% x 19,200 = 768 m2
- Planted ground                   half of that = 384 m2
- Open ground, 30% of plot         720 m2
- Parking at full FAR              on non-parking floor area (decision 2, ASSUMED):
                                   F + 28 x ceil(F / 120) <= 19,200 -> F 15,560 m2 of flats,
                                   130 spaces, 3,640 m2 of parking
- Road check                       12 m >= 10 m, frontage 40 m >= 12 m: pass

Case B. Same plot, road 8 m.
- Road under 10 m                  small regime only: under 23 m AND under 10,000 m2
- Floor area limit                 min(19,200, 9,999) = 9,999 m2. The road, not FAR.
- Road setback: 6 - 8/2            2 m from the front boundary
- Height limit at 2 m back         2 x (8 + 2) = 20 m -> floor((20 - 3) / 3) = 5 floors at the front line
- 6 floors (21 m with overrun)     needs the face 21/2 - 8 = 2.5 m back; the tallest legal design
- 7 floors (24 m with overrun)     high-rise, forbidden on this road (face would be 24/2 - 8 = 4 m back)
- 8 floors                         27 m: high-rise, forbidden on this road
- Plate limit                      30% of the plot open (Bangkok): plate <= 1,680 m2
- Gross scheme                     6 floors x 1,666 m2 = 9,996 m2 of building
- Parking cannot sit on the ground 2,400 - 1,666 = 734 m2 free, 720 m2 must stay open
- So parking goes inside           and counts toward the 9,999 m2 class line
- Flats F, parking 28 F / 120      F x 1.233 = 9,999 -> about 8,100 m2 of flats,
                                   about 68 spaces, about 1,900 m2 of parking
- RECHECK before using as a golden case: whether parking is counted per
  m2 or per unit, and whether it counts toward the class line. The first
  draft claimed 9,996 m2 of flats, which ignored parking.

Case C. Same plot, road 8 m, any design at 23 m or more, or 10,000 m2 or more.
- R-33-road                        FAIL. No such design may be offered.

Case D. Same plot, road 10 m, office. Design (ruling 2b, 3 Dec): 9 floors on a
28 x 42 m plate from the 6 m front line = 10,584 m2, 9 x 3 + 3 = 30 m.
- Height limit at the front face   2 x (10 + 6) = 32 m >= 30 m
- Planted ground                   open 2,400 - 1,176 = 1,224; fire road round the plate 984;
                                   planted 240 >= 2% x 10,584 = 211.68
- ย.10 condition                   office over 10,000 m2 needs a 12 m road
                                   or a station within 500 m. No station: FAIL.
                                   Same plot 400 m from a station: PASS.
- Every other rule passes or needs review (arithmetic in cases.notes.md).

Case E. High-rise whose top floor is 8 x 30 m (11 floors, 11 x 3 + 3 = 36 m).
- R-33-roof                        no clear 10 x 10 m deck: FAIL

## Two regimes, because class is an output
Clearances depend on class, class depends on the design, and the design
depends on the clearances. Break the circle by running the search twice:
- small regime: under 23 m and under 10,000 m2, smaller clearances
- large regime: 6 m everywhere, fire road, roof deck, road conditions
Keep every candidate that passes all checks in its own regime. On a soi
under 10 m only the small regime exists.

## Design generator

Both designs come from one search in which every candidate runs every
check, parking and planted ground included. Nothing is offered that has
not passed. Then pick two that differ for a reason:
- Design A: the most floor area this search found (designs within 1 m2 of it count as a tie,
  and a tie goes to the lower building: ruling of 3 Dec). It is not a proven maximum: on 172 random test plots measured against an extended finer search (seeds 900000 to 900198), 151 had a design; 132 matched it to within 0.01%; 16 were more than 2% smaller; the worst was 24.1% smaller, and that figure is a lower bound
  (docs/review-fixes/finer-search-ext-900000.jsonl; ruling of 4 Dec)
- Design B: the most planted ground among candidates within 10% of A's floor area that also differ from A by 2 or more floors, or 10% or more planted ground or largest floor plate (DECISIONS.md entry 28; src/engine/engine.ts); with none, A is shown alone and says why
Where both regimes are legal, prefer one design from each.

## Checks per design
road setback | boundary clearance for the class | under the height line |
class and road width | 10 x 10 m roof deck | fire road, pad and ambulance bay |
FAR | OSR | planted ground | open ground share | parking fits

# Geometry engine

Pure functions. No map, no UI. Units are metres, in a local flat frame.

## Steps

1. Project the plot polygon from lat/lng to local metres.
2. Classify each edge: front (touches the chosen road), side, rear.
3. Setbacks: offset each edge inward by its own distance (R1, R5, R7).
   The result is the buildable footprint.
4. Height field: for any point p in the footprint,
       hMax(p) = min( 2 * distance(p, far side of road),   R2
                      23 m if the class is "under 23 m" )
5. Allowed space = the footprint lifted up to hMax. For a straight road this
   is a wedge: a prism with one sloping top face.
6. Floor capacity: slice the solid every 3.5 m and add up the slice areas.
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

## Hand-worked test cases

Case A. Plot 40 x 60 m, road 12 m, high-rise, FAR 6, OSR 5%, housing.
- Plot area                       2,400 m2
- R1 setback: 12/10               1.2 m
- R5 clear space                  6 m on all sides (overrides 1.2 m at front)
- Buildable footprint             28 x 48 = 1,344 m2
- Height limit at front face      2 x (12 + 6)  = 36 m
- Height limit at rear face       2 x (12 + 54) = 132 m
- FAR allowance                   6 x 2,400 = 14,400 m2
- Open ground, 30% of plot        720 m2
- Open ground for OSR at full FAR 5% x 14,400 = 720 m2

Case B. Same plot, road 8 m, under 23 m class.
- R1 setback: 6 - 8/2             2 m from the front boundary
- Height limit at 2 m back        2 x (8 + 2) = 20 m
- Height limit reaches 23 m at    23/2 - 8 = 3.5 m back; flat 23 m cap beyond

Case C. Same plot, road 8 m, high-rise requested.
- R6: road under 10 m             FAIL before any geometry

## Design generator

Sweep three parameters and keep only candidates that pass every check:
- floor plate depth (fraction of buildable depth)
- distance of the front face from the front boundary
- number of floors

Then pick two that differ for a reason:
- Design A: most floor area (usually a deeper, lower block)
- Design B: most open ground for the same floor area (a slimmer tower
  pushed back, where the height line is higher)

## Checks per design
road setback | side and rear clearance | under the height line |
height class (23 m) and road access | FAR | OSR | open ground share

# Planted ground on the Soi 39 plot, road 12 m, condo, design A, by hand

The plot is the one drawn on the live site: `src/state/__tests__/fixtures/soi39-plot.json`.
It is converted to local metres (x east, y north) about the engine's origin.
The road is on the west side (edges 3 and 4).
The rule is Z10-PLANTED: planted ground ≥ 50% × 4% × total floor area. Here that means:

    planted ground = plot − ground-floor plate − fire-road ring (6 m round the plate; decision 3)

There is no surface parking. All parking is inside the building.

## 1. Plot area (shoelace over the 5 corners, metres)

    (31.697, -20.251) (32.455, 19.742) (-27.537, 20.880) (-27.316, 0.872) (-28.296, -19.113)

    x_i·y_i+1 − x_i+1·y_i :  1,283.008 + 1,221.296 + 546.346 + 546.765 + 1,178.847 = 4,776.26
    area = 4,776.26 / 2 = 2,388.13 m2     (engine 2,388.12, rounding of the corners)

## 2. Design A's ground-floor plate

The plate is a rectangle: adjacent sides meet at 90° to within 1e-6.

| | overrun 1.5 m (last night, the "manual" that became "pass") | overrun 3 m (now) |
|---|---|---|
| Design A | 19,104.90 m2, 18 floors, 55.5 m | 18,901.53 m2, 18 floors, 57.0 m |
| Plate sides | 37.907 x 28.000 m | 37.503 x 28.000 m |
| Plate area | 37.907 x 28.000 = **1,061.38** | 37.503 x 28.000 = **1,050.08** |
| Plate to each plot edge | 6.35, 6.00, 15.15, 15.15, 6.00 m | 6.00, 6.00, 15.90, 15.90, 6.00 m |

28.000 = the 40 m frontage minus 6 m on each side.

## 3. The 6 m fire-road ring

Every plate edge is at least 6 m from every plot edge, so no part of the ring is cut off by the plot.
The ring is four 6 m strips along the sides plus four 6 x 6 squares at the corners (square corners, as in `cases.notes.md`):

| | 1.5 m | 3 m |
|---|---|---|
| Strips: 2 x 6 x (a + b) | 12 x (37.907 + 28.000) = 790.88 | 12 x (37.503 + 28.000) = 786.04 |
| Corners: 4 x 6 x 6 | 144.00 | 144.00 |
| **Ring** | **934.88** | **930.04** |

The engine's `fireRingArea` gives 934.8785 and 930.0364.

## 4. What is left, and what is required

| | 1.5 m | 3 m |
|---|---|---|
| Open ground = plot − plate | 2,388.12 − 1,061.38 = 1,326.74 | 2,388.12 − 1,050.08 = 1,338.04 |
| **Planted = open − ring** | 1,326.74 − 934.88 = **391.86** | 1,338.04 − 930.04 = **408.00** |
| **Required = 0.5 x 0.04 x floor area** | 0.02 x 19,104.90 = **382.10** | 0.02 x 18,901.53 = **378.03** |
| Margin | +9.76 m2: pass | +29.97 m2: pass |

Last night this design read "manual". That was because polygon-clipping crashed on the ring, whose outer edge lies exactly on the side boundaries (6.00 m). The area itself was never in doubt: it is the plain rectangle-ring sum above.

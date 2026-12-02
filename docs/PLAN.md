# 48-hour plan (times in IST)

| When                    | What                                              |
|-------------------------|---------------------------------------------------|
| Wed night - Thu morning | Research, pick the zone, write rules as data, plan |
| Thu                     | Geometry engine, tested on hand-worked numbers. Then map and 3D |
| Fri until 17:00         | Live updates, polish, try to break it, deploy     |
| Fri 17:00 - 22:00       | Write-up, transcripts, setup answers, submit. One hour of buffer |

## Order of work on Thursday
1. Rule records and selector (RULES.md -> JSON)
2. Setbacks on a rectangle, then on any polygon
3. Height line and the wedge solid; unit tests for cases A, B, C
4. Floor capacity and the FAR comparison
5. Design sweep and checklist
6. Map: draw plot, pick road edge, read road width
7. 3D: OSM buildings, the solid, the designs

## Cut list, in the order we drop things if time runs short
1. Photoreal toggle
2. Irregular plots (fall back to convex polygons)
3. Second building use
Never cut: the sloped height rule, the two designs, the checklist.

## Biggest risk
The height rule is a slanted plane from the far side of the road. The
allowed space is a wedge, not a box. It has to be right.

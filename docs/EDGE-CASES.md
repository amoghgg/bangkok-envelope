# Edge cases that need a close look

Ordered by how likely a reviewer is to hit them. Each has the behaviour
to build and the test that proves it.

## 1. Legal thresholds (off-by-one territory)

| Case | Why it bites | Build this | Test |
|---|---|---|---|
| Height exactly 23.00 m | High-rise is "23 m or taller" | Use >= 23 | 22.99 small, 23.00 high-rise |
| Lift overrun | MR 68 may exclude some rooftop structures | Make "overrun counts" a rule parameter until the clause is read | Both settings |
| Floor area exactly 10,000 m2 | Extra-large is "10,000 or more" | Use >= 10000; soi cap is 9,999 | 9,999 and 10,000 |
| Floor area 30,000 m2 | 18 m road applies "over" 30,000 | Use > 30000 | 30,000 and 30,001 |
| Road exactly 6, 10, 20 m | Clause 41 bands change at each | "under 10", "10 to 20" inclusive, "over 20" | 5.99, 6, 9.99, 10, 20, 20.01 |
| Road 9.99 m, FAR allows 19,200 | The road, not FAR, is the limit | Limit tile says so; only small regime searched | Case B |
| Class flip-flop | 8th floor makes it high-rise, 6 m clearances shrink the plate, area drops | Search each regime separately; never iterate class | No candidate changes regime after checks |
| Open-space test changes at the class line | Largest-floor test below, plot test above | Pick the test from the derived class | Same plate either side of 23 m |
| Office over 10,000 m2, hotel over 80 rooms | Need a 12 m road in ย.10 | Use-specific road rule; hotel needs a room count or MANUAL REVIEW | Case D |
| Frontage under 12 m | No large building possible | Large regime skipped, reason shown | 11.9 m frontage |
| Top floor under 10 x 10 m | Roof deck fails | Search enforces a 10 x 10 top plate for high-rises | Case E |
| Planted ground vs fire road vs surface parking | Three claims on the same ground | Track open, paved-open and planted as three areas | Add parking: planted falls, open does not |
| Basement | 6 m applies below ground too | Basement outline = large-regime footprint | Basement touching boundary fails |
| A rule switched off | "Off" is not "pass" | Status off; green label disabled while any rule is off | Toggle each rule |
| Plot straddles two zones | Two FARs | Block with a message | Plot across the ย.10 / ย.9 line |
| Plot outside the bundled zoning slice | No zone known | "Outside the demo area"; no numbers | Plot at Asok |

## 2. Roads

| Case | Build this |
|---|---|
| Lane behind or beside the plot | Every public road within reach feeds the height line; take the lowest |
| Corner plot, two fronting roads | Clauses 45 and 46 not implemented: block, do not guess |
| Road not parallel to the front edge | Far side = road line offset by half the width away from the plot, not the front edge offset |
| Curved or bent road | Simplify to straight segments; one plane per segment |
| Width unknown | Never compute on a silent default. Field must be confirmed by the user |
| Width meaning | Label it "right-of-way width, boundary to boundary", not carriageway |
| Road split across tile edges | Merge segments by id and proximity before use |
| Road missing at low zoom | Require zoom 15 or more before picking; otherwise ask the user to click the edge |

## 3. Plot geometry

| Case | Build this |
|---|---|
| Clockwise ring, repeated closing point, collinear points | Normalise on input |
| Self-intersecting polygon | Reject at draw time |
| Edges under 0.1 m, area under 100 m2, span over 500 m | Reject with a reason |
| L-shaped or concave plot | Reflex-corner discs; test the inner corner distance |
| Setbacks split the footprint in two | Keep every piece; say so if only the largest is used |
| Setbacks consume the plot | "No buildable footprint", name the setback that did it |
| Tapered plot | Plates are clipped to the footprint |
| Front made of several edges | Group edges within 15 degrees of the clicked one |
| Near-coincident edges crash the clipping library | Snap to a 1 mm grid; wrap in try/catch; error state, never a blank screen |
| Sliver floor slices | Stop stacking below a minimum plate size |

## 4. Search and designs

| Case | Build this |
|---|---|
| No candidate passes | Say which rule blocks every candidate; show the nearest miss as failing, not as a design |
| Only one distinct design exists | Show one and say why; do not invent a second |
| A and B nearly identical | Require a minimum difference in height or planted ground |
| Search too slow while dragging | Coarse search while dragging, full search on release; hard time budget |
| Parking does not fit | Candidate fails; parking is a check, not a footnote |

## 5. Data and rendering

| Case | Build this |
|---|---|
| Building with no height (about 89% nearby) | Bundled heights, else default, marked estimated |
| Same building in two tiles | De-duplicate by id |
| Existing building on the drawn plot | Hide it |
| Tile server down | Second style URL; visible notice |
| WebGL2 missing or context lost | 2D plan and section still work; restore handler |
| Stale worker result | Request counter; drop anything but the latest |
| 80 floors x 2 designs as extrusions | One feature per floor is fine; update the source once per frame |
| Wedge z-fighting with the ground | Lift the base a few centimetres |
| Small laptop screen (1366 x 768) | Panels scroll; map never under 50% of the width |

## 6. What reviewers will try first
A tiny plot. A huge plot. A plot drawn across a road. A plot on a narrow
soi. Every rule switched off. Dragging a vertex quickly. Ship three
preset plots that show the soi rule, a clean high-rise, and a blocked case.

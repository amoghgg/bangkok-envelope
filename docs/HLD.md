# High-level design

## 1. Purpose
A browser tool that turns a plot drawn on a Bangkok map into: the rules
that apply, the 3D space a building may fill, and at least two designs
with pass/fail checklists. Live, among real surrounding buildings,
smooth on a laptop, presentable to a client.

## 2. Scope
In: one plot in zone ย.10, its fronting road plus any other road near
enough to set the height line, three uses (condo, office, hotel),
parking, planted ground. High-rise and extra-large classes are derived
for every design, never chosen.
Out for now: corner-plot special clauses, canals, the draft 2027 plan,
saving projects.

## 3. Shape of the system
A static single-page app. No server of our own.

    Browser
      UI shell (React)  <->  State store  <->  Engine worker
           |                                      ^
      Map module (MapLibre)                       |
           |                                 Rules module
      Data adapters  --> tile server, bundled files (no live API)

## 4. Components

| Component     | Responsibility                                   | Knows about     |
|---------------|--------------------------------------------------|-----------------|
| UI shell      | Rules panel, design cards, checklists, controls  | Store only      |
| Map module    | Base map, plot drawing, road picking, all 3D layers | Store only   |
| Data adapters | Road lines from the tiles; road width; bundled heights and zoning slice | Tiles, bundled files |
| Rules module  | Rule records, validation, selector by zone/class/use | Nothing else |
| Engine        | Pure geometry: footprint, wedge, capacity, designs, checks | Rules types only |
| State store   | Single source of truth; triggers recompute       | Engine API      |

The engine imports nothing from the map or the UI. That is what makes
it testable against hand-worked numbers before any pixel is drawn.

## 4a. Four outputs, kept separate
1. Geometric envelope: footprint and height surface from setbacks and
   the height line. Only these rules change the shape.
2. Capacity limits: FAR, the 10,000 m2 and 23 m class lines.
3. Required areas and access: open space (two different tests),
   planted ground, fire road, qualifying road and frontage.
4. Design-specific checks: actual height, wall openings, use, parking.
A rule that cannot be evaluated returns MANUAL REVIEW, never a pass.
An unknown zone or an unsupported plot blocks the green label.

## 5. Data flow
1. User draws a polygon. The map module writes it to the store.
2. User clicks the fronting edge. The adapter reads road lines from
   the loaded tiles and proposes a width. The user confirms or types it.
3. User picks the use (condo, office, hotel). The zone comes from the
   bundled zoning slice. Class is never picked.
4. The store posts {plot, roads[], zone, use, floorHeight,
   activeRules} to the engine worker. No class: the engine derives it.
5. The engine returns {rulesApplied, footprint, envelopeMesh, capacity,
   designs[], checks[]}.
6. The map module redraws the wedge and floors. The UI redraws panels.
7. Any edit repeats from step 4. Stale results are dropped by a
   request counter.

## 6. Key decisions

| Decision                         | Why                                               |
|----------------------------------|---------------------------------------------------|
| No backend                       | Nothing to deploy or break; all data is public    |
| Rules as data, not code          | Each number carries its source and confidence; the rules panel is generated from the same records the engine uses |
| Engine in a Web Worker           | Dragging a vertex never blocks the map            |
| Work in local metres             | Setbacks and heights are in metres; lat/lng maths is error-prone |
| Wedge as a mesh                  | The height limit slopes; extrusions cannot        |
| Road width confirmed by the user | OSM width tags are sparse, and the legal width is the full right-of-way, not the carriageway |
| Toggle per rule                  | The brief asks that the space visibly changes with each rule |
| Class is an output               | High-rise and extra-large follow from height and floor area; the engine searches a small regime and a large regime and reports the class of each design |
| Two designs from one checked search | Every candidate runs every check; A = the most floor area this search found (not a proven maximum; see DECISIONS.md entry 33), B = most planted ground within 10% of A's area that differs enough from A (DECISIONS.md entry 28) |
| Roads from the tiles             | No live API to fail during review                 |

## 7. Performance budget
- Engine round trip under 10 ms for a plot with up to 20 vertices.
- Recompute at most once per animation frame while dragging.
- Wedge mesh under 5,000 triangles.
- Buildings come from vector tiles already on screen; no extra fetch.

## 8. Failure handling

| Failure                     | Behaviour                                         |
|-----------------------------|---------------------------------------------------|
| Road not found in the tiles | Ask the user to click the road edge and type the width |
| Building has no height (about 89% nearby) | Use the bundled height file; otherwise a default, marked "estimated" |
| Plot crosses itself         | Reject with a message at draw time                |
| No footprint after setbacks | Explain which setback consumed the plot           |
| Unsupported plot type       | Clear "not supported yet" message, no numbers     |
| WebGL2 missing              | 2D plan and section views only                    |

## 9. Quality
- Unit tests on the engine using the hand-worked cases in GEOMETRY.md.
- Property test: turning any rule on never increases the allowed volume.
- Every figure in the UI shows its formula and source.

## 10. Deployment
Vite static build to Vercel at assignment.amoghbajpai.com.
No keys. No environment variables.

## 11. Risks

| Risk                                   | Mitigation                              |
|----------------------------------------|-----------------------------------------|
| Height rule implemented as a box       | Build and test it first; section view makes errors visible |
| Rule numbers wrong                     | Checked against the Thai text; status shown per rule |
| Rules right, combination wrong         | Class-regime tests: soi under 10 m, roof deck, 12 m office road |
| deck.gl and MapLibre versions clash    | three.js custom layer as fallback       |
| Irregular plots break offsets          | polygon-clipping for all boolean work; convex-only fallback |
| Tile server outage during the demo     | Second style URL; recorded video        |

## 12. Build order
1. Rules module  2. Engine + tests  3. Map + drawing
4. 3D layers  5. UI panels  6. Polish, deploy

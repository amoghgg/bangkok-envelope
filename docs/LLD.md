# Low-level design

## 1. File tree

    src/
      rules/
        rules.json          rule records
        schema.ts           Zod schema, Rule type
        select.ts           selectRules(zone, class, use)
      engine/
        types.ts
        project.ts          toLocal, toLngLat
        edges.ts            classifyEdges, farSideLine
        setbacks.ts         buildableFootprint
        envelope.ts         heightAt, envelopeMesh
        capacity.ts         floorSlices, capacity
        designs.ts          generateDesigns
        checks.ts           runChecks
        index.ts            compute(input): Output
        worker.ts           message handler
        __tests__/
      data/
        roads.ts            roadsNear (from loaded tiles)
        heights.ts          bundled heights for the demo area
        zoning.ts           bundled ย.10 slice
        roadWidth.ts        resolveRoadWidth
      map/
        MapView.tsx         MapLibre setup, layer order
        draw.ts             Terra Draw wiring
        layers.ts           context, wedge, floors
      state/store.ts
      ui/                   RulesPanel, DesignCard, Checklist, Controls

## 2. Types

    type Pt = [number, number];            // metres, local frame
    type Ring = Pt[];                      // closed, counter-clockwise
    type Use = 'condo' | 'office' | 'hotel';
    interface DesignClass { highRise: boolean; extraLarge: boolean }  // derived
    type Regime = 'small' | 'large';       // small: under 23 m AND under 10,000 m2

    interface Input {
      plot: GeoJSON.Polygon;               // lng/lat
      roads: { line: [Pt, Pt]; width: number; fronting: boolean }[];
      zone: { id: string; far: number; osr: number; plantedShare: number };
      use: Use;
      floorHeight: number;                 // default 3.0
      overrun: number;                     // default rules.json overrun (3 m, decision 1), counted in height
      active: Record<RuleId, boolean>;
    }

    interface Output {
      rules: AppliedRule[];                // value now, formula, source
      footprint: Ring | null;
      mesh: { positions: Float32Array; indices: Uint32Array } | null;
      capacity: { byEnvelope: number; byFar: number; binding: 'FAR' | 'envelope' };
      designs: Design[];
      requestId: number;
    }

    interface Design {
      id: 'A' | 'B';
      goal: string;
      floors: { ring: Ring; z0: number; z1: number }[];
      regime: Regime; cls: DesignClass;
      gfa: number; height: number;         // height includes the overrun
      openGround: number; plantedGround: number;
      parking: { spaces: number; area: number };
      checks: Check[];
    }

    interface Check {
      ruleId: RuleId; label: string;
      status: 'pass' | 'fail' | 'off';
      measured: number; limit: number; unit: string;
      source: string;
    }

## 3. Rule record

    {
      "id": "R2",
      "name": "Height against road width",
      "kind": "heightPlane",
      "when": { "regime": ["small", "large"] },
      "params": { "ratio": 2 },
      "source": "MR 55 (B.E. 2543) cl. 44",
      "confidence": "MED"
    }

    kinds: roadSetback | boundaryClearance | heightPlane | classLine |
           roadAccess | roofDeck | fireAccess | far | osr | plantedGround |
           openGround | parking

selectRules filters by `when`, then drops any rule switched off.

## 4. Engine functions

    toLocal(poly): { ring: Ring; origin: [lng, lat] }
      Local tangent frame at the centroid (lat0 in radians as f):
      mLat = 111132.92 - 559.82 cos 2f + 1.175 cos 4f      (110,637 at Bangkok)
      mLng = 111412.84 cos f - 93.5 cos 3f                 (108,150 at Bangkok)
      x = (lng - lng0) * mLng,  y = (lat - lat0) * mLat.
      Do NOT use the round constants 111320 and 110540: at 13.75 N they
      are 9 cm out per 100 m north-south. Do not use UTM 47N either: its
      grid scale is about 0.99992 here, 8 mm short per 100 m.

    classifyEdges(ring, frontEdge): EdgeKind[]
      front = the chosen edge, plus neighbours within 15 degrees of it.
      rear  = edges whose outward normal is within 45 degrees of opposite.
      side  = the rest.

    farSideLine(ring, frontEdge, roadWidth): [Pt, Pt]
      The front edge moved outward by roadWidth, extended both ways.

    buildableFootprint(ring, kinds, d): Ring | null
      For each edge build a strip: the edge swept inward by its distance d[kind].
      At every REFLEX vertex (interior angle over 180) add a 16-gon disc of
      radius max(d of the two edges). Without it an L-shaped plot keeps a
      notch that sits closer than d to the inner corner.
      footprint = ring minus the union of strips and discs   (polygon-clipping)
      Strips, not a library offset: offsets take one distance, and the
      front, side and rear distances differ.
      Keep the largest piece. Null if its area is under 36 m2.

    heightAt(p, roads, regime): number
      min over every road of ratio * distance(p, far side of that road),
      and just under 23 m when regime is 'small'.

    envelopeMesh(footprint, farLine, rules)
      The top is the minimum of several planes: one per straight road
      segment, plus the flat cap in the small regime.
      1. For each plane i, piece_i = footprint clipped by the half-planes
         { plane_i <= plane_j } for every other j. Each condition is a
         straight line in plan, so this is plain polygon clipping.
      2. Triangulate each piece (earcut). Its top is exactly planar, so
         any triangulation is correct. No grid, no interior points.
      3. Top vertices at heightAt(v); bottom copy at z = 0; one quad per
         outer boundary edge for the walls.
      A curved road is first simplified to straight segments (0.25 m
      tolerance).

    floorSlices(footprint, farLine, rules, floorH = 3.0): Ring[]
      Floor k counts only if a building of k floors fits, so its height
      includes the lift overrun (decision 4, 3 Dec):
      z = k * floorH + overrun
      slice = footprint intersect { p : heightAt(p) >= z }
            = footprint clipped by the far line moved inward by z / ratio.
      In the small regime stop at the first k whose z reaches 23 m.
      Stop when the slice area is under 36 m2.
      Case B at overrun 3 m: k = 1..6 (z = 6..21 m; k = 7 gives 24 m),
      each slice capped at 2,400 - 720 = 1,680 m2, byEnvelope = 10,080 m2.

    capacity(slices, zone, plotArea)
      byEnvelope = sum of min(slice area, max ground coverage).
      It is an UPPER BOUND for a building stepped at every floor, shown
      as "the most the space could hold". Real designs come from the
      search below. byFar = far * plotArea.

    generateDesigns(footprint, slices, farLine, zone, plotArea, rules)
      regimes = roads' fronting width < 10 ? ['small'] : ['small', 'large']
      Every plate = that regime's footprint intersected with a band in
        the front-edge frame, so it can never leave a tapered plot.
      A flat-roofed plate is governed by its point nearest each road.
      For each regime: footprint and slices for that regime, then sweep
        plate depth, plate width, position and floor count; optional
        podium + tower with a top plate of at least 10 x 10 m.
      For each candidate: derive class; reject if class does not match
        the regime; size parking (ceil(non-parking floor area / 120) spaces x 28 m2, decision 6) into podium
        or basement; compute open and planted ground; run ALL checks.
      A = most floor area among survivors: the largest design this search found,
      not a proven maximum (DECISIONS.md entry 33).
      B = most planted ground among survivors within 10% of A's area;
          prefer the other regime when one exists.
      Nothing is offered that has not passed every check.

    runChecks(design, ctx): Check[]
      One pure function per rule kind. Each returns measured and limit,
      never just a boolean.

    compute(input): Output
      Runs the above in order. Any step returning null short-circuits to
      an Output with footprint null and an explanatory AppliedRule.

## 5. Worker protocol

    main -> worker   { type: 'compute', requestId, input }
    worker -> main   { type: 'result', requestId, output }

The store ignores a result whose requestId is not the latest sent.
The mesh arrays are passed as transferables.

## 6. Store

    {
      plot, frontEdge, roads: { line, width, widthSource: 'estimated' | 'user', fronting }[],
      zone, use, floorHeight, overrun, active,
      output, shownDesign: 'A' | 'B' | 'none',
      status: 'idle' | 'computing' | 'error'
    }

A subscriber posts to the worker inside requestAnimationFrame, so a drag
produces at most one compute per frame.

## 7. Map layers, bottom to top

| Layer id        | Type                 | Source                         |
|-----------------|----------------------|--------------------------------|
| base            | style layers         | OpenFreeMap style              |
| ctx-buildings   | fill-extrusion       | tiles, source-layer "building"; height from the bundled file, then render_height, then a default shown as estimated |
| plot-fill       | fill                 | store.plot                     |
| far-line        | line                 | far side of the road           |
| footprint-line  | line (dashed)        | output.footprint               |
| design-floors   | fill-extrusion       | one GeoJSON feature per floor with base and height |
| envelope        | deck.gl SimpleMeshLayer | output.mesh, anchored at the plot origin, positions in metres, 25% opacity |
| draw            | Terra Draw           | editing handles                |

design-floors is ALWAYS clipped to output.footprint at render time, and draws
nothing when footprint is null (src/map/MapView.tsx floorsGeoJSON). Agent 7
must keep this guard when moving layers into layers.ts.

Buildings whose centroid lies inside the plot are filtered out of
ctx-buildings so the site reads as empty.

## 8. Road lookup

    map.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation' })

Keep road lines within 40 m of the plot. Mark the one nearest the
clicked edge as fronting. Keep the others too: any of them can set the
height line. Width is never in the tiles: propose a value by road
class, mark it "estimated", and show it in an editable field.
No live Overpass call.

## 9. Tests

| Test                                   | Expect                           |
|----------------------------------------|----------------------------------|
| Case A footprint, large regime         | 28 x 48 m, 1,344 m2              |
| Case A allowance and class             | 19,200 m2, extra-large           |
| Case B, 8 m road                       | Only the small regime; limit 9,999 m2 |
| Case B, 8 floors                       | 25.5 m: rejected                 |
| Case C, any large design on an 8 m road | roadAccess fails; never offered  |
| Case D, 12,000 m2 office on a 10 m road | fails the 12 m condition         |
| Case E, 8 x 30 m top floor on a high-rise | roofDeck fails                 |
| Overrun tips 22 m of floors past 23 m  | Class becomes high-rise          |
| Lane behind the plot                   | Height limit drops at the rear   |
| Surface parking added                  | Open space unchanged, planted ground falls |
| Rotate the plot 37 degrees             | Same areas to 0.01 m2            |
| Switch any rule on                     | Volume never increases           |
| Design A and B                         | Every check passes; they differ  |
| L-shaped plot                          | Footprint is one valid ring      |

## 10. Tolerances
Engine tests are written in local metres, so projection error cannot
enter them. Lengths 1 mm. Areas 0.01 m2. A check passes when
measured <= limit + 1e-6. One separate test checks toLocal against a
known 100 m geodesic to 1 mm.

## 11. Error states
plot-self-intersecting | no-footprint | no-legal-design |
unsupported-corner-plot | road-not-found (non-blocking)
Each maps to one sentence in the UI that says what to change.

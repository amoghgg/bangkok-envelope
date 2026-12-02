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
        overpass.ts         fetchRoadNear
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
    type BuildingClass = 'low' | 'high';   // under 23 m | 23 m and over
    type Use = 'housing' | 'commercial';

    interface Input {
      plot: GeoJSON.Polygon;               // lng/lat
      frontEdge: number;                   // index of the plot edge on the road
      roadWidth: number;                   // metres, confirmed by the user
      zone: { id: string; far: number; osr: number };
      cls: BuildingClass;
      use: Use;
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
      gfa: number; height: number; openGround: number;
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
      "when": { "cls": ["low", "high"] },
      "params": { "ratio": 2 },
      "source": "MR 55 (B.E. 2543) cl. 44",
      "confidence": "MED"
    }

    kinds: roadSetback | boundaryClearance | heightPlane | heightCap |
           roadAccess | far | osr | openGround

selectRules filters by `when`, then drops any rule switched off.

## 4. Engine functions

    toLocal(poly): { ring: Ring; origin: [lng, lat] }
      Equirectangular about the centroid:
      x = (lng - lng0) * cos(lat0) * 111320,  y = (lat - lat0) * 110540.
      Error is well under a centimetre across one plot.

    classifyEdges(ring, frontEdge): EdgeKind[]
      front = the chosen edge, plus neighbours within 15 degrees of it.
      rear  = edges whose outward normal is within 45 degrees of opposite.
      side  = the rest.

    farSideLine(ring, frontEdge, roadWidth): [Pt, Pt]
      The front edge moved outward by roadWidth, extended both ways.

    buildableFootprint(ring, kinds, d): Ring | null
      For each edge build a strip: the edge swept inward by its distance d[kind].
      footprint = ring minus the union of strips        (polygon-clipping)
      Keep the largest piece. Null if its area is under 36 m2.

    heightAt(p, farLine, rules): number
      min( ratio * distance(p, farLine),  cap if cls is 'low' )

    envelopeMesh(footprint, farLine, rules)
      1. If a height cap applies, split the footprint along the line where
         ratio * distance = cap, so each piece has a planar top.
      2. Triangulate each piece (earcut).
      3. Top vertices at heightAt(v); bottom copy at z = 0; one quad per
         boundary edge for the walls.
      With a single straight far line the top is exactly planar per piece.
      For a bent road: subdivide to a 2 m grid before step 3.

    floorSlices(footprint, farLine, rules, floorH = 3.5): Ring[]
      For floor k, top at z = k * floorH:
      slice = footprint intersect { p : heightAt(p) >= z }
            = footprint clipped by the far line moved inward by z / ratio.
      Stop when the slice area is under 36 m2.

    capacity(slices, zone, plotArea)
      byEnvelope = sum of slice areas; byFar = far * plotArea.

    generateDesigns(footprint, slices, farLine, zone, plotArea, rules)
      A "stepped block": take slices from the ground up until FAR is
        reached. Trim the last floor's depth to land on FAR.
      B "set-back tower": rectangle aligned to the front edge.
        Sweep depth in {30..60%} of footprint depth, position from the
        rear forward in 1 m steps, floors from 1 up. Keep candidates that
        pass every check. Pick the one with the most open ground among
        those reaching at least 90% of the best floor area found.
      If B equals A within 5% floor area, lower the 90% bar to 75%.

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
      plot, frontEdge, roadWidth, roadWidthSource: 'osm' | 'estimated' | 'user',
      zone, cls, use, active,
      output, shownDesign: 'A' | 'B' | 'none',
      status: 'idle' | 'computing' | 'error'
    }

A subscriber posts to the worker inside requestAnimationFrame, so a drag
produces at most one compute per frame.

## 7. Map layers, bottom to top

| Layer id        | Type                 | Source                         |
|-----------------|----------------------|--------------------------------|
| base            | style layers         | OpenFreeMap style              |
| ctx-buildings   | fill-extrusion       | tiles, source-layer "building", height from render_height, default 9 m |
| plot-fill       | fill                 | store.plot                     |
| far-line        | line                 | far side of the road           |
| footprint-line  | line (dashed)        | output.footprint               |
| design-floors   | fill-extrusion       | one GeoJSON feature per floor with base and height |
| envelope        | deck.gl SimpleMeshLayer | output.mesh, anchored at the plot origin, positions in metres, 25% opacity |
| draw            | Terra Draw           | editing handles                |

Buildings whose centroid lies inside the plot are filtered out of
ctx-buildings so the site reads as empty.

## 8. Road lookup

    [out:json][timeout:10];
    way(around:40, LAT, LNG)[highway];
    out tags geom;

Pick the way closest to the midpoint of the front edge.
Width, in order: `width` tag -> lanes x 3 m marked "estimated" -> ask.
Always show the value in an editable field before computing.
On timeout, skip straight to asking.

## 9. Tests

| Test                                   | Expect                           |
|----------------------------------------|----------------------------------|
| Case A footprint                       | 28 x 48 m, 1,344 m2              |
| Case A height at front and rear face   | 36 m and 132 m                   |
| Case B setback on an 8 m road          | 2 m                              |
| Case B cap line                        | 3.5 m behind the front boundary  |
| Case C high-rise on an 8 m road        | roadAccess fails, no designs     |
| Rotate the plot 37 degrees             | Same areas to 0.01 m2            |
| Switch any rule on                     | Volume never increases           |
| Design A and B                         | Every check passes; they differ  |
| L-shaped plot                          | Footprint is one valid ring      |

## 10. Tolerances
Lengths 1 mm. Areas 0.01 m2. A check passes when measured <= limit + 1e-6.

## 11. Error states
plot-self-intersecting | no-footprint | road-too-narrow-for-class |
unsupported-corner-plot | road-lookup-failed (non-blocking)
Each maps to one sentence in the UI that says what to change.

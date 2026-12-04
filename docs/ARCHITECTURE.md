# Architecture

A static single-page app. No server of its own. The only live network calls are map
tiles from OpenFreeMap. Written from the source at 75a758d; file paths are relative to
the repo root.

```mermaid
flowchart LR
  subgraph Inputs
    U1[Plot drawn on the map]
    U2[Road edges and widths]
    U3[Use: condo or office]
    D1[(data/zoning-demo.geojson)]
    D2[(data/stations.geojson)]
    D4[(src/rules/rules.json)]
    T[OpenFreeMap vector tiles]
  end

  subgraph Main thread
    MAP[src/map/MapView.tsx + draw.ts]
    STORE[src/state/store.ts]
    NEAR[src/state/roadsNear.ts]
    CLIENT[src/state/engineClient.ts]
  end

  subgraph Worker["Engine (Web Worker)"]
    W[src/engine/worker.ts]
    SEL[src/rules/select.ts]
    PROJ[project.ts]
    FRONT[frontage.ts]
    GEO[geometry.ts]
    FORM[formulas.ts]
    ENG[engine.ts: footprint, height field, slices, search, checks]
    DISP[display.ts]
  end

  subgraph Outputs
    O1[Rules that apply]
    O2[Allowed space mesh]
    O3[Designs A and B with checks]
    O4[Site and design sentences]
  end

  subgraph Renderers
    R1[src/map/envelopeLayer.ts deck.gl]
    R2[MapLibre fill-extrusion: neighbours]
    R3[src/ui: Checks, Result, ShapeSteps, RoadWarnings]
  end

  U1 --> MAP --> STORE
  U2 --> STORE
  U3 --> STORE
  T --> MAP
  T --> R2
  T --> NEAR --> STORE
  D1 --> STORE
  D2 --> STORE
  D3 --> R2
  STORE --> CLIENT --> W --> ENG
  D4 --> SEL --> ENG
  PROJ --> ENG
  FRONT --> ENG
  GEO --> ENG
  FORM --> ENG
  ENG --> DISP
  ENG --> O1 & O2 & O3
  DISP --> O4
  O2 --> R1
  O3 --> R1
  O1 & O3 & O4 --> R3
```

## Inputs

**Map and drawing**: `src/map/MapView.tsx`, `src/map/draw.ts`. MapLibre GL shows the
OpenFreeMap style (two style URLs; the second is tried if the first fails). Terra Draw
draws and edits one plot polygon. Clicking an edge marks it as a road. Surrounding
buildings are MapLibre fill-extrusions from the tiles, at the tile's `render_height`, or
6 m where it has none (`MapView.tsx`, `fill-extrusion-height`). The bundled height file
and its location join (`src/data/heights.ts`, AI-MISSES 35) are built and tested but
have no caller outside tests at 75a758d.

**Bundled data**: `src/data/zoning.ts` and `src/data/stations.ts` read the files in
`data/` (sources in `data/SOURCES.md`). Zoning gives the zone at the
plot; stations give the distance to the nearest platform for the ย.10 office condition.

**Rules**: `src/rules/rules.json` holds the plan, units, parameters and rules, each with
source and status. `src/rules/schema.ts` validates it with Zod. `src/rules/select.ts`
returns the rules that apply to a zone, regime and use, split into active and switched
off, so an off rule reports "off" instead of disappearing.

## State

**Store**: `src/state/store.ts` (Zustand). One source of truth: plot ring, front edges,
road widths, use, average flat size, rule switches. `buildInput` turns it into the
engine input, or returns null when an input is missing, which the panel explains
(`src/ui/deadEnds.ts`). It also blocks plots outside the slice, outside ย.10, or across
a zone line.

**Nearby roads**: `src/state/roadsNear.ts` reads road lines from the tiles already
loaded, keeps only classes that can be public roads, flags plot edges with a road along
them, and finds a road through the plot (DECISIONS.md entries 14 and 30).

**Worker client**: `src/state/engineClient.ts` posts the input to the worker with a
request id and drops any result that is not the latest.

**Presets**: `src/state/presets.ts`. The bundled examples; the first loads on open.

## Engine (`src/engine`, no imports from `src/map` or `src/ui`)

**worker.ts**: receives `{type: 'compute', requestId, input}` and returns the output;
mesh arrays travel as transferables.

**project.ts**: a local tangent frame in metres around the plot (WGS84 series at the
plot's latitude, AI-MISSES 16). Shared with the store so both use the same metres.

**frontage.ts**: which plot edges face the road and the frontage length as the chord
between the group's ends. One function for store and engine (DECISIONS.md entry 16).

**geometry.ts**: plane geometry: areas, strict intersection and difference over
polygon-clipping (a clipping failure is its own error, `ClipError`), setback strips
that reach 0.5 m outside the plot so no strip edge lies on the boundary, discs at
reflex corners, the buildable footprint, and the largest clear square for the roof deck.

**formulas.ts**: one pure function per rule formula, reading numbers from rules.json:
design height, class, regime, the MR 33 road rule, setbacks, parking split, planted
ground.

**engine.ts**: `compute` / `computeLocal`. Steps: put the plot in a canonical frame
(front road along +x, 1 mm grid); classify edges; build the footprint per regime; the
height field as the lowest 2:1 plane over every road, capped at the class line; the
allowed-space mesh (earcut); floor slices and capacity (FAR, allowed space, class line,
road cap, office cap); the design search over both regimes; every check on every
candidate; pick A (most floor area) and B (differs from A by the thresholds in
rules.json). Returns rules, footprint, mesh, capacity, designs, rejected and
disqualified candidates.

**steps.ts**: the order of the shape rules for Replay (road setback, boundary
clearance, height line, class cap). Each step is a real `compute` with later rules off.

**display.ts**: rounding for display (areas down; passing values never shown past their
limit) and the site, design and capacity sentences.

**types.ts**: the type contracts for input, output, rules and error states.

## Renderers

**3D scene**: `src/map/envelopeLayer.ts` draws, with deck.gl over MapLibre, the allowed
space (translucent fill, edges, floor contours, the sloping height-line face), the
designs as solid floors with the overrun block, and labels from
`src/map/sceneLabels.ts` (road width, setback, "<h> at the setback line", total height).
It computes nothing that changes a result.

**Panel**: `src/App.tsx` lays out the header, site sentence, warnings, design cards,
rule steps, checks, inputs, and "Method and limits". `src/ui/Checks.tsx` renders design
cards and grouped check rows (status as icon, word and colour). `src/ui/Result.tsx`
renders refusals, rules lists and dropped candidates. `src/ui/ShapeSteps.tsx` renders
Replay and the rule switches. `src/ui/RoadWarnings.tsx` renders the unmarked-road
warnings. `src/ui/text.ts` formats units.

## Build, test and deploy

- `vite.config.ts` stamps the commit and branch into a meta tag and the footer; any
  build not made by `scripts/deploy.sh` says "local build".
- `.github/workflows/ci.yml`: typecheck, tests, build, and the Playwright smoke test on
  the local build.
- `scripts/deploy.sh`: the guarded deploy (DECISIONS.md entry 25; TESTING.md).
- `scripts/data/`: offline scripts that made the bundled data.

# Final pipeline (open-source only)

No backend. A static site. Every stage below is free and needs no API key.

## Flow

    USER INPUT            OPEN DATA
    draw plot             base map + buildings (OpenFreeMap, OSM data)
    pick road edge        road lines (already in the map tiles)
    pick use              rule records, zoning slice, height file (in the repo)
            \               /
             v             v
    ENGINE (pure TypeScript, runs in a Web Worker)
    1 project to local metres
    2 select the rules that apply
    3 setbacks        -> buildable footprint      (polygon-clipping)
    4 height field    -> wedge mesh               (earcut)
    5 slice floors    -> capacity vs FAR
    6 search designs  -> small regime and large regime; class derived
    7 run every check on every candidate -> Design A, Design B
                    |
                    v
    RENDER
    surrounding buildings   MapLibre fill-extrusion
    allowed space (wedge)   deck.gl SimpleMeshLayer through MapLibreOverlay
    design floors           MapLibre fill-extrusion (one feature per floor)
    rules + checklists      React panels
                    |
                    v
    any edit (drag a vertex, flip a rule) -> back to ENGINE, same frame

## Resources

| Stage        | Resource                         | Job                                   | Licence        |
|--------------|----------------------------------|---------------------------------------|----------------|
| Map          | MapLibre GL JS                   | Map, camera, 3D extrusions            | BSD-3-Clause   |
| Tiles        | OpenFreeMap                      | Vector tiles with a building layer and render_height; no key | Data: ODbL |
| Drawing      | Terra Draw + maplibre-gl-terradraw | Draw and edit the plot polygon       | MIT            |
| Roads        | Tile transportation layer        | Road lines near the plot; no live API call | Data: ODbL |
| Zoning       | Slice of the BMA zoning map      | ย.10 boundary for the demo area; source has no licence, so bundle only the slice and credit it | none stated |
| Heights      | Overture buildings, GHS-OBAT, hand entry | Only about 11% of nearby OSM buildings have a height. Bundle a height file for the demo area | ODbL; check GHS-OBAT terms |
| Geometry     | polygon-clipping                 | Difference and intersection of polygons | MIT          |
| Geometry     | Turf.js                          | Area, distance, bearings, helpers     | MIT            |
| Mesh         | earcut                           | Triangulate the footprint             | ISC            |
| 3D overlay   | deck.gl (@deck.gl/maplibre)      | Draw the sloped solid in the map's own WebGL context | MIT |
| 3D fallback  | three.js custom layer            | If the deck.gl overlay misbehaves     | MIT            |
| Rules        | Zod                              | Validate rule records at load         | MIT            |
| UI           | React, Zustand                   | Panels and one state store            | MIT            |
| Build / test | Vite, Vitest, TypeScript         | Dev server, unit tests                | MIT / Apache-2.0 |
| Deploy       | Vercel                           | assignment.amoghbajpai.com            | existing project |

## Why a mesh for the allowed space
MapLibre's fill-extrusion can only draw flat tops. The Thai height rule
gives a sloping top. So the solid is built as a triangle mesh and drawn
by deck.gl. Flat things (neighbours, design floors) stay in MapLibre.

## Not verified yet
- Nobody has run this exact stack together. Pin versions on install.
  deck.gl documents two overlays for MapLibre: MapLibreOverlay in
  @deck.gl/maplibre (newer, needs MapLibre 4.5.1+) and MapboxOverlay in
  @deck.gl/mapbox. Use whichever the installed deck.gl version ships,
  and read that version's docs before coding.
- OpenFreeMap's public server comes with no uptime promise. Keep a
  second style URL ready.
- Coverage of Overture and GHS-OBAT heights around Phrom Phong: not
  checked. If thin, hand-enter the twenty or so towers that frame the view.

# Bundled data: sources

All files here are demo slices for the Sukhumvit / Phrom Phong / Asok /
Thonglor area (lat 13.715–13.755, lon 100.550–100.595). Prepared once, offline,
on 2026-12-03 by the scripts in `scripts/data/`. The app makes no live data
call apart from the map tiles.

## zoning-demo.geojson

- What: the 26 land-use zone polygons of the Bangkok Comprehensive Plan
  B.E. 2556 (CP2556, ผังเมืองรวมกรุงเทพมหานคร พ.ศ. 2556) that intersect the
  demo bbox. Property `zone` (e.g. "ย.10"), `category`.
- Source: third-party extraction by Kanesuan, KNS.MAP,
  https://github.com/Kanesuan/KNS.MAP
  (`public/data/bkk-zoning-current.geojson`, 498 polygons).
- Licence: **none stated** by the repository. The plan itself is published by
  the Bangkok Metropolitan Administration (BMA). This is not an official BMA
  file. Only the demo slice is bundled (D12); it must not be used for any
  real planning decision.
- Processing: `scripts/data/make_zoning.py`. Polygons kept whole (not clipped
  to the bbox), simplified to about 1 m tolerance, coordinates rounded to 6
  decimals. Zones present: ย.6, ย.7, ย.8, ย.9, ย.10, พ.3, พ.4, พ.5.

## stations.geojson

- What: BTS Sukhumvit line, MRT Blue line and Airport Rail Link stations
  within the demo bbox expanded by about 1 km (17 stations), as points
  (`kind: "station"`), plus 22 platform polygons (`kind: "platform"`) for the
  elevated BTS and ARL stations. MRT stations are underground and have no
  platform geometry, only the OSM station node.
- Source: OpenStreetMap via the Overpass API. © OpenStreetMap contributors,
  ODbL 1.0, https://www.openstreetmap.org/copyright
- Processing: `scripts/data/make_stations.py`. Network from the operator tag
  (BTSC → BTS, BEM → MRT, Asia Era One → ARL). SRT heavy-rail stations and
  halts, bus depots and the unopened MRT Orange line nodes are left out.
  Platforms are assigned to the nearest station node within 100 m.

## heights.json

- What: 1,858 buildings in the demo bbox with a height from OSM tags, out of
  16,827 OSM buildings (11.0%). Keyed by a representative point inside the OSM
  footprint, "lng,lat" to 6 dp. Fields: `id` (OSM id), `h` (m), `s` (source),
  `a` (footprint m2), `n` (name).
- Source: OpenStreetMap via Overpass. © OpenStreetMap contributors, ODbL 1.0.
- Height rules: `osm-height` = `height` tag; `osm-levels` = `building:levels`
  × 3.2 m (no roof allowance); a building without tags takes the max of its
  tagged `building:part` children.
- Overture Maps buildings (release 2026-11-18.0) were checked: 31,380 in the
  bbox, 254 with a height, and every one of those comes from OSM. Overture adds
  no height here, so it is not used.

# Design step 1: the globe opening (4 Dec)

Checked with `node docs/review-fixes/design-1/intro-check.mjs <url>` in Chrome at 1366 x 768, local build:

- intro shown on first load: true
- frames during the descent (1,195 frames): median 16.7 ms, p95 16.8 ms, worst 33.4 ms, over 50 ms: 0
- intro gone after the descent: true
- a click during the descent skips to the end: true
- a link with a plot opens without the globe: true
- reduced motion opens on the street, no globe: true
- no page errors

Imagery: EOX Sentinel-2 cloudless, 2016 layer only (CC BY 4.0; the 2018-2025 layers are CC BY-NC-SA).
Credit: "Sentinel-2 cloudless, s2maps.eu, by EOX IT Services GmbH (Contains modified Copernicus Sentinel data
2016 & 2017)", in the collapsed credits (the i button). At 10 m a pixel it cannot show a street, so the
street stop is at zoom 15.5 and the cross-fade zooms on into the plan map.

Zone outline: the ย.10 polygons of the bundled CP2556 slice (data/zoning-demo.geojson; third-party
extraction, no licence stated, not an official BMA file; see data/SOURCES.md).

Screenshots: 0-globe, city, district, street, fade, after.

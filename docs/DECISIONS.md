# Decision log

## D1  How to show the surrounding buildings in 3D
Options
1. OSM boxes: MapLibre + OpenStreetMap footprints extruded by height/levels.
2. Google photoreal: CesiumJS + Google Photorealistic 3D Tiles.
3. OSM boxes first; add a photoreal toggle only if time is left on Friday.

Decision: option 3, built as option 1 until Friday afternoon.

Why
- The brief scores "updates live" and "runs smoothly on a laptop". Plain
  extruded boxes are cheap to draw and need no API key or billing account.
- The allowed space is the star of the screen. A translucent wedge reads
  clearly against grey boxes and gets lost inside a textured photo mesh.
- Choosing 3 costs nothing today. It only commits us to keep the 3D layer
  swappable.

Conditions
- Many Bangkok footprints in OSM carry no height or levels tag. Give those a
  default height and mark them as estimated in the UI. (General knowledge of
  OSM; measure the real share on the chosen site.)
- Check Google's coverage map for the chosen site before promising the toggle.
- Timebox the toggle to 2 hours. If it is not working by then, drop it.

## D2  Building types offered
Pending. The rules branch on two things: height class (under 23 m, or
high-rise) and use (housing or commercial, which changes the open ground
share). Offer at least one type on each side of the 23 m line so the tool
shows the rules switching.

## D3  Which plan
Use the 2013 Comprehensive Plan, which is in force. Show a note that the
fourth revision is expected around mid-2027.

## D4  Zone
Pending the research agent's recommendation. Prefer a zone whose FAR and
OSR we can read directly from the plan table.

## D5  Engine before map
Build and test the geometry engine on hand-worked numbers before touching
the map. The sloped height rule is the biggest risk and the reviewers will
test it.

## D6  Unsupported cases
Corner plots and plots on two roads: show a clear "not supported yet"
message instead of a wrong answer.

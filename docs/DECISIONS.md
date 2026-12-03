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
The user picks a USE (condo, office, hotel). Class is never picked:
high-rise and extra-large follow from each design's height and floor
area, and the tool reports them. (Changed after Amogh's check, miss 8.)

## D3  Which plan
Use the 2013 Comprehensive Plan, which is in force. Show a note that the
fourth revision is expected around mid-2027.

## D4  Zone and demo area
Zone ย.10: FAR 8, OSR 4%, half of the open space planted. Demo area:
Sukhumvit Soi 31, 33, 39 and BTS Phrom Phong. Asok (พ.5) and Soi 24
(ย.9) sit next door for contrast. Checked against CP2556 and the map.

## D5  Engine before map
Build and test the geometry engine on hand-worked numbers before touching
the map. The sloped height rule is the biggest risk and the reviewers will
test it.

## D6  Corner plots and plots on two roads (updated 3 Dec; replaced by decision 1)
Originally: show "not supported yet". Now (decision 1, ruling of 3 Dec): they are computed
conservatively. The height line is the lowest over every road given, and the height check
reads "needs review: clauses 45 and 46 may allow more", because those clauses are not modelled.
Every nearby public road is still tested for the height line, including a lane behind the plot.

## D7  Extra-large buildings are in scope
They are the normal case in ย.10. The soi rule (road under 10 m: under
23 m and under 10,000 m2) is the headline interaction to demo.

## D8  Both designs come from the checked search
No design is built by a shortcut. Every candidate runs every check.

## D9  Parking and planted ground are modelled
Parking at about 1 space per 120 m2. Open space and planted ground are
two separate numbers.

## D10 Roads from the map tiles
No live Overpass call during the demo. Road lines come from the tiles
already loaded; the user confirms the width.

## D11 Surrounding building heights
Only about 11% of nearby OSM buildings have a height. Bundle a small
height file for the demo area and mark estimated buildings as estimated.

## D12 Zoning map
The file has no licence. Bundle only the slice for the demo area and
credit the source.

## D13 Deploy
assignment.amoghbajpai.com on the existing Vercel project.

## D14 Search fix: taller podiums, plates that just fit, ties (ruling 4 Dec)
The search tries every podium height below the building height (was 2 to 6 floors) and, where a
plate fails only an open-ground / area rule while the next smaller step passes, solves for the plate
that just fits. The old search's own candidates are still evaluated exactly as before, so Design A is
never smaller. No rule, threshold or design assumption changed.

Golden case D-station's Design A changes (accepted, ruling 4 Dec, gate f):
- old: 18,228.00 m2, 21 floors x 868.0 m2, 66 m, one block (the height line and the 6 m clearances
  stopped it; the old search tried no podium over 6 floors);
- new: 19,199.94 m2, 17 floors x 1,071.33 m2 plus 1 floor x 987.33 m2 set back 3 m, 57 m; it reaches
  FAR 8 (19,200). Hand check: docs/HAND-CHECK.md.
cases.json holds no Design A values for D-station (its "design" is a fixed 9-floor test design and its
expected keys are two check statuses), so cases.json is unchanged.

Ties (DESIGN ASSUMPTION, NOT LAW; engine TIE_PREFERENCE): among designs within 1 m2 of the most floor
area, a single block comes before a design with a set-back top, then the lower building. Not in
rules.json, which this change may not edit.

f06f635 (4 Dec, 01:07 IST, before the gate-d ruling reached the builder): the refine bisects on the area
rules themselves, so a full step that crosses 10,000 m2 by a hair (it leaves the size class) is also solved
for the plate that just fits; it closed seeds 900039 (8.5% short) and 900042 (4.1%). Kept as its own
commit so it can be dropped (user ruling, 4 Dec). Gate a now reads: Design A no more than 1 m2 smaller
than before (the tie preference), every check passing, every displayed number and sentence for the golden
cases and presets unchanged, cases.json unedited.

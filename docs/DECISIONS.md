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
Design A is the largest design this search found, not a proven maximum
(ruling of 4 Dec): on 172 random test plots measured against an extended finer search (seeds 900000 to 900198), 151 had a design; 132 matched it to within 0.01%; 16 were more than 2% smaller; the worst was 24.1% smaller, and that figure is a lower bound.
Source: docs/review-fixes/finer-search-ext-900000.jsonl. (An earlier, coarser
finer search over all 200 found 15 over 2% and a worst of 19.4%:
docs/review-fixes/finer-search-200.jsonl.)
The property test's per-batch time-out is 1,800 s (was 120 s) because every
plot now also runs the limit test (about 13 extra searches); the plots and
assertions are unchanged (4 Dec).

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

## D15 CI runs the slow tests in parallel jobs (4 Dec)
The run on 5e7e8a7 took over 50 minutes in one job. The slow tests now run in
parallel jobs, every one required for green; the same plots and the same
per-plot assertions, nothing dropped, sampled or skipped.
- property.test.ts: 5 jobs of 100 seeds (1-100 ... 401-500). Original summary
  over 500: more than 125 plots with a design (at least 126) and more than one
  kind of outcome. Per job: more than 25 (at least 26, a fifth of 126 rounded
  up) and more than one kind of outcome.
- limit.test.ts: 3 jobs of 100 plots (0-99, 100-199, 200-299). Original over
  300: more than 100 named (at least 101). Per job: at least 34 (a third of
  101 rounded up).
- Everything else runs in the check job with typecheck, build and smoke.

## D16 Reviewer tests change only through docs/review-requests.md (4 Dec)
The builder never edits a reviewer test, even after a ruling; it writes the
needed change in docs/review-requests.md and the reviewer makes it.

# Status, 3 Dec 2026 (for the reviewer's second pass)

The UNDER_REVIEW banner stays on until that pass is clean.

## State

- production: see scripts/state.sh (f3ba796 at the time of writing)
- night-work: head is this commit, pushed, CI green (see `scripts/state.sh`)
- cases-overrun-3m 188788a, review-findings af30a39: contained in night-work, not in main
- main: a9afa2c, contains none of the review work

## Done since the review

Every ruling is listed with its old and new assertion in REVIEW-FIXES.md. In short:
- the 22 findings are fixed, with the six review tests edited only as ruled;
- the rules.json edits (liftCoreArea 50, minFloorPlate 400, maxSlenderness 8, minAvgFlatSize 20, plantedShareBasis, parkingBasis note);
- Case D's design (the one cases.json edit);
- 18 of 19 per-rule keys are read;
- results that rest on a design assumption say so ("pass (assumes a 50 m2 lift core)"; design cards name the plate assumptions when they dropped candidates).

Test suite: 360 passed, 2 skipped (the skipped ones are the SOI39 script and one env-gated test).

## Browser checks on production (1696e10), screenshots in docs/review-fixes/browser-*.png

Plot drawn beside Soi 39 (40 m frontage, 60 m deep, front drawn as two edges).
- Condo, 8 m road: A 9,998 m2, 6 floors, 21 m; capacity set by the road (class line).
- Condo, 12 m road: A 18,901 m2, 18 floors, 57 m, high-rise; capacity set by FAR (19,104).
- Office, 10 m road: A 9,998 m2, 6 floors, 21 m; capacity set by the office rule (nearest
  station 740 m); the largest rejected design (18,229 m2) is shown failing that rule.
- Second road marked on edge 1 (6 m): the height row reads "lowest over 2 roads; needs review:
  clauses 45 and 46 may allow more".
- Front moved to the rear edge with the Soi 39 side left unmarked: amber warnings name the
  edges, and the height row reads "needs review: the map shows a road near an unmarked edge".

## Incident

8965a80 crashed on load in production (React #185, an unstable zustand selector in the
map-road warning). It was live from about 12:35 to 12:41 IST and fixed in 1696e10. CI passed
because no unit test renders App. The Playwright run on production (tier 1 testing pass) is
what would have caught it.

## Known gaps

- R-33-cl3 `mayUseRoadSideSetback` is not read by the engine (the 19th key). The row stays
  "needs review".
- With the front on Soi 39, the tile check also flags edge 1 (rear). I have not confirmed
  there is a mapped road there. It may be a false positive from a minor way; it only ever
  moves a result to "needs review".

## Third ruling message (3 Dec), done

- Cases C-height and E: each got a smaller plate (cases.json edits 7f1c8ce and 4f8f3e8, diffs in
  review-fixes/, arithmetic in cases.notes.md). E still fails only the roof deck (top floor 8 x 30).
  The test "every golden design fails exactly what its case says" is committed (e6f65f6), with
  planted ground kept in it.
- Deploy guard:
  - e2e/smoke.mjs runs in CI and in scripts/deploy.sh.
  - deploy.sh order: (1) smoke-test a clean build of the pushed commit; (2) deploy without a
    domain; (3) promote; (4) check production; roll back automatically on failure.
  - Proof is in review-fixes/deploy-guard-proof.md: the reintroduced render loop failed CI's
    smoke step, and deploy.sh refused it.
- Road warnings: only public-road tile classes trigger them. "Not a public road" clears a warning
  and records "edge N confirmed by user as not a public road" on the height row.
- Tier 1:
  - block 6 (verified; screenshots in review-fixes/block6);
  - block 7 (presets; figures in docs/PRESETS.md);
  - moment 3 (sentences);
  - moment 1 (the rules cut the space, with Replay and switches);
  - testing pass: 500-plot property tests, docs/EDGE-CASES-COVERAGE.md, and the Playwright run on
    production (review-fixes/playwright-production/run.txt).
  - Each item was deployed through the guarded script.

## Found by the testing pass (not fixed)

- Two of the 500 random plots end in `clipping-failed`, a calculation error: seed 130 (a quad
  rotated 133 degrees) and seed 169 (a quad rotated 90 degrees). Both are pinned with it.fails in
  property.test.ts, so a fix turns them red.
- EDGE-CASES coverage: 23 covered, 17 partly, 15 not covered (table in docs/EDGE-CASES-COVERAGE.md).
  Among the not covered: a footprint split by setbacks keeps only the largest piece and says nothing;
  no sentence when only one design exists; no road-through-plot detection; no WebGL fallback.

## Deviation from the ruling

- deploy.sh cannot smoke-test the preview URL itself. Vercel deployment URLs sit behind Vercel
  login, and creating an automation bypass secret was blocked by the session's permission guard.
  Step 1 instead tests a clean build of the same commit. If you create a "Protection Bypass for
  Automation" secret (Vercel > Settings > Deployment Protection) and put it in a gitignored
  .env.deploy as VERCEL_AUTOMATION_BYPASS_SECRET=..., deploy.sh also smoke-tests the preview URL
  before switching.
- The automatic rollback has not been exercised: no production check has failed yet.

## Pillar 1 (3 Dec), deployed d924861

- 1a: seeds 130/169 fixed at the cause; three new 5,000-plot sweeps (bases 100000, 200000, 300000):
  15,000 plots, 25,736 designs, zero calculation errors (scratchpad logs summarised in docs/review-fixes/pillar1-cd.txt).
- 1b: rollback drill done (docs/review-fixes/rollback-drill.md).
- 1c: handled with tests: split footprint, setback that uses up the plot, lone design, angled road,
  every rule off, frontage under 12 m, 10 cm sides, 500 m span, zone edges, outside the slice, missing
  width, road split across tiles, road through the plot (blocks until confirmed), zoom under 15 (needs review).
- 1d: 24 "nothing to show" reasons, one test each (src/ui/__tests__/dead-ends.test.ts).
- 1e: docs/TRACEABILITY.md, no orphan ids; 14 typed-in legal figures now read from rules.json.
- Opening example is now Soi 35 (no road warning); Soi 39 kept as "lanes nearby".

### EDGE-CASES rows left (not handled)

| Row | Why left | What happens now |
|---|---|---|
| A/B minimum difference | needs a threshold from you (how different must B be?) | B is the most planted within 10%, or the other class |
| Curved road | not modelled by design (straight frontage edges only) | the user draws the curve as several edges; they are grouped if near-straight |
| overrunCounts = false | no screen control for it; engine tested only with the default | the overrun always counts toward height |
| Rendering rows (z-fighting, buildings on the plot, 80 floors, small screens) | folded into the Pillar 2 3D work | as before |
| Tile-server fallback | covered by a message test only; no automated failover test | second style server tried, then the sentence |

## Pillar 2 (3 Dec), deployed 56ec086 at 17:55 IST

Deployed and looked at in a real browser (docs/demo/, 1280x800, 1366x768, 1920x1080, no console errors):
- docs/DESIGN.md: user, direction, tokens, type and spacing scales, components, what we do differently.
- IBM Plex Sans + Plex Sans Thai + Plex Mono bundled; tabular figures; type scale; colour by meaning;
  status always icon + word + colour; designed buttons, segmented controls, fields, checkboxes
  (hover, focus, pressed, disabled); page title, own favicon, product header.
- Answer first: site sentence, warnings under it, A and B cards side by side (floor area, floors,
  height, class, pass / needs review / fail, stacking diagram, "passes every modelled rule" with a
  link to what is not modelled, B's qualifying difference), rule steps with Replay, checks grouped
  Shape / Amount / Access one line each and expandable (measured, limit, result, source with Thai
  gloss, trust chip, legend), inputs, method and limits. At 1366x768 the sentence and both cards show
  without scrolling; the map is 59% of the width at 1366.
- 3D: allowed space translucent with crisp edges and floor contours, sloping height-line face in the
  height-line colour; designs solid in their own colours with floor lines and the overrun block; one
  light; contact shadow; neighbours translucent while a design shows; camera eases to a three-quarter
  view from across the fronting road; labels for road width, setback, height at the front face and
  total height. Orbit 60 fps at 1366x768 (Apple M5, docs/review-fixes/fps-3d.json).
- Units: m² with a thin space and separators, metres with one decimal (more only where the
  never-past-the-limit rule needs it), clause glosses.

Not done (Pillar 2):
- "Show working" mark on every number: the check rows open to their working; the card figures,
  the site sentence and the 3D labels do not yet.
- Estimated neighbour heights are not labelled (buildings without a mapped height are drawn at 6 m).
- Neighbours go translucent all together, not only those hiding the plot.
- Scenario strip (pin up to three results): not built.
- BAR.md rows with screenshots for the seven "what we do differently" lines: not written.
- Hovering a check does not yet highlight what it measures in 3D (pillar 3).

## Questions (open)

1. Design A is "the lowest design within 2% of the most floor area" in the code (engine.ts pick()).
   GEOMETRY.md says "Design A: most floor area", and A's label says "Most floor area". On 4 of 500
   random plots B has more floor area than A, by up to 146 m2 (seed 283: A 9,852, B 9,998).
   Should A be the true maximum, or should the docs and the label describe the 2% band?
   Answered (4 Dec): Design A is the largest design this search found, not a proven maximum
   (DECISIONS.md entry 33); the docs and the label say so.
2. DECISIONS.md D6 still says corner plots are "not supported yet". Decision 1 superseded it, and
   the code computes them conservatively. Should D6 be updated?
   Resolved (4 Dec): old D6 is now DECISIONS.md entry 15, "Corner and two-road plots computed
   conservatively", which supersedes "not supported yet".

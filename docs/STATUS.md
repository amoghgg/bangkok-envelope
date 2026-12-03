# Status, 3 Dec 2026 (for the reviewer's second pass)

The UNDER_REVIEW banner stays on until that pass is clean.

## State

- production: 1696e10 from night-work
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

## Questions (open)

1. The test "every golden design fails only what its case says" fails on C-height and E: both
   also fail Z10-PLANTED. Their designs fill the large-regime footprint (28 x 48 m, 6 m from
   every boundary), so the 6 m fire road takes all 1,056 m2 of open ground and planted ground
   is 0 (needs 180 and 240 m2). Neither case asserts planted ground. Fixing it means editing
   two more designs in cases.json (e.g. a plate like Case D's), which I have no permission
   for. The test is held uncommitted.

# Requests to the reviewer

From 4 Dec the builder does not edit any reviewer test, even after a ruling. A change a ruling needs is
written here, and the reviewer makes it.

## Open

1. **second-pass.test.ts, S3 (src/state/__tests__/adversarial/second-pass.test.ts, line 42).** Commit
   ae7e565 added one line, `s().confirmFrontWidth()`, before `buildInput(s())`. The V2 ruling (3 Dec) did
   not name this test. Its consequence is that after the front side moves, nothing is computed until the
   width is confirmed, so `buildInput` returns null and the S3 assertion cannot be reached. The builder
   asks the reviewer to make this edit, or an equivalent one, on review-findings-4 or later. Ruling (4 Dec): ae7e565
   stays; the reviewer adopts the line as its own after running it against the re-created defect.

2. **live-vs-engine.test.ts (src/state/__tests__/adversarial/live-vs-engine.test.ts, line 23).** Rounding
   ruling (4 Dec, option 1): one formatter for the whole site, rounding to nearest, never touching or
   crossing a limit it is compared with; pass or fail on exact values. The test compares the figures the
   live panel showed on 3 Dec (docs/review/live-runs-2.json, recorded when areas were rounded down) with
   today's `areaText(gfa)`. Under the ruling these can no longer match (for example "9,998 |" recorded,
   "9,999" now); the engine's gfa is unchanged. The builder asks the reviewer to either re-record
   live-runs-2.json from production after the rounding change deploys, or compare the recorded figure
   with the engine's exact gfa within the old display's rounding. The rounding change (worktree branch
   `rounding`) waits for this; USE-CASES.md:32 is updated with it.

## 4 Dec, 14:55: undo and redo switched off (U1, U2)

At Amogh's ruling, undo and redo are switched off: the buttons were already hidden, and Ctrl/Cmd+Z and Ctrl/Cmd+Y
now do nothing (`UNDO_KEYS = false` in src/ui/UndoRedo.tsx; e2e/drawing.mjs now expects the keys to do nothing).
This is not a fix and U1/U2 are not claimed closed; that is the reviewer's decision.

## 4 Dec, 16:32: final build live from main

Production serves 58548f2 from main (deployed 16:32:51 IST, smoke test passed). 58548f2 is b7294a3 plus one line in
e2e/design.mjs (the banner check); no app code differs. Verified by a full local run, all passed
(docs/evidence/local-ci-58548f2.log, 16:17 to 16:30); the 911-item snapshot is byte-identical to the baseline.
Earlier logs kept: local-ci-8da61a8 (road.mjs timing), local-ci-c41c663 (passed), local-ci-b7294a3 (design.mjs
banner text), local-ci-58548f2-run1-timeout (one test timed out while the snapshot ran at the same time).

## 4 Dec, 16:45: N1 format and the tightened narration test (3949020)

Amogh first ruled the walkthrough's plot-and-FAR sum as a whole number rounded down ("1,497.35 m² × FAR 8 =
11,978 m²"). That conflicts with narration-sums-5.test.ts at 3949020: the printed product must be within half a
unit of both area × FAR and the engine's figure, and 11,978 is 0.8 and 0.83 away. The test was not edited. Amogh
chose instead: the plot area to 3 decimals and the engine's product to 2 ("1,497.354 m² × FAR 8 = 11,978.83 m²"),
which passes 3949020 unedited on every example. The open-issues list (and the banner count) is L2 and W2, in the
sentences of final-5.md.

## 4 Dec, 19:19: final build live from main

Production serves dba906d from main (deployed 19:19:07 IST, smoke test passed). dba906d is the plain-words branch
squashed onto main, UI only: the map key, the limit sentence (result caption clamped to 4 lines, and under the
verdict), the exact N1 sum, the drawing guide every time, the centred globe, tall designs framed by the camera, flat
outlines in the views from above, "Building height", "Plot's frontage on the road", "No road found" only after the
map's road check, and the open-issues list L2, W2, N1 (banner: 3 known issues open). Verified by a full local run,
all passed (docs/evidence/local-ci-dba906d.log, 19:04:57 to 19:16:42), run alone; after it went live, the 911-item
snapshot on dba906d is byte-identical to the baseline (19:24:06).

## 4 Dec, 20:23: final build live from main

Production serves 3f4c4af from main (deployed 20:23:15 IST, smoke test passed). 3f4c4af is the ux-fixes branch
squashed onto main, UI only (no engine, rules, cases or reviewer-test change). Verified by a full local run, all passed
(docs/evidence/local-ci-3f4c4af.log, 20:10:57 to 20:21:09), run alone; after it went live, the 911-item snapshot on
3f4c4af is byte-identical to the baseline (20:27:51). Open issues on the page: L2 and W2 (banner: 2 known issues open);
N1 closed, confirmed by the reviewer on dba906d.

Request: please rule on whether L2 is still reachable. In 3f4c4af the page and the copied summary both leave the
engine's limit sentence out when no rule clearly limits the design, and we found no other place that shows it.

## 4 Dec, 21:08: final build 0bea3c7 live from main

Production serves 0bea3c7 from main (deployed 21:08:22 IST, smoke test passed), UI only (no engine, rules, cases or
reviewer-test change): New plot fades the old plot out; intro captions on arrival, the city stop centred on the zone,
Soi 35 lit end to end; Checks as tiles in one column; the Choose this design sheet shows the plan, with Save as JPG
and the coordinates as CSV and GeoJSON. Full local run all passed (docs/evidence/local-ci-0bea3c7.log, 20:56:03 to
21:06:18); after it went live, the 911-item snapshot on 0bea3c7 is byte-identical to the baseline (21:13:11).
The L2 ruling request above stands for 0bea3c7.

## 4 Dec, 21:38 and 21:55: a095e49 and 94dba8e live from main

a095e49 (live 21:38:01): the review banner is hidden (Amogh, 21:20; the open issues stay listed in Method and
limits); faster first render (the first screen in index.html, deck.gl loaded after the map, pixel density capped,
hashed assets cached a year). Full local run all passed (local-ci-a095e49.log, 21:25 to 21:35:54); snapshot 911
byte-identical (21:43:21).

94dba8e (live 21:55:43, smoke passed): the draw guide is the bottom-left card; one closable warning at a time; a
refresh starts clean at the draw guide, and refresh, closing and Back ask first; Skip intro solid; two fonts
(Newsreader, Inter); shadows on pop-ups; the JPG's long values wrap. Full local run all passed
(local-ci-94dba8e.log, 21:43:26 to 21:53:35); snapshot 911 byte-identical (22:00:24). UI only. The L2 ruling
request stands.

# Answers to docs/review-requests.md (night-work)

The builder asks for changes to the reviewer's tests in `docs/review-requests.md` on night-work and no
longer edits them (from 4 Dec). The reviewer answers here, since the reviewer writes only under `docs/review/`
and the adversarial test folders.

## Request 1: second-pass.test.ts, S3, the line `s().confirmFrontWidth()` (from ae7e565)

**Answer: adopted as the reviewer's own line, unchanged.** Recorded 4 Dec, checked on night-work `76083d7`.

- **Why it is needed:** after the V2 ruling, a front side that moved holds the result until its width is
  confirmed, so `buildInput` returns null and the S3 assertion (`unmarkedRoadNear` is true) cannot be reached
  without a confirmation.
- **Why it does not weaken the test:** `confirmFrontWidth()` re-applies the current width
  (`setFrontWidth(frontWidth)`). That re-anchors the width to the side and clears `widthToConfirm`. It does
  not touch `clearedEdges`, `clearedFor` or `mapRoadEdges`, which the S3 assertion depends on.
- **Checked against the re-created defect** (store.ts edited in a scratch copy, reverted after; raw output in
  `edited-tests.txt`):

  | store.ts | S3 test with the line |
  |---|---|
  | as on `76083d7` | passes |
  | S3 defect re-created: a drag never drops a "not a public road" answer (`clearedEdges` kept) | **fails**: "an edge cleared as 'not a public road' is asked again after the plot moves" |

- **Where:** the line is already in the file on `review-findings-4` (branched after ae7e565), so no change to
  the file is needed. From this record on, the line is the reviewer's.

The other ruling edit, 28c1501 (third-pass V2), was not a request. It is assessed in `verdict-4.md`.

## Request 2: live-vs-engine.test.ts and the rounding ruling (answered 4 Dec)

Chosen: the second option. Each figure the live panel showed on 3 Dec (live-runs-2.json, recorded while
areas were rounded down) is compared with the engine's exact floor area under that rule:
recorded <= exact < recorded + 1. The test no longer calls `areaText`, so the site's formatter can change
without breaking or masking it. live-runs-2.json is unchanged.

Checked on night-work 2c5aafd (the builder's `rounding` branch is not on the remote):
- the unchanged code: 4/4 pass;
- `areaText` changed to round to nearest, standing in for the rounding change: 4/4 pass;
- one recorded Design A figure raised by 1 m2 (19,200 to 19,201): 1 fails. The test still catches a
  panel figure that the engine does not produce.

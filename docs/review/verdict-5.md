**Verdict: Not clean. Four open issues, and none of them makes a number on the page wrong.**

Tested commit: 8da61a8 (night-work, the frozen hash in docs/review-requests.md). This was a 30-minute,
read-only final pass: no browser run and no heavy run, because /tmp/envelope-quiet was present
throughout. Production does not serve 8da61a8: `<meta name="build-commit">` on
https://assignment.amoghbajpai.com reads b2c0e1e, which is older than the undo switch-off (c2afc68).

## Open issues

| # | In one sentence a client could read | Makes a number wrong? |
|---|---|---|
| 1 | When no single rule clearly limits the design, the "what limits it" sentence still names two rules as having the largest effect, and on a condominium plot one of them can be the office rule, which does not apply (L2). | No |
| 2 | The floor-area total is rounded down while the check rows round to the nearest, so the same figure can read 19,202 m² in one place and 19,203 m² in another on the same page (W2). | No |
| 3 | The "Begin" walkthrough shows "2,400 m² × FAR 8 = 19,202 m²", which does not multiply out; the plot is really 2,400.35 m² and only the plot figure is rounded (N1, new). | No |
| 4 | The "How to use" panel still says "Ctrl+Z (⌘Z on a Mac) to undo", but undo has been switched off, so the key does nothing (N2, new). | No |

Notes on each:
1. Ruled "not today" (14:37, FUTURE-WORK.md). limit-sentence-4.test.ts L2 is still red on 8da61a8, and L1
   is green. The percentages it prints are true ("0% more"); the wording around them is what misleads.
2. Ruled "not today" (14:37). It is still present in the new result card: the Option total uses floor
   (ResultCard.tsx:19), and the checklist uses `rowValues` (round to nearest). My live-vs-engine.test.ts
   passes under either rounding, so it does not block the change.
3. The walkthrough is in src/ui/buildNarration.ts:41. The product is right (19,202.8 m²), and the shown
   factor is rounded down. All three examples show it: 2,400 × 8 printed as 19,202, and on Soi 39 1,497 × 8
   printed as 11,978. The other walkthrough sums do add up as printed: 6 − 4 = 2.0, 10% of 12 = 1.2,
   2 × (12 + 6) = 36, 6 × 3 + 3 = 21 and 20 × 3 + 3 = 63. The red test is
   src/ui/__tests__/adversarial/narration-sums-5.test.ts (3 of 4 fail; the fourth preset has no design).
4. The text is at src/ui/HowToUse.tsx:14 and is reached from the details panel (Details.tsx:47).

## U1 and U2 (undo and redo): closed as faults, recorded as "feature removed"

On 8da61a8 a user cannot reach either fault:
- `<UndoRedo>` is rendered inside `<div hidden>` (App.tsx:152);
- the key handler returns at once while `UNDO_KEYS = false` (UndoRedo.tsx:12 and :71).

Nothing in `history.ts` fixes them: the switch-off does not touch the cause. They count as closed only
while the switch stays off. If it is turned back on, they must be tested again in a browser with the
probe (`ONLY='undo depth|redo without'`).

What is left:
- Backspace and "Undo last point" while drawing, and Esc to cancel a drawing. These were not part of U1
  and U2, and I did not test them in a browser this pass.
- Issue 4 above, the stale help text.
- Production (b2c0e1e) predates the switch-off. Until 8da61a8 or later is deployed, Ctrl/Cmd+Z still
  reaches U1 and U2 on the live site.

## What ran on 8da61a8

- `npm run typecheck`: passes.
- limit-sentence-4.test.ts: L1 passes and L2 fails (issue 1).
- live-vs-engine.test.ts: 4/4 pass.
- src/state adversarial folder: 26/26 pass. history.ts and store.ts changed since 05b1a33.
- narration-sums-5.test.ts (new): 3 fail (issue 3).
- fourth-pass.test.ts and off-switch.test.ts were not rerun. Between 05b1a33 and 8da61a8, nothing
  under src/engine or src/rules changed except the builder's parking-text test. Their 05b1a33 results
  (13/13 and 6/6) therefore stand for 8da61a8.

## Test edits and requests

No commit after 05b1a33 touches my adversarial folders. Both requests in docs/review-requests.md are
answered (review-requests-answers.md): request 1, the S3 line, is adopted, and request 2,
live-vs-engine, was changed in 4beb928.

## Not done

- No browser check of 8da61a8: it is not deployed, and a local preview was not run under the quiet file.
  The new prototype UI (the globe opening, the road card, the result card and the "i" camera moves) has
  had no browser review.
- scripts/local-ci.sh was not run, and neither were the heavy sweeps.
- The seven office "together" plots are still not checked one by one for zero gain on the office rule.

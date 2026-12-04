**Verdict: No, not yet. V5 is fixed and holds, but undo and redo, live and claimed, do not work (U1, U2), and the limit sentence still names rules that have no effect (L2).**

Tested commit: 05b1a33 (production, read from `<meta name="build-commit">`, 4 Dec). It contains the V5 fix
(c95b53e) and docs/REVIEW-3-FIXES.md. Where a check ran on an earlier commit, that commit is named.
Branch: review-findings-4. I wrote only under docs/review/ and the adversarial test folders, and deployed
nothing.

## What must change for "yes"

1. U1 and U2 (browser-4.md): an Undo after a drag must put the plot back, and Redo must work after Undo.
   The test must run in a browser or simulate the map's echo; the `History` unit tests cannot see this.
2. L2 (limit-sentence-4.md): when nothing found by relaxation limits Design A, the sentence must not name
   two rules as "the largest effect", and on a condo plot it must never name the office rule. The engine
   fix is queued in docs/WAITING.md item 3. limit-sentence-4.test.ts, test L2, is red until then.
3. W2 (wording-4.md): one formatter, so the headline and the rows show the same figure (19,202 against
   19,203). live-vs-engine.test.ts was changed for this (review-requests answer 2, 4beb928) and passes
   under either rounding.

## If the verdict becomes "yes": what Method and limits must still say

- Design A is the largest design this search found, not a proven maximum. "About one test plot in eight"
  is right (19 of 151 did not match to within 0.01%), and the evidence stays one click away.
- The allowed space is the space this search found, so the rules may allow more (W1, fixed on 05b1a33).
- The limit sentence comes from relaxing one rule at a time (more than 1% growth). "Together" means no
  single rule passes that bar.
- The link does not carry answers about the map ("not a public road"). The person who opens it must give
  them again (link.ts:7-10).
- The not-modelled list and "a teaching model, not a permit check", unchanged.

## Results

### V5 (height-line switch): fixed, and holds on every later commit

fourth-pass.test.ts (13/13) passes on:
- da23f2c;
- the speed commits 782874f, 666d8b5, 8b225c8 and b35877e;
- 2c5aafd and 05b1a33.

off-switch.test.ts (6/6) passes on the same commits (speed-checks.txt).

### Planted bugs (planted-4.txt, planted-4-offswitch.txt; da23f2c)

| Bug | limit.test.ts / rule-off-audit (builder) | fourth-pass | off-switch |
|---|---|---|---|
| M1-M5 (limit definition) | limit.test.ts catches M4 only | all five | - |
| R1 boundary switch ignored in the search | audit: missed | missed | caught |
| R2 open-ground switch ignored | audit: missed | caught | caught |
| R3 road-setback switch ignored | audit: missed | missed | caught |
| R4 allowed space drops the user's switches | audit: missed | missed | caught |
| R6 control (V5 reverted) | audit: caught | caught | caught |

rule-off-audit.test.ts restates the code. Its 23 tests that a row reads "off" check a label, and its
tests that nothing gets smaller pass when a switch is ignored. off-switch.test.ts (ab933be) is the test
that covers the claim "every space-shaping rule's off switch is honoured in the search and in the
allowed space". TRACEABILITY now points at it (3641477). None of the planted bugs matched the real code.

### Limit definition, independently checked (limits-4-b35877e.txt; b35877e)

300 random plots, 50 checked rule by rule:
- My own relaxation agreed with the engine's recorded gain on every rule: 0 disagreements over 1 point.
- No named rule failed to grow Design A by more than 1% when relaxed alone: 0.
- No rule that was left out grew Design A by more than 1% when relaxed alone: 0.

The first run listed 50 disagreements. All of them were my harness: `road-setback` was read as a road
width. They are recorded and corrected; the corrected run is the one above.

Findings from the run:
- L1: "a NaN m road" in the sentence. Fixed in 30244ee and green on 05b1a33.
- L2: open.

Sentences naming three or more rules (100 of 288 plots): the numbers are correct, and a client can follow
them, but they are long. One mislabels its gain: the office rule is listed, while its gain is labelled
"a 12 m road".

### Wording pass (wording-4.md; 25735b4, rechecked on 05b1a33)

Nothing was lost from Method and limits: every figure is shown or in the "Evidence, for reviewers" fold,
with its source. The two rows flagged by Amogh were display slips, not wrong numbers, and both are fixed:
- the EIA row now reads ">= 4,000";
- the height line reads 20 m at the setback line and 21 m where Design A's top floor stands, 2.5 m back.

W1 and W3 are fixed on 05b1a33. W2 is pending.

### V1/V2 in the browser (browser-4.md; production 2c5aafd)

Slow, fast and cross-street drags drop the answer and keep the width with a prompt, and nothing is
computed until it is answered. A 0.5 m nudge keeps everything. Moving a corner not on a road keeps the
width and the marked road. This is right under the rulings.

### Undo, redo and the link

These were not present at 5f383d6. They are now live (Pillar 3, 2c5aafd) and claimed, so they are
reviewed:
- The link holds the plot, the inputs and a width waiting to be confirmed, as documented.
- Undo and redo fail (U1, U2).

### My earlier tests, unedited, on 05b1a33

All adversarial folders from review-findings-4 were run against the live code: 126 passed, 1 failed (L2,
open), and 4 opt-in sweeps were skipped. The two tests that timed out under load in pass 3 pass:
- third-pass, the corner plot;
- misleading, 0 to 355 degrees.

## Flag: the builder edited two of my tests without me

Both edits came before the docs/review-requests.md rule existed. Since then, the builder has asked
through that file, and there have been no further edits: no commit by anyone else touches the
adversarial folders after 3af3c98.

- 28c1501 changed the V2 test in second-pass (src/state) to expect that the width is kept,
  `widthToConfirm` is true and `buildInput` is null. This matches the V2 ruling (3 Dec) and does not
  weaken the test: it still fails on the re-created V2 defect (edited-tests.txt, 76083d7).
- ae7e565 added `s().confirmFrontWidth()` before `buildInput` in the S3 test. It only re-applies the
  width, and the test still fails on the re-created S3 defect. I have adopted the line as my own
  (review-requests-answers.md, request 1).

## Not done

- W2 is not re-checked on a commit with the one-formatter change, because that change is not merged.
- The seven office plots on which the "together" fallback names the office rule are not checked one by
  one for zero gain.

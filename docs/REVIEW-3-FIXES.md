# Review 3: what was fixed

The reviewer's findings are in docs/review/verdict-3.md (branch review-findings-3, c17cb44, merged into
night-work as c083d5a). Verdict: "No, not yet"; the UNDER_REVIEW banner stays on. Each finding had a
failing test first: the reviewer's own tests, red on night-work after the merge
(docs/review-fixes/v-red.txt). The reviewer's tests were edited only in the two "ruling:" commits listed
at the end.

| # | Finding | Before | After | Commit |
|---|---|---|---|---|
| V1 | Answers survive a slow drag | Each side was compared with the previous frame, so a 30 m drag in 0.5 m steps kept "not a public road", marked roads and the road-through answer | Each answer stores the corners of its side when it was given. A side more than 1 m from those corners loses its answers, however it got there (a drag in any number of steps, or a redraw). The app has no undo or link state. Test: the 30 m drag in 0.5 m steps | a829346 |
| V2 | The front road width follows the plot anywhere | The width stayed after the front side moved or a different street became the nearest mapped road | The width is tied to the front side's corners and the mapped road there. When the front side ends more than 1 m away, or the nearest mapped road changes, the number stays in the field, the panel asks "Is the road along the south side still 12.0 m wide?" with Yes and Change, and no result is computed until it is answered. A result already in flight is dropped. Moving other corners keeps the width | a829346 |
| V3 | The limit was inferred | "Limited by the 8 m road" on plots where the office rule or the class line stops Design A | The limit is defined by test: a rule limits the plot if relaxing that rule alone lets Design A grow by more than 1%. Every such rule is named, most effect first | 5e7e8a7 |
| V4 | The road is named when widening it allows nothing larger | Road named alone | The fronting road is named only when widening it to the next legal threshold grows A by more than 1% | 5e7e8a7 |

## How the limit is found (V3, V4)

After the main result, the worker relaxes each candidate in turn and searches again:

- the fronting road widened to the next legal threshold (10, 12 or 18 m, per R-33-road and the office rule);
- each other road removed;
- the use rule;
- the class line;
- open ground;
- planted ground and the fire ring;
- the height line;
- FAR;
- road setback, boundary clearance and roof deck;
- each design assumption.

Every relaxation that grows Design A by more than 1% is named, largest effect first. If none does, the
sentence says "several rules together" and names the pair with the largest joint effect, if that pair
grows A by more than 1%; otherwise the two largest single effects.

The worker posts the result first and the limit second. The site shows "Working out which rules limit
this plot…" until the limit arrives, and merges it only when its request id is still the latest. The
capacity line and the site sentence read the same result.

## Flagged for a ruling

- **V1 is stricter than "ends".** An answer is dropped once its side is more than 1 m from the stored
  corners mid-drag, even if the side comes back.
- **The relaxation list is longer than ruled.** It adds road setback, boundary clearance and roof deck,
  which were not in the ruled list.
- **The pair search.** "Together" uses a pair search among the top six relaxations.
- **The 12 m case names the road's width**, not the height line, because widening the road also raises
  its height line.

## Found since (review 4)

V5, open: switching the height line off does not remove the fronting road's height line, so its gain
reads 0% where it binds and the sentence leaves it out (docs/review/limit-test-4.md). It is fixed under
REVIEW-4-FIXES.md, not here.

## Ruling commits that changed the reviewer's tests

- 28c1501: third-pass V2 (after the front side moves 30 m, the width 30 is kept and must be confirmed).
- ae7e565: second-pass S3 (the test confirms the width before reading the input).

## Builder tests changed with V3/V4

- **limit.test.ts:** the "larger variant" property is replaced by the ruled definition, over the same 300
  plots. Review 4 showed it restates the code; see REVIEW-4-FIXES.md.
- **sentences.test.ts:** two expected sentences follow the ruled wording.
- **property.test.ts:** the per-batch time-out is raised from 120 s to 1,800 s, because every plot now
  also runs the limit. The plots and assertions are unchanged (AI-MISSES 52).

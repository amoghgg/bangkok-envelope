# V1/V2 and Pillar 3 in the browser (review 4)

Tested on production, read from `<meta name="build-commit">`:
- 2c5aafd: drags, the link, reshaping, "Mark as road" (probe-4-live-2c5aafd.json).
- 05b1a33: undo depth and redo (probe-4-undo-05b1a33.json). This commit changes only docs and display
  text after 2c5aafd; history.ts and store.ts are the same.

Probe: docs/review/live-probe-4.mjs (Playwright, Chromium, 1440 x 900). Each scenario starts from a
fresh page.

Setup: the Soi 39 example, then "Not a public road" for the mapped north road. The example's 8 m width
stays. An earlier setup also marked the east side as a road. On 2c5aafd the click after "Mark another
road edge" landed on the map's insert-a-corner handle at the midpoint of the side, and was taken as a
new front side. That setup was dropped; the probe now clicks 30% along a side.

## V1/V2 (drags): hold, as ruled

| Scenario | Corners moved | Answer "north side not public" | Front width 8 m | Result |
|---|---|---|---|---|
| Slow drag, 400 pointer steps, zoom 20 | 19.9 m | dropped | kept, "Is the road ... still 8.0 m wide?" | none until answered; computed after "Yes" |
| Fast drag, 3 steps, zoom 18 | 13.3 m | dropped | kept, same prompt | none until answered |
| Drag onto another street (Soi Phrom Sak) | 67.7 m | dropped | kept, same prompt | none until answered |
| Nudge, zoom 21 | 0.5 m | kept | kept, no prompt | computed |
| Pentagon: only the apex moved (front 12 m, east marked 6 m) | 5.0 m (one corner) | east 6 m road kept | 12 m kept, no prompt | computed |

This is right under the V1 and V2 rulings:
- An answer holds only while its side is within 1 m of where it was given.
- The width is kept but must be confirmed before anything is computed.
- Moving a corner that is not on a road keeps both.

## Link (#v1=): holds, as documented

- Copied before any drag, then opened in a new window: the plot is exactly the same (0.0 m at every
  corner), with the same front side, 8 m and use. The "not a public road" answer is not carried, and the
  warning returns. This is by design (src/state/link.ts:7-10: a link must not carry someone else's
  judgement), so it is not a finding.
- Copied after a drag: opens with the width waiting to be confirmed ("c": 1), as V2 rules.
- Copied before a width was entered: opens with the same plot and no front side or width.

## Findings: undo and redo (Pillar 3, live and claimed)

U1. **After one drag, Undo does not bring the plot back.** The Soi 39 plot was dragged 14 m. Undo was
then pressed six times. After every press the plot stood 3.0 m from where it started. The Undo button
stayed enabled, the answer never returned, and the width prompt stayed. In the first run, one Undo left
it 1.5 m from the start. A user cannot undo a drag.

U2. **Redo is never available after Undo.** Redo was disabled straight after Undo, both after a drag and
after a plain change (Use: Condominium to Office, then Undo; the link shows the use back to condo, and
Redo stays disabled).

Likely cause, read from src/state/history.ts. This is not confirmed by a code-level test.
- `commit()` empties `future` on every new step.
- A restored snapshot is applied to the store, and the map draws it. If that change comes back as a
  user edit, it is committed: redo is emptied (U2), and after a drag the step just undone is put back
  (U1).
- Also, a drag is split into several steps, because merging needs the same set of changed inputs. When a
  side passes 1 m, the drag's set of inputs changes: the answer is dropped and the width becomes to-confirm.

Neither shows in the unit tests of `History`, because the echo comes from the map in the browser.

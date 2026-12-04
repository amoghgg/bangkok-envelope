# Design step 2: drawing (4 Dec)

Distances, all in screen pixels:

| | before (Terra Draw 1.40.0 defaults) | now |
|---|---|---|
| close the plot (distance to first point) | 40 px | 10 px |
| grab a corner (mouse) | 40 px | 10 px |
| grab a corner (touch) | 40 px | 22 px |
| a press counts as a click below | 8 px while drawing, 1 px when editing | 4 px (map clickTolerance) |

- The first point grows and fills when the cursor is within range; the caption then reads "Click to close the plot".
- The line follows the cursor; the caption shows the side being drawn and the running plot area.
- Enter or double-click closes (3 points or more); Backspace removes the last point; Esc cancels.
- Undo while drawing = Backspace; undo right after closing reopens at the last point; redo reverses each.
- One drag is one undo step (gesture merge in src/state/history.ts).
- A point that would make sides cross is refused with a plain message.
- First time only: a tutorial card ("How to draw your plot", looping drawing, three steps, "Got it") blocks drawing.
- Drawing lands at zoom 18.3 or closer, top view.

Tests: e2e/drawing.mjs at zoom 17.5 and 19, 1366x768. Red before: drawing-red-before.txt (20 FAIL).
Green now: drawing-green.txt. Added to the CI check job after the smoke test.

Screenshots (1366x768): 1-tutorial, 2-drawing-side-and-area, 3-first-point-in-range, 4-closed,
5-dragging-corner, 6-after-drag (the third corner moved from (1163,447) to (1222,488)); recording
drawing-five-sides.webm, made by rec.mjs. The demo plot was drawn over Soi 35, so the panel shows the
"road runs through this plot" notice; that is the existing check, not part of this step.

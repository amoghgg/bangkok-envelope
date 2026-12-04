# Design step 3: the road card (4 Dec)

After the plot closes and before anything is computed, a card on the right of the map asks:
- which side faces the road: a click on a side, drawn as a heavy dark line (it was red; red now means fail).
  The side along the map's road is picked by default, once per plot;
- the road's full width: a 0.5 m stepper and quick picks (4 to 30 m). Nothing computes until "Use this road";
- one line on what 10 m unlocks, built from the rule file (R-33-road, the class thresholds).

"Redraw the plot" is on the card. "Change the road" is on the map (bottom right) and in the panel at every
later point; it reopens the card with the width in force, and Cancel leaves it as it was. The plot is framed
in the map space beside the card.

Outside ย.10: a fixed amber notice on the map, and ย.10 drawn as a dashed line labelled approximate (the
bundled outline is a third-party extraction of the 2013 plan with no licence stated, not an official BMA file).
Contrast: amber text on the card 4.98:1, red 6.21:1, notice text 9.19:1 (all AA).

Tests: src/ui/__tests__/road-card.test.ts (6, written first); e2e/road.mjs, added to CI (red before:
road-red-before.txt, 7 fail; green: road-green.txt, 21 pass). Screenshots 1-5 at 1366x768, made by shots.mjs.

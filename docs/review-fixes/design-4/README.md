# Design step 4: the build plays itself (4 Dec)

When the road is confirmed on a plot (the road card's "Use this road"), a card offers the build:
"Begin", then "Next" for each step, or "Play all" (one step every 2.6 s); "Skip to the result" at any point.

Six steps, each with its number, a sum using the confirmed road width, and one plain sentence:
1. The plot: plot area × FAR = FAR's floor area (the engine's byFar; plot area = byFar / FAR).
2. Road setback: the R-55-cl41 band for this road (6 m from the centre line − half the road under 10 m;
   10% of the road from 10 to 20 m; 2 m over 20 m).
3. Boundary clearance: the larger of the side distance and BMA 55's 2 m (small), or the largest of the
   road setback, 2 m and 6 m from every boundary (large).
4. Height line: 2 × (road + setback) at the setback line.
5. Class cap: under 23 m on a road under 10 m, or none.
6. Design A: floors × floor-to-floor + overrun = height; its floor area.

Each sum is rebuilt from the rule parameters and shown only when it gives the engine's figure; otherwise the
step shows the figure alone. The space at each step is a real compute() with the later shape rules off (as the
existing rule steps). On the map: the space rises from the ground (step 1), is cut rule by rule (2-5), and
Design A's floors stack one by one (6); the overrun and labels wait until all floors are up.

Any action cancels a running animation; Begin, Next, Play all and Skip pressed 300 ms apart end with the card
closed and the map showing the result. Reduced motion shows each step's final state. An edit (any input changes
value) closes the card and never replays it; "Change the road" does not replay it either.

Frame times at 1366x768 (no screenshots during the measurement): rise median 16.7 ms, worst 16.8 ms;
floors stacking median 16.7 ms, worst 16.8 ms; none over 50 ms.

Tests: src/ui/__tests__/build-narration.test.ts (written first; Soi 35 at 8 m and 12 m, figures as in
docs/PRESETS.md); e2e/build.mjs, added to CI (red before: build-red-before.txt; green: build-green.txt).
Screenshots 1-7 at 1366x768, made by shots.mjs.

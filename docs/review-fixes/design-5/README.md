# Design step 5: after the result (4 Dec)

- A floating card on the map's right (it appears once the road and build cards are closed): Options A and B as
  two buttons, Design A's (or B's) floor area as the live sum, floors, height and class, the verdict, and the
  checklist. Each line has an i: it moves the camera (road rules from the road, boundary rules from above,
  others in 3D), replays that one rule on the map (the space before it, then after it, for 2.4 s; the design
  returns after) and explains it (the check, measured against the limit, the source).
- "Why are neighbours taller?" beside the height: this plot's own road, its height line at the setback line and
  the class cap (the engine's numbers), then why buildings nearby can be taller.
- A click on the building shows floor markers (the top of each floor, then the top of the overrun).
- An icon toolbar on the map's left with tooltips: 2D or 3D, rotate left and right (45°), orbit (stops on a press
  on the map, or any other camera action), change the road, new plot. Rotate and orbit show only in 3D; orbit
  not under reduced motion.
- While a card stands on the right, the map keeps its width (and the toolbar's on the left) free, so the camera
  centres the plot in the space that can be seen.
- Not built, waiting on you (docs/WAITING.md items 6 and 7): the satellite or plan toggle (imagery licence) and
  the parking bays (bay size is not in the rule file). The parking i explains like every other line.

Any new action cancels a running replay: four i buttons 300 ms apart end with one explanation open and the map
back to the design. Reduced motion shows each rule's final state at once.

Tests: src/ui/__tests__/result-card.test.ts (written first); e2e/result.mjs, added to CI. The road, build and
result browser tests now start each drawing from the same map position (the Soi 35 example's centre), since
the map's padding moves the view when a card closes. Screenshots 1-5 at 1366x768, made by shots.mjs.

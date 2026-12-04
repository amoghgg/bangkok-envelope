# Review 2: what was fixed

The reviewer's findings are in docs/review/findings-2.md on review-findings-2. Every fix below is live: production
serves ccab083 from night-work. It was deployed on Thu 3 Dec at 21:50 IST through scripts/deploy.sh, after CI went
green on the same commit and the smoke test passed on the live domain. The UNDER_REVIEW banner stays on until the
reviewer says otherwise.

Each finding had a failing test first. Either the reviewer's own test was red on the old code, or a builder test
was red where the reviewer left the case open. The red runs are in docs/review-fixes/*-red.txt. The reviewer's
tests were not edited except in "ruling:" commits (list at the end). Findings-2 has no S11.

| # | Finding | Before | After | Commit |
|---|---|---|---|---|
| S1 | "Passes every modelled rule" on a design whose height check needs review | Card, headline and summary said "passes every modelled rule" with items still needing review | "Passes every" only when every check is pass. Otherwise "No rule fails; N items need a person to confirm", followed by the items. One function, verdictText, serves the cards, the headline and the copy-summary | a767bc2 |
| S2 | A new plot silently takes the previous plot's road width | Width, use, flat size, marked roads and answers carried over to a new plot | A new plot, whether drawn, cleared or loaded as an example, starts with every plot-bound field empty and computes nothing until a width is entered. Reset list below | 92f9896 |
| S3 | "Not a public road" outlives the road it was given for | An answer stayed on the edge index after the plot changed | Each answer is tied to its side and its mapped road. It is cleared when the plot is redrawn or that side moves more than 1 m. The result lists "Your answers this result relies on" | 92f9896 |
| S4 | The site sentence names a limit that does not stop Design A | 12 m road, A at 83% of FAR: "limited by FAR" | The sentence names the rules that two larger variants of A fail: plates up to 5% larger, and one more floor. FAR is named only when A is within 1% of it. Property test over 300 random plots, plus the reviewer's 500-plot sweep | 67dcebd, 8138a72 |
| S5 | A marked second road cuts A by a third; capacity and sentence still say FAR | Two-road 40 x 60: binding "FAR", allowed space 35,616 m2 | Binding comes from the limit finding. Allowed space comes from a real second search with FAR and use switched off, never below A. Two-road case: 12,811 m2, limited by the planted ground and the height line (worked below) | 14b9dfc |
| S6 | Flats under 60 m2 are charged one parking space each | Every flat charged a space | Ruling: the larger of 1 space per flat of 60 m2 or more (smaller flats add none) and 1 space per 120 m2 of non-parking floor area. The second rate applies over 2,000 m2, as rules.json has it (ruling C). The status is ASSUMED, in rules.json (the one permitted line) and on the row. The help text and the working state the same rule | fc88daa, b9cbaa4, 5944b41 |
| S7 | The 400 m2 plate assumption is reported as "Nothing can be built" | "Nothing can be built on this plot" | "No design meets the tool's design assumption of …. That is a design assumption, not law: no rule rules this plot out." | 1b587f2 |
| S8 | Floor area left over after the flat and parking split is not counted for parking | The leftover was ignored | All floor area that is not parking counts. The split is the fewest whole spaces that are enough. Where no exact split exists, 1 spare space is provided and stated on the parking row (ruling A). The ruling-4 test asserts that provided is at least required and at most required + 1 | fc88daa, 94a3416, 16dc8c8 |
| S9 | The 4 m road-through tolerance lets a road centreline lie inside the plot | A centreline up to 4 m inside passed silently as "alongside" | Up to 4 m inside counts as a road alongside, but the height check needs review: "the map shows a road just inside your boundary; check the boundary". Beyond 4 m it blocks | 118e244, e66bf70 |
| S10 | Soi 39: Design A is larger than the quoted "allowed space" | Allowed space 6,256 m2 (sampled estimate), A 6,258 m2 | Allowed space is a real search: 6,258 m2, equal to A. The PRESETS row is corrected by hand | 14b9dfc, a6f14c8 |
| S12 | Case C-area's design does not add up; measureBlock mixes regimes | A large block was measured partly as small | measureBlock measures a stated block in its stated class. The C-area case is redone by hand on a 50 x 70 plot. It fails R-33-road only; planted ground is 679 against 201 | d9ab7c8, e20fe7b |
| S13 | B "differs from A" on half a square metre of planted ground | 0.5 m2 counted as "10% more" | Measured against the larger of A's planted ground and what A must plant | b65e9ba |
| S14 | A top plate exactly 10.0 m wide fails the 10 x 10 m roof deck | 10.000 m measured as 9.99… m: fail | The required side is returned exactly when it fits to 1 µm, and the deck centres use the same tolerance. Comparison audit below | 1935f5c |
| S15 | 1 mm snapping inflates the plot area; FAR exceeded by up to 0.4 m2 | FAR on the snapped area | FAR and the plot-share rules use the plot area as drawn | 4e1c0e1 |
| Case E | Planted ground had no real margin | | Plate 28 x 40, 11,440 m2: planted 320 against 228.8. Fails R-33-roof only | 672074a |
| (1) | Three tests had got easier | Phrase-based or injected | Restored to assert on values and statuses. Each was shown failing against its defect (docs/review-fixes/restored-tests-red.txt) | 8108381, c7ad83d, 06815ef |

## S2: what a new plot resets

A new plot is one that is drawn, cleared, or loaded as an example.

- **Resets:** road width, front side, use (back to condo), flat size, floor height, overrun, rule switches, marked
  roads and their widths, "not a public road" answers, the road-through confirmation, the "road just inside" flag,
  the result and the example tab.
- **Kept:** the allowed-space display toggle and the replay counter. Neither is an input.
- **A drag of 1 m or less** keeps every answer. A side moved further loses the answers given for it.

## S14: every at-least / at-most comparison

- Most comparisons go through cmp with a tolerance of 1e-6, so an exact boundary value passes.
- The building-class lines ("under 23 m", "under 10,000 m2") are strict `<` on purpose: the law says "under".
- The one measured quantity that came out approximate was largestSquare. It now returns the required side exactly
  when it fits to 1 µm. The deck-with-core centres use the same 1e-6 slack.
- The rest use 1e-6 or 1e-9 tolerances.
- No other comparison has the boundary fault.

## Hand reasoning: single road (30 x 56.8 m plot, 12 m road, condo)

The road's centreline is 6 m in front of the plot, so its far side is 12 m in front of the front boundary.

1. Plot area 30 x 56.8 = 1,704 m2. FAR 8 gives 13,632 m2.
2. The design is large (over 23 m), so it keeps 6 m from every boundary: x from 6 to 24 (18 m), and y up to
   56.8 - 6 = 50.8.
3. Height line: height at most 2 x the distance from the front face to the far side of the road. With n floors
   of 3 m and a 3 m overrun, height = 3n + 3, so the front face must be at least (3n + 3)/2 - 12 from the front
   boundary.
4. Floor area = n x 18 x (50.8 - ((3n + 3)/2 - 12)) = 18n x (61.3 - 1.5n).
   - n = 19: 11,218 m2.
   - **n = 20: 360 x 31.3 = 11,268 m2.**
   - n = 21: 11,264 m2.
   The best is 20 floors, front face at 19.5, 63 m tall.
5. The engine agrees. Design A has 20 floors, a plate 18 x 31.3 = 563.4 m2, 63.0 m height (limit 63.0) and
   11,268 m2. That is 83% of FAR.
6. What stops it being larger:
   - One more floor makes it 66 m, over the 63 m height line.
   - A larger plate, grown away from the road, crosses the 6 m clearance at the sides and rear.
   - FAR is 17% away.
7. The sentence: "limited by the 6 m a large building must keep from every boundary and the height line (at most
   twice the distance to the far side of the road): Design A, 11,268 m2, is the largest design that keeps to
   them." (superseded 4 Dec: largest design this search found) Binding "envelope"; allowed space 11,268 m2.

## Hand reasoning: two roads (40 x 60 m plot, 12 m road in front, 6 m road behind, condo)

The front road's far side is 12 m in front of the front boundary. The rear road (centre 3 m behind, 6 m wide)
has its far side 6 m behind the rear boundary.

1. Plot area 2,400 m2. FAR 8 gives 19,200 m2.
2. Large building, so 6 m from every boundary: x from 6 to 34 (28 m), and y from 6 to 54.
3. Height line from the front road, with the front face at the 6 m clearance: 2 x (6 + 12) = 36 m. 11 floors of
   3 m plus the 3 m overrun is exactly 36 m.
4. Height line from the rear road: 2 x (66 - y_rear) >= 36 gives y_rear <= 48. The rear face may be at most at
   48.
5. Planted ground:
   - Open-space requirement (OSR) = 4% of floor area. Planted ground must be at least half of it, so 2% of floor
     area.
   - Planted ground = open ground minus the fire-road ground the engine estimates around a large building.
   - A deeper plate gives more floor area but less open ground, so the plate stops where planted ground equals
     2% of floor area. That is at y = 47.59, before the height line's 48.
6. The engine agrees.
   - Plate 28 x 41.59 = 1,164.6 m2. 11 floors = 12,811 m2.
   - Open ground 2,400 - 1,164.6 = 1,235.4 m2. Fire-road ground is about 979 m2, so planted ground is 256.2 m2,
     against a requirement of 2% x 12,811 = 256.2 m2.
   - Height 36.0 against 36.0. The height check is "needs review": on a two-road plot, clauses 45 and 46 may allow
     more, and the tool computes conservatively.
7. What stops it being larger:
   - One more floor is 39 m, over the 36 m line, and needs more planted ground.
   - A larger plate reduces planted ground below the requirement and passes the rear height line.
   - FAR is 33% away.
8. Before the fix: binding "FAR", allowed space 35,616 m2. After: binding "envelope", allowed space 12,811 m2 = A.
   The sentence: "limited by the planted ground the open space must include and the height line …".

## Ruling commits that changed the reviewer's tests or the golden cases

- 118e244: S9 edge-input test (a road 3–4 m inside is "just-inside").
- 8108381, c7ad83d, 06815ef: the three restored tests.
- 16dc8c8: ruling-4 parking test (ruling A: at least required, at most + 1, spare stated).
- 5944b41: the PARK-BMA status line in rules.json and the builder's schema test.
- e20fe7b, 672074a: cases.json C-area and E. Diffs are in docs/review-fixes/.

956421c is the reviewer's own fix to its type error. It was merged unchanged.

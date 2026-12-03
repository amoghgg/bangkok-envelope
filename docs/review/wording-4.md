# Wording pass, checked on the live site (review 4)

Tested commit: 25735b4, live on https://assignment.amoghbajpai.com (read from `<meta name="build-commit">`).
Before: b35877e, read from source (`src/App.tsx` section `#method`, `src/ui/Result.tsx` AssumptionsNote).
How: docs/review/wording-probe.mjs. Each of the three examples was opened at 1366 x 768 with every
`<details>` open. Text is in wording-4/live-25735b4.json; screenshots are in wording-4/*.png.

## Nothing lost in the move: confirmed

Every figure that was in Method and limits on b35877e is still reachable on 25735b4:

| Figure on b35877e | Where it is now |
|---|---|
| 172 plots, 151 with a design, 132 within 0.01%, 16 more than 2% smaller, worst 24.1% (a lower bound) | Evidence fold, with its source (finer-search-ext-900000.jsonl) |
| Soi 35, 12 m: 19,409 m2 found, 25,375 m2 by a finer search | Evidence fold, with its source |
| Candidates set aside (floor plate, slenderness) | Evidence fold, "Source: this result" |
| This design: smallest plate, height x narrowest width | Evidence fold, "Source: this result" |
| Design assumptions | Shown |
| Teaching model, Modelled, Roads, Fire road, Not modelled | Shown, unchanged |

One item is new: the speed figures (D17), in the fold.

The shown summary, "on about one test plot in eight a larger legal design exists", agrees with the
folded figures. 19 of 151 plots did not match to within 0.01%, which is 12.6%, about 1 in 8.

## Findings

W1. **A visible sentence still claims a maximum.** The 3D toggle reads "Show the allowed space
(translucent blue): the most the rules allow for a building under 23 m and under 10,000 m2" (or "for a
high-rise or extra-large building"); see src/ui/Method.tsx:18-19. Method and limits, on the same page,
says the allowed space "can be well under what the rules allow, so treat it as a minimum too". The
toggle contradicts it. The "size class" wording is gone; the "most the rules allow" claim remains.

W2. **One quantity, two numbers on one page.** The headline rounds down; the check rows round to the
nearest.
- Soi 35, 12 m: the headline reads "FAR 8 allows at most 19,202 m2 of floor area. Design A reaches
  19,202 m2". The FAR row reads "19,203 <= 19,203 m2", and the EIA row reads "19,203 >= 4,000 m2".
  The exact values are 19,202.745 <= 19,202.802. A client reading "at most 19,202" next to a row of
  19,203 sees a breach that is not there.
- Soi 35, 8 m: the headline reads 9,998; the class and EIA rows read 9,999 (exact 9,998.946).
- Soi 39: the headline reads 6,258; the rows read 6,259.

The numbers are not wrong; it is a display slip. The check passes on the exact values.

W3. **Minor wording.** "With none of these rules the whole plot, 2,400 m2, could be built on, up to
136.0 m, the height the line reaches at the back of the plot." The 136 m is the height line itself, so
"none of these rules" does not hold: the height line still applies. Suggestion: "Without the setbacks and
open-space rules, the whole plot ... could be built on, up to 136.0 m, where the height line stands at
the back of the plot."

## The two flagged rows: fixed on 25735b4

- EIA: the row now reads "9,999 >= 4,000 m2" when the flag is raised (engine.ts row compare).
- Height line: the shape step, the map label and the row now tell one story. "The height line allows
  20.0 m at the setback line, 2.0 m back from the front boundary, and rises 2 m for every 1 m further
  back. The tightest point of this design, 21.0 m high, stands 2.5 m back, where the line allows 21.0 m."
  This agrees with my own working: 2 x (8 + 2.5) = 21.

## Other brief items as seen

- Headline: ends at the finding ("Design A reaches 9,998 m2"). "Most floor area found" is on the Design A card.
- "Side and rear distance": renamed. "Regime" and "size class" do not appear in the visible text.
- OpenStreetMap note: next to the roads input and in Method and limits; not under the design cards.
  The third occurrence is the map attribution.
- Unchanged and present: "assumed for this example, not surveyed", "N items need a person to confirm",
  "a teaching model ... not a permit check", the not-modelled list.

## Still open on 25735b4 and on night-work 2c5aafd

L1 and L2 (docs/review/limit-sentence-4.md) are unchanged. limit-sentence-4.test.ts fails both on
2c5aafd. fourth-pass.test.ts (13/13) and off-switch.test.ts (6/6) pass on 2c5aafd.

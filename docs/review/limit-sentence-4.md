# Limit sentence: two findings from the random-plot run (review 4)

Tested commit: night-work b35877e (live on production since 03:03, 4 Dec).
Run: `SEED=60606 N=300 M=50` with sweep-limits-4.test.ts, output in limits-4-b35877e.txt.
Red tests: src/engine/__tests__/adversarial/limit-sentence-4.test.ts (both fail on b35877e).

## L1. The road setback is printed as "a NaN m road" (wrong text on the site)

The limit key for R-55-cl41 is `road-setback`. Three places treat any key that starts with `road-` as a
road widening (`road-10`, `road-18`, `road-12`):

- display.ts:156 builds the clause for it as a road widening and reads the width from `key.slice(5)`,
  which is "setback". The site shows: "its 6 m road (on a road under 10 m a building must stay under 23 m
  and under 10,000 m2; a NaN m road would allow 1% more)". On a 6 m road it then names "its 6 m road" twice.
- engine.ts:1104 leaves the road setback out of the candidates for the "together" pair.
- engine.ts:1096 drops `class` from the sentence whenever `road-setback` is named, even when no road
  widening is named.

How often: 12 of 300 random plots name the road setback. 11 of the stored sentences read "a NaN m road".
The plain rectangles 16 x 67, 20 x 80, 54 x 24 and 17 x 60 on a 6 m road all show it (test L1).

The numbers are right. The engine's gain for the road setback (for example 1.3%, 3.7% and 5.3%) agrees
with my own relaxation of R-55-cl41. Only the wording is wrong.

## L2. The "together" fallback names rules that have no effect, including the office rule on a condo plot

When no rule grows Design A by more than 1% alone, and no pair does either, engine.ts:1110 names
`effects.slice(0, 2)`: the first two effects, whatever their gain. On random plots 26, 45 and 206
(condo), every effect is 0.00% or negative. The sentence still says "The two with the largest effect
are ... and the office rule (an office over 10,000 m2 needs a 12 m road or a station within 500 m, and
this plot has neither)". Plot 45 says "an 18 m road would allow 0% more".

On a condo plot the office rule does not apply. On these plots nothing found by relaxation limits
Design A, so naming two rules as "the largest effect" tells the client something that is not true.

How often: 14 of 300 plots are "together". 10 of those name `use`, and 3 of the 10 are condo. The other
7 are office plots, and I have not checked whether the office rule's gain is 0 on each of them.

## Not findings: my own harness

Two kinds of row in the first run were mine, not the engine's:

- All 50 DISAGREE rows.
- The NAMED-NO-GROWTH rows for the road setback.

My sweep had the same prefix mistake. It treated `road-setback` as a road of width NaN, so every design
came out at 0 m2. The fix is `/^road-\d/` in sweep-limits-4.test.ts and fourth-pass.test.ts.
fourth-pass.test.ts still passes 13/13 on b35877e. The mistake could only have hidden a left-out road
widening there, never produced a false failure. The sweep is being run again with the fix.

# Review 4: what was fixed

The reviewer's findings are in docs/review/limit-test-4.md (branch review-findings-4, ea41102, merged into
night-work). The banner stays on.

| # | Finding | Before | After |
|---|---|---|---|
| V5 | Switching the height line (R-55-cl44) off did not remove the fronting road's height line | The search placed the front face by the fronting road's line whatever the switch said; only the other roads' lines were switched. So the line's gain read 0% where it binds, and the sentence left it out | The front face follows the line only while R-55-cl44 is on (engine.ts search `faceFor`); the first allowed-space estimate is gated the same way. The reviewer's fourth-pass.test.ts, red before (docs/review-fixes/v5-red.txt), passes |
| limit.test.ts | It restates the code | Cited as evidence for the limit sentence | Kept, but no longer evidence: TRACEABILITY points at fourth-pass.test.ts and the new rule-off audit |

## Every rule's off state (the audit)

src/engine/__tests__/rule-off-audit.test.ts, 30 tests, on three plots (30 x 56.8 m on a 12 m road; 40 x 42.6 m
on an 8 m road; 40 x 60 m office on a 10 m road, station 1,100 m):

- **All 23 rules in rules.json:** switched off, each one's check row reads "off" on every design offered and
  on the best rejected design. It never reads pass, fail or manual.
- **The height line off** lets the 30 x 56.8 m plot grow by more than 1% (the user's switch, not the engine's
  relaxation).
- **The rules that shape the space** (road setback R-55-cl41, boundary clearances R-33-cl4, R-SMALL-SIDE and
  BMA-55, the class line R-33-road): switched off, none makes Design A smaller on the three plots.

Where each off state is honoured in the code:

- **Footprint:** the setback and clearances (R-55-cl41, BMA-55, R-SMALL-SIDE, R-33-cl4) and the regimes
  offered (R-33-road) are set in analyse() from the switches. The search and the allowed-space search both use
  that footprint.
- **Height line:** R-55-cl44 now gates the front face in the search, the per-floor clip in the first
  allowed-space estimate, and the blue space (envelopeMesh, already gated).
- **Open ground and planted ground:** Z10-OSR, R-55-cl33, BMA-52-1, R-33-cl6, Z10-PLANTED and R-33-cl3 are
  gated in openRequired and fireRoadArea, which the search's fit test and the checks use.
- **Caps:** Z10-FAR, Z10-USE-OFFICE and the R-33-road area line are gated in the search's ceilings.
- **Checks:** selectRules moves an off rule into the "off" rows.

## On the live site: does Design A move if the height line is switched off?

No. On the live site the only rule switches are the four ticks under "How the rules shape this site". They run
a display-only compute for the blue space and hide the designs while any is off (Group A3), so no Design A is
shown with a rule off. What V5 changed on the site is the limit sentence: where the fronting road's height line
binds, it is now named.

## Golden cases and presets, before and after

Full output: docs/review-fixes/v5-before.txt and v5-after.txt. With all rules on:

- **Design A, the allowed space and the binding are unchanged for every golden case and preset.**
- **Golden D-station:** now also names the height line: "…limited by the distances the building must keep from
  the boundaries, the height line (at most twice the distance to the far side of the road), the office rule … and
  the planted ground…". Each of the four relaxed alone grows A by 5.3%.
- **Golden A and E, and Soi 39:** the height line now appears among the effects, at 0.0% and 0.1%. Not named.
- **Everything else:** the named rules and the sentence are unchanged.

V5 does not explain the allowed-space jump (19,404 to 25,368 m2) reported at gate f. That jump is on the
search-fix branch with every rule on, where the allowed space is a second search with FAR and the use rule off,
and the new podium heights find more. V5 only acts when the height line is switched off.

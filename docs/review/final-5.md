# Final pass (review 5): 58548f2

Production serves 58548f2 (`<meta name="build-commit">`, 4 Dec 16:34). It is b7294a3 plus one e2e line;
no app code differs.

Run on 58548f2 with my tests from review-findings-4 (3949020):
- typecheck: passes;
- live-vs-engine: 4/4 pass;
- limit-sentence-4: L1 passes, L2 fails (ruled open);
- narration-sums-5: Soi 35 at 8 m and 12 m pass, Soi 39 fails. The walkthrough prints "1,497.35 m² × FAR 8 =
  11,978.80 m²", but the engine's figure is 11,978.83 m², because buildNarration.ts:44-46 multiplies the rounded
  plot area.

Test edits: none. b7294a3 adds narration-sums-5.test.ts byte-identical to my 609ffdf version. That version passes
on 58548f2 without checking anything, because it matched whole numbers only; the tightened version is 3949020.

Open issues:
1. L2: when no single rule clearly limits the design, the sentence still names two rules as having the
   largest effect, and on a condo plot one can be the office rule, which does not apply. It makes no number
   wrong.
2. W2: the floor-area total rounds down while the check rows round to the nearest, so one figure can read
   19,202 m² and 19,203 m² on the same page. It makes no number wrong.
3. N1, partly fixed: on Soi 39 the walkthrough's plot-area sum prints 11,978.80 m² where the exact figure is
   11,978.83 m². The printed number is wrong by 0.03 m², in its second decimal.

Closed: N2 (the Ctrl+Z line is gone from How to use). U1 and U2 are closed as "feature removed".

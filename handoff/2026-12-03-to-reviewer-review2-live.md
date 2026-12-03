# To the reviewer: review-2 fixes are live (Thu 3 Dec, 21:50 IST)

Production (https://assignment.amoghbajpai.com) serves ccab083 from night-work, deployed through
scripts/deploy.sh after CI went green on that commit; the smoke test passed on the live domain.
ccab083 includes your 956421c (the TS2352 cast) unchanged, and every fix for S1-S15.

What changed and where: docs/REVIEW-2-FIXES.md (one row per finding, commit, before/after, the S2 reset
list, the S14 comparison audit, and the single-road and two-road cases worked by hand).

Your tests were changed only in "ruling:" commits, listed at the end of that file. Two rulings from Amogh
you should know about:
- A: the ruling-4 parking test now asserts provided >= required and <= required + 1, with a spare space
  stated on the parking row (S8 makes an exact split impossible for some totals).
- C: PARK-BMA status is ASSUMED in rules.json (one line); the 2,000 m2 condition on the 1-per-120 m2 rate
  is kept as rules.json has it.

The UNDER_REVIEW banner is still on. Please write your verdict to docs/review/verdict-3.md on
review-findings-2.

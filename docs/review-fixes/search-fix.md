# Search fix (ruling 4 Dec)

Branch `search-fix-v34` (my commits on origin/night-work 5e7e8a7, V3/V4; to be re-cut as `search-fix`
when Part 1 lands). Earlier work on `search-fix-wip` (from a829346).

## Changes (as ruled)

1. Every podium height below the building height (`podiumFloors: 'all'`, was 2 to 6).
2. A plate that fails only the area rules (Z10-OSR, Z10-PLANTED, R-33-cl6, R-55-cl33, BMA-52-1, or is
   pushed into the extra-large class by its area alone), larger than the best legal design, is solved for
   the plate that just fits: the depth or width scale between it and the next smaller step that meets the
   area rules is bisected on the area rules (7 steps); every point is measured and checked exactly. The
   three largest such plates, along each of their scales (block: depth, width; two-tier: depth, upper width).
3. Never worse, by construction: the old search's own candidates are evaluated exactly as before (same
   pruning, same order), then the pruning runs again over the whole list. Without this the new podium
   candidates pushed old candidates out of the pruned set: Soi 35 8 m's B and golden A/E's shape moved.
4. Ties (ruling 4 Dec; DESIGN ASSUMPTION, NOT LAW; `TIE_PREFERENCE`): within 1 m2 of the most floor area,
   a single block before a design with a set-back top, then the lower building.
5. Display: a two-tier design reads "14 floors, then 2 floors set back" (card and goal line).

The old search is kept as `LEGACY_RESOLUTION` (old pruning, old tie order) so old and new run in one
process; on all plots compared, its Design A equals the old code's (reference runs) exactly.

Raw files beside this one: search-fix-*.jsonl (old vs new per plot), finer-search-ext-*.jsonl.

## Gate results (write-up, 4 Dec ~01:50; search-fix frozen by ruling)

Runs used: (1) comparison on search-fix-wip 791d348 (before V3/V4 and before f06f635): golden, presets, N1,
seeds 900000-900199; raw: search-fix-golden.jsonl, search-fix-presets.jsonl, search-fix-n1.jsonl,
search-fix-p900-791d348.jsonl. (2) Reference: the old code's Design A and the extended finer search
(finer-search-ext-*.jsonl). (3) A comparison of the current head (f06f635 included) is running:
p900, sweep, p901, golden, presets, N1, tie400; figures below are updated from it when it lands.

### a. Never worse (as ruled: no more than 1 m2 smaller, every check passing)
- Seeds 900000-900199 (run 1): new A below old A on 13 plots, by at most 0.735 m2 (900067), every one a
  tie the tie preference settles for a single block; no plot loses more. New A with a failing check: 0.
  The old search as kept (LEGACY_RESOLUTION) gives exactly the old code's Design A on all plots compared.
- Golden cases: A, C-area, D-no-station, E identical; B and C-height 9,998.949 -> 9,998.943 m2 (same 6
  floors, 21 m; one plate on all floors instead of a different top floor: the tie preference);
  D-station 18,228.00 -> 19,199.94 (accepted; docs/HAND-CHECK.md). No failing check on any.
- Presets: every Design A and B identical (search-fix-presets.jsonl).
- cases.json: not edited; golden.test.ts passes (it checks fixed designs, not Design A).
- Displayed text (golden cases and presets, old vs new): opt-in test src/ui/__tests__/search-fix-display.test.ts;
  NOT YET RUN. Differences to look for: the "Candidates set aside" counts (more candidates are evaluated)
  and golden B / C-height check rows (a slightly different plate).
- Sweep (seed 9191, 300 plots): pending (run 3).

### c. N1 (verdict-3 note N1), old / new / extended finer search, Design A m2
| plot | old | new | finer | named rules off, old -> new |
|---|---|---|---|---|
| 30.4 x 38.5 trapezoid, 9.99 m road | 4,153.1 | 4,153.1 | 4,153.1 (block 6F) | 4,015 (-3.3%) -> 4,300 (+3.5%) |
| 52.0 x 21.4 trapezoid, 12 m road | 3,883.2 | 3,883.2 | 3,883.2 (two-tier 1F + 5F) | 3,641 (-6.2%) -> 4,085 (+5.2%) |
| 36.2 x 22.3 trapezoid, 10 m road | 2,669.6 | 2,669.6 | 2,669.6 (block 6F) | 2,571 (-3.7%) -> 2,964 (+11.0%) |

Design A was already the best in the finer family on all three. With the new search, switching the named
rules off now makes A larger, as the sentence claims (the old search lost designs when rules changed).

### e. Existing proofs
Not run yet on the frozen head (shared machine; the full suite takes ~25 min alone, the 15,000-plot property
run longer). After the rebase: full suite, PROPERTY_N=5000 at bases 100000/200000/300000, threshold tests,
mutation proofs, v3v4-limit-by-test, limit, sentences.

### f. Golden cases and presets
See a. Soi 35 8 m: nothing changes (A, B, sentence, allowed space). Soi 35 12 m: A and B identical; named
limit and sentence identical; only the relaxed searches' own floor areas and the allowed space (19,409 ->
25,375, not displayed) move.

### g. Design B
Seeds 900000-900199 (run 1): B gained on 0 plots, lost on 0. 901000-901199 pending.

### h. Display
A two-tier design reads "14 floors, then 2 floors set back" on the card and in its goal line; no internal
names (src/ui/__tests__/two-tier-words.test.ts). The tie preference is stated in Method and limits.

### b, d
b (relaxed by ruling: worst gap and count over 2% lower than night-work's, on both seed sets): run 1 on
900000-900199 (117 plots with reference so far): >2% 12 -> 4, worst 14.7% -> 8.7%. f06f635 closes two of
the four (900039, 900042); 900061 (8.7%) and 900021 (2.6%) remain. 901000-901199 pending.
d: frozen until the night-work speed-up; loaded measurements in the STOP report (p95 about 4x).

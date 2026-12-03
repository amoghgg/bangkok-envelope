# Search fix (ruling 4 Dec): OUT of this submission, future work

User ruling (4 Dec, ~02:25): search-fix is not in this submission. It closes most of the gap to the true
maximum, but makes the slow plots 2-5x slower (gate d), which night-work cannot absorb tonight. Branch
`search-fix-v34` (my commits on origin/night-work 5e7e8a7, V3/V4), not pushed. Earlier work on
`search-fix-wip` (from a829346). The runs were stopped at the ruling; the figures below are what was
measured, with the plot counts they cover.

## Summary of measured numbers
- Gap to the extended finer search, seeds 900000-900199 (172 plots with the reference finished, 151 with a
  design): plots over 2%: 16 old -> 3 new; worst 24.06% (900143) -> 12.24% (900099); mean 1.18% -> 0.16%;
  within 0.01%: 132 -> 146.
- Never worse: 0 failing checks on the new A; 13 of 200 plots lose 0.0004-0.735 m2 to the tie preference
  (allowed, ruling); none loses more. Seed-9191 sweep, first 111 plots: 8 lose under 0.29 m2 (tie), 22
  gain over 1 m2, 0 failing checks.
- Speed (loaded machine, old and new interleaved per plot, main result): seeds 900000-900199: median
  101 -> 143 ms, p95 8.0 -> 20.9 s, worst 25.6 -> 107.7 s (900017); plots over 5 s 13 -> 28. Presets
  (loaded): Soi 35 12 m result 0.51 -> 1.03 s, limit 3.2 -> 7.3 s; Soi 39 limit 0.8 -> 4.3 s.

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

## Gate results (final, as measured when the runs were stopped, 4 Dec ~02:25)

Runs: (1) search-fix-wip 791d348 (before V3/V4 and f06f635): golden, presets, N1, seeds 900000-900199
(search-fix-golden.jsonl, search-fix-presets.jsonl, search-fix-n1.jsonl, search-fix-p900-791d348.jsonl).
(2) Head of this branch (f06f635 included): seeds 900000-900199, all 200 (search-fix-p900-head.jsonl);
the seed-9191 sweep, first 111 of 300 (search-fix-sweep-head-partial.jsonl). (3) Reference, the old code
and the extended finer search: 900000-900199, 172 of 200 finished (finer-search-ext-900000.jsonl);
901000-901199, 35 finished, never analysed (finer-search-ext-901000-partial.jsonl). Seeds 901000-901199
were not compared old vs new: that run was queued behind the sweep when the ruling stopped everything.
Timings were taken on a loaded machine (5-6 of my runs plus others), old and new interleaved on each
plot in one process, so the ratio is fair and the absolute figures are high; the quiet-window timing was
never done (frozen by ruling). One plot of run (2) was paused by a quiet window mid-run and is excluded
from its timing.

### a. Never worse (as ruled: Design A no more than 1 m2 smaller, every check passing)
- Seeds 900000-900199 (head): new A below old A on 13 plots, by 0.0004 to 0.735 m2 (worst 900067,
  9,990.82 -> 9,990.09), each a near-tie the tie preference settles for a single block. No plot loses
  1 m2 or more. New A with a failing check: 0 of 200. LEGACY_RESOLUTION reproduces the old code's
  Design A exactly on all 172 plots with a reference.
- Sweep (seed 9191), first 111 plots (head): 8 lose 0.0009 to 0.29 m2 (tie preference); 22 gain more
  than 1 m2; failing checks on new A: 0.
- Golden cases (run 1): A, C-area, D-no-station, E identical; B and C-height 9,998.949 -> 9,998.943 m2
  (6 floors, 21 m either way: a single plate instead of a different top floor; the tie preference);
  D-station 18,228.00 -> 19,199.94 (accepted; docs/HAND-CHECK.md). No failing check on any.
- Presets (run 1, and the V3/V4 head for Soi 35 12 m): every Design A and B identical.
- cases.json: not edited.
- Displayed text unchanged (golden cases, presets): test written (src/ui/__tests__/search-fix-display.test.ts),
  NOT RUN. Likely differences: "Candidates set aside" counts (more candidates evaluated); golden B /
  C-height check rows (a slightly different plate).

### b. Gap to the extended finer search (any podium height, plate steps 0.02; exact by branch and bound)
Seeds 900000-900199, the 172 plots whose reference finished (151 with a design), head:

| | plots | with design | within 0.01% | over 1% | over 2% | worst | mean |
|---|---|---|---|---|---|---|---|
| old A | 172 | 151 | 132 | 16 | 16 | 24.06% (900143) | 1.18% |
| new A | 172 | 151 | 146 | 3 | 3 | 12.24% (900099) | 0.16% |

The three over 2%: 900099 (12.24%, finer: block 18F w0.98), 900061 (8.67%, block 16F w1 d0.86),
900021 (2.60%, block 18F w0.96): straight blocks between the width / depth steps whose step above does
not fail an area rule (or is never among the plates checked), so the refine does not reach them.
The branch-and-bound check: the largest exact/estimate ratio seen is 1.16, above 1/0.92, on 900082 and
900069, both at the 30,000 m2 cap, where the best cannot exceed the cap; elsewhere it stayed under 1.087.
Seeds 901000-901199: not measured (see Runs).

### c. N1 (verdict-3 note N1), Design A m2: old / new / extended finer search
| plot | old | new | finer | named rules off, old -> new |
|---|---|---|---|---|
| 30.4 x 38.5 trapezoid, 9.99 m road | 4,153.1 | 4,153.1 | 4,153.1 (block 6F) | 4,015 (-3.3%) -> 4,300 (+3.5%) |
| 52.0 x 21.4 trapezoid, 12 m road | 3,883.2 | 3,883.2 | 3,883.2 (two-tier 1F + 5F) | 3,641 (-6.2%) -> 4,085 (+5.2%) |
| 36.2 x 22.3 trapezoid, 10 m road | 2,669.6 | 2,669.6 | 2,669.6 (block 6F) | 2,571 (-3.7%) -> 2,964 (+11.0%) |

A was already the best in the finer family on all three; with the new search, switching the named rules
off makes A larger, as the sentence claims.

### d. Speed (loaded machine; old vs new interleaved per plot)
Main result (computeLocal), seeds 900000-900199:

| run | plots | median | p95 | worst | over 1 s | over 5 s |
|---|---|---|---|---|---|---|
| (1) 791d348, old -> new | 200 | 120 -> 141 ms | 7.9 -> 27.0 s | 33.5 -> 81.4 s (900017) | 42 -> 75 | 17 -> 32 |
| (2) head, old -> new | 199 | 101 -> 143 ms | 8.0 -> 20.9 s | 25.6 -> 107.7 s (900017) | 41 -> 68 | 13 -> 28 |

Per plot the new search is 1.4x slower at the median and 2-5.5x on the slow plots (900061 6.9 -> 41.8 s,
900172 14.9 -> 36.1 s, 900127 8.6 -> 29.8 s). Presets on the V3/V4 head before f06f635 (loaded), result
then limit (computeLimit): Soi 35 8 m 0.15 + 0.91 s -> 0.07 + 1.69 s; Soi 35 12 m 0.51 + 3.15 s -> 1.03 + 7.26 s;
Soi 39 0.05 + 0.81 s -> 0.06 + 4.31 s; 6 m lot ~0 either way. For scale, night-work in the quiet window
(the lead's run, property seeds 1-500): median 36 ms, p95 2.2 s, 10 plots over 5 s, worst 24.1 s (seed 341).
Why: about 50 ms per exactly-checked candidate on large plots; the new search checks 1.5-2x as many (the
old pruned set, kept for never-worse, plus the pruned set over the longer list, plus up to ~40 bisection
steps), and every search runs again for the allowed space and for each V3/V4 relaxation.
The limit sentence already arrives after the result without a stale sentence (the result comes with
limitPending and "Working out which rules limit this plot…"; the limit is merged only when its requestId
matches). But the worker is single-threaded: a slow limit delays the next result.

### e. Existing proofs
Not run on this branch (frozen, then out). Ran: the new tests (search-fix, tie-preference, two-tier-words,
pick, search, c10) pass; typecheck clean.

### f. Golden cases and presets
See a. Soi 35 8 m: nothing changes (A, B, sentence, allowed space). Soi 35 12 m: A and B identical; the
named limit and sentence identical; only the relaxed searches' own floor areas and the allowed space
(19,409 -> 25,375; not displayed in the panel) move. D-station's new sentence: "This plot is limited by
its floor area ratio: FAR 8 allows at most 19,200 m2 of floor area; Design A has 19,199 m2." (old: the
boundary distances, the office rule and the planted ground).

### g. Design B
Seeds 900000-900199 (head): B gained on 1 plot (900048), lost on 0. Sweep, first 111: gained 1, lost 2.
Presets and golden cases: unchanged.

### h. Display
A two-tier design reads "14 floors, then 2 floors set back" on the card and in its goal line; no internal
names (src/ui/__tests__/two-tier-words.test.ts). The tie preference is stated in Method and limits.

### The allowed space (byEnvelope)
It is the largest design the search finds with FAR and the office rule switched off (never below A). It
moved (19,404 -> 25,368 on golden A) because the new search finds larger designs under those relaxed
rules, not because Design A's shape changed; it depends on the search, not on which design won. Not a bug.

### Commits
f06f635 (refine on the area rules, incl. a full step that crosses 10,000 m2 by a hair) is its own commit
on this branch and can be dropped alone.

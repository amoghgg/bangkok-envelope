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

## Gate results

See the report sections appended below as the runs finish.

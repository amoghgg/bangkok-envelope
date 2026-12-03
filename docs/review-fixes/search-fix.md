# Search fix (ruling 4 Dec): STOPPED at gate f

Branch `search-fix-wip` (from origin/night-work a829346, which does not yet hold the V3/V4 commit;
`search-fix` not created yet). Changes, as ruled, and only these:

1. Every podium height below the building height (`podiumFloors: 'all'`, was 2 to 6).
2. A plate larger than the best legal design that fails only open-ground / area rules (Z10-OSR,
   Z10-PLANTED, R-33-cl6, R-55-cl33, BMA-52-1), while the next smaller step of the same plate passes,
   is solved for the plate that just fits: the depth or width scale between the two steps is bisected
   (7 steps, every point measured and checked exactly). Three largest such plates, each scale.

The old search stays available as `LEGACY_RESOLUTION` so old and new run in one process.
Failing tests first: `src/engine/__tests__/search-fix.test.ts` (red: `search-fix-red.txt`), now green.

## STOP: a golden case's Design A changes (gate f)

Raw: `search-fix-golden.jsonl`, `search-fix-presets.jsonl`, `search-fix-stop-f.txt` (each case with the
old search, change 1 alone, change 2 alone, both).

| case | old A | new A | why |
|---|---|---|---|
| D-station (40 x 60, 10 m road, office, station 400 m) | 18,228.00 m2: 21 floors x 868.0, 66 m, block | **19,199.94 m2**: 17 floors x 1,071.3 + 1 floor x 987.3 set back, 57 m (reaches FAR 19,200) | change 1 (a 17-floor podium; old cap 6). Change 2 alone leaves it at 18,228. Every check: no fail; the same manual rows as old A |

Same floor area, different Design A (change 1; the tie rule picks the lower building):
- golden A and E (40 x 60, 12 m, condo): 19,199.94 either way; old 20 floors x 960 (63 m), new 17 + 1 set back (57 m).
  Named limit changes Z10-FAR+R-33-cl4+R-55-cl44 -> Z10-FAR+Z10-PLANTED+R-55-cl44; allowed space 19,404 -> 25,368.
- golden D-no-station: 9,999.94 either way; old 9 x 1,111.1, new 8 x 1,169.6 + 1 x 643.3. Allowed space 18,228 -> 24,276.
- golden B, C-height, C-area: unchanged.

Presets:
- **Soi 35, 8 m: changes.** A unchanged (9,998.95, same shape, same limit, same allowed space). **B changes**
  6,672.26 (6 x 1,112.0) -> 7,999.18 (6 x 1,333.2).
- **Soi 35, 12 m: changes.** A floor area unchanged (19,202.74) but A is now 17 floors + 1 set back, 57 m
  (was 20 floors, 63 m); limit Z10-FAR+R-33-cl4+R-55-cl44 -> Z10-FAR+Z10-PLANTED+R-55-cl44; allowed space
  19,409 -> 25,375. B unchanged.
- Soi 39: A unchanged; B 3,957.84 -> 4,934.28.
- 6 m lot: unchanged (no design).

Timing note (gate d, not complete): Soi 35 12 m main result (compute, incl. limit) old 496-693 ms, new
760-981 ms, measured while 5 reference runs used 5 of 10 cores. Close to the 1 s line.

## Not done (stopped)
Gates a, b, c, d, e, g, h; rebase onto night-work once V3/V4 lands. Reference runs (extended finer search,
old A baseline) for 900000-900199 and 901000-901199 were left running; see the report.

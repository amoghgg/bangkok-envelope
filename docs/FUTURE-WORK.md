# Future work

## A finer design search (branch search-fix-v34, head 6e24514; out of this submission, ruling 4 Dec)

**Why.** Design A is the largest design this search found, not a proven maximum. On 172 random test plots measured against an extended finer search (seeds 900000 to 900198), 151 had a design; 132 matched it to within 0.01%; 16 were more than 2% smaller; the worst was 24.1% smaller, and that figure is a lower bound (DECISIONS.md entry 33;
docs/review-fixes/finer-search-ext-900000.jsonl).

There are two causes:

- **Podium height.** Podiums are tried at 2 to 6 floors only.
- **Plate steps.** Plate widths and depths are tried in steps of 20 to 25%, so a plate that fails an area
  rule by a hair drops a whole step.

**What the branch changes.** Only what the search tries:

- every podium height below the building height;
- a bisection to the plate that just fits when an area rule fails by a small margin (f06f635 is its own
  commit, so it can be dropped);
- a declared design assumption for ties: within 1 m2, a single block wins over a set-back top, then the
  lower building.

No rule, threshold or design assumption changes. Write-up: docs/review-fixes/search-fix.md on the branch.

**Measured.** Old search vs new, against an extended finer search. The machine was loaded; old and new were
run one after the other on each plot.

| Measure | Old | New |
|---|---|---|
| Plots over 2% below the extended finer search (172 plots measured, 151 with a design) | 16 | 3 |
| Worst gap | 24.1% (900143) | 12.2% (900099) |
| Mean gap | 1.18% | 0.16% |
| Plots within 0.01% | 132 | 146 |
| Main result: median | 101 ms | 143 ms |
| Main result: 95th percentile | 8.0 s | 20.9 s |
| Main result: worst | 25.6 s | 107.7 s |
| Plots over 5 s | 13 | 28 |
| Soi 35, 12 m: result + limit sentence | 0.51 + 3.15 s | 1.03 + 7.26 s |
| Soi 39: result + limit sentence | 0.05 + 0.81 s | 0.06 + 4.31 s |

- **Design A never fails a check.** The tie rule shrinks A by under 1 m2 on 13 of 200 plots.
- **Golden cases.** A, C-area, D-no-station and E are identical. B and C-height move by -0.006 m2. D-station
  goes from 18,228 to 19,200 m2 (FAR), with cases.json unedited.
- **Presets.** All four keep their A and B.
- **N1.** The reviewer's three N1 plots: the old, new and finer searches agree. With the named rules switched
  off, A now grows where it shrank before.

**Why it is out.** Speed. The slow plots run 2 to 5.5 times slower, because each exact check costs up to 50 ms
and the search is repeated for the allowed space and for each rule relaxed for the limit sentence.

**What it needs.** The speed work on night-work, then a rebase onto it, then the gates again:

- byte-identical old results;
- speed within the targets;
- the fresh seed set 901000 to 901199, which was not measured.

## A clause tag on each All checks row (Amogh, 4 Dec, item 3 of the 14:45 list)

Each row in All checks shows its status, measured and required values; the clause appears only when the row is
opened. Wanted: the clause as a small tag on the row itself. Not started before the 14:45 push.

## The rounding change (WAITING 1; ruling 4 Dec: not today)

One formatter for every floor-area figure, so the headline and the check rows show the same number (the reviewer's
W2: 19,202 against 19,203 m² on Soi 35 at 12 m). Built and tested on branch `rounding`; it waits for the reviewer
to update `live-vs-engine.test.ts`, which pins the old round-down figures (docs/review-requests.md, request 2).

## L2: the limit sentence when nothing limits Design A by more than 1% (WAITING 3; ruling 4 Dec: not today)

When no rule alone, and no pair, grows Design A by more than 1%, `limitByRelaxation` falls back to the first two
effects, which can have no effect at all, and the sentence names them. Needs an engine change; the reviewer's
`limit-sentence-4.test.ts` (L2) is the test.

## Branch plain-words (built 4 Dec, not shipped)

For a reader who has never heard of setbacks or FAR: a key on the 3D view; the limit sentence in the result caption
and under the verdict (with a plain line when no rule clearly limits the design); the name "Buildable Bangkok"; the
drawing guide every time drawing starts; the opening globe large in the lower half; plain row names, each i panel
opening with what the row means; the N1 fix (walkthrough sum from the exact area, "1,497.354 m² × FAR 8 =
11,978.83 m²"). Left out at the 17:10 cut-off because one browser check fails on the branch and not on 58548f2:
e2e/result.mjs "a press on the map stops the orbit". The cause is not found (not the limit-caption refresh, not the
map key). Also: a textured "buildings forming" opening animation.

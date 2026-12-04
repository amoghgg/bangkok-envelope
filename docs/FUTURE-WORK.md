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

## Left out of the final build 3f4c4af (4 Dec)

The gaps listed for dba906d at 19:15 are fixed in 3f4c4af: a crossing plot is refused with the reason; the road width
and the flat size have a range and a sentence under the field; with a rule switched off the card says only that; the
Details panel is solid with small status icons at every width; checks with an i animation replay it on hover; the
wording items are done. Still to do:

- Compare: Design A and Design B side by side.
- A section-cut view through the building and the allowed space.
- A one-page PDF report (the sheet prints to one A4 page; there is no PDF file).
- The headline answer as the largest element on the result screen.
- Animations for the checks that have none (they show a one-line meaning).
- Hover previews in their own small map view (they replay on the main map).
- The JPG uses Georgia and Arial (web fonts do not load inside an image).
- The unused @fontsource packages are still in package.json (no longer loaded).
- Outside review (4 Dec, 21:55): items not yet taken, listed in docs/review-requests.md.
- The plan's dashed top-floor outline sits on
  the ground-floor edge when every floor is the same size.
- At 440 px wide the result card covers the toolbar.
- A textured "buildings forming" opening animation.

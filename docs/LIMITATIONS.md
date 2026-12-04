# Limitations

What the tool does not know, and how it tells the user. Each item names its source.
The tool is a teaching and screening model, not a compliance check (AI-MISSES 29).

## 1. Legal

| Limitation | What it means for a user | How the tool signals it |
|---|---|---|
| **The rules are one reader's reading.** Amogh read CP2556, MR 33, MR 55 and the zoning map in Thai (CHALLENGE.md). No Thai lawyer, architect or BMA officer has checked the reading. | Treat every figure as a first estimate to take to a licensed professional. | Each rule carries a trust chip: *checked against the Thai text*, *assumed*, or *needs review* (DESIGN.md). |
| **BMA 2544 ordinance read from a digitised text with OCR typos.** Medium confidence (research/regulations.md §8.11). | Bangkok-only rules (30% of the plot open, 2 m clear over 15 m, parking) may differ in detail from the Gazette. | These rows are marked medium / assumed in rules.json and in the panel. |
| **MR 68 (2020) not read.** It may exclude some rooftop structures from height under MR 55 ข้อ 44. A search on 3 Dec found no text (RULES.md). | If MR 68 excludes the lift overrun, some designs could be one floor taller than shown. | The overrun is a parameter (`overrunCounts`, `overrun` = 3 m) with a note naming MR 68 as open. |
| **Fire road (MR 33 ข้อ 3) read conservatively.** The tool models a 6 m ring round the ground floor and keeps planted ground off it. Whether the road-side setback may carry the fire road (`mayUseRoadSideSetback`) is not read by the engine. | Large designs may be shown with less planted ground, or smaller plates, than the law needs. | The R-33-cl3 row stays "needs review" (STATUS.md, known gaps). |
| **Corner and two-road plots: ข้อ 45 and 46 not modelled.** | The height limit is the lowest over every road, which may be lower than the law allows. | The height row reads "needs review: clauses 45 and 46 may allow more". |
| **Assumed readings.** Parking rate on non-parking floor area; the 2,000 m² parking line on total floor area; overrun over the whole top floor; station distance to the nearest platform (rules.json parameters with status `ASSUMED`). | A different reading changes parking, class or the office condition. | Rows that rest on an assumed reading say so; the panel's "Method and limits" lists them. |
| **Design assumptions are not law.** Lift core 50 m², minimum plate 400 m², slenderness 8, average flat at least 20 m², the A/B thresholds (rules.json, `DESIGN ASSUMPTION, NOT LAW`). | Designs the law allows may be left out; a pass may rest on the tool's choice. | "pass (assumes a 50 m² lift core)"; design cards count the candidates each assumption set aside. |
| **Special height-control areas, airports and the riverside not mapped** (research/regulations.md §4, §8.13). | Outside the demo area these could override everything. | The tool refuses plots outside the bundled ย.10 slice. |

## 2. Scope

| Limitation | What it means | How the tool signals it |
|---|---|---|
| **One zone (ย.10).** | Plots in other zones get no numbers. | "not assessed" with the zone named, for example Asok (พ.5). |
| **One area.** The bundled slice covers lat 13.715–13.755, lon 100.550–100.595 (data/SOURCES.md). | Plots outside it get no numbers. | A sentence saying the plot is outside the demo area. |
| **Plot shapes.** Sides of at least 10 cm, area at least 100 m², span up to 500 m (TRACEABILITY.md, tool limits). A footprint split by setbacks keeps the largest piece. A curved road must be drawn as several near-straight edges (entry 16 of DECISIONS.md). | Very large, tiny or curved-front plots are refused or simplified. | Each refusal has its own sentence (24 reasons, `src/ui/__tests__/dead-ends.test.ts`); a split footprint says so. |
| **No hotels.** | Hotels cannot be tested. | "Hotels are out of scope for this tool." |
| **No canals.** MR 55 ข้อ 42 waterway setbacks are not modelled (HLD.md §2). | A plot on Khlong Saen Saep would be shown without its waterway setback. | Not signalled: no source file mentions canals or ข้อ 42 (searched `src/`, 3 Dec). |

## 3. Data

| Limitation | What it means | How the tool signals it |
|---|---|---|
| **Plots are drawn by eye** on the map. There is no cadastre. | Area and frontage are as accurate as the drawing. | The plot area is shown; the user can edit corners. |
| **Road widths are typed or confirmed by the user.** OSM has almost no width data (research/regulations.md §7). | Every result depends on that number. A wrong width moves the class line. | The width field asks for the full right-of-way; the 3D view labels the width used. |
| **Road widths in the bundled examples are assumed** (8 m and 12 m on Soi 35, 8 m on Soi 39; PRESETS.md). They are not measured. | The examples illustrate the rules; they are not statements about those sois. | The example names include the width ("Soi 35, 8 m road"). |
| **Neighbours without a mapped height are drawn at an estimated height.** About 11% of OSM buildings in the area have a height (data/SOURCES.md: 1,858 of 16,827). The map draws each building at the tile's `render_height`, or 6 m where the tile has none (`src/map/MapView.tsx`). The bundled height file (`data/heights.json`, `src/data/heights.ts`, default 9 m) is not used by the map at 75a758d. | The surrounding skyline is indicative. It does not affect any rule. | Not yet labelled in the 3D view (STATUS.md, Pillar 2 not done). |
| **Zoning map is a third-party extraction with no licence** (data/SOURCES.md). Polygons may not line up with road reserves. | A plot near a zone edge may be put in the wrong zone. | A plot crossing a zone line is blocked with a sentence. |
| **Road lines come from map tiles.** Below zoom 15 small sois are missing. | A lane may be missed when zoomed out. | The height check needs review and says to zoom in. |

## 4. Model

| Limitation | What it means | How the tool signals it |
|---|---|---|
| **Floor area is indicative.** Floors are flat slices of the allowed space at 3.0 m floor-to-floor plus a 3 m overrun. No cores, walls or efficiency factor. | Sellable area will be lower. | The capacity sentence says the allowed space "could hold about" a figure (`src/engine/display.ts`). It does not state an efficiency factor. |
| **Parking is an estimate**: 28 m² per space including aisles (rules.json `parkingAreaPerSpace`, assumed), all inside the building. No layout. | The real parking area depends on the layout. | Parking rows show spaces required and provided, and the area. |
| **No basement.** | Parking that would go below ground is put above ground, which costs floor area. | The R-33-cl4 row says "the tool models no basement". |
| **One building per plot.** | Podium-and-tower or multi-building schemes are not explored. | Not signalled. |
| On a few long L-shaped plots the limit sentence can take up to about 13 s; the result itself does not wait for it. Source: docs/DECISIONS.md entry 36. | The designs can be used before the sentence arrives. | The headline says "Working out which rules limit this plot…" until it arrives. |

## 5. The unread rule key

rules.json rule `R-33-cl3` has a key `mayUseRoadSideSetback` that the engine does not
read. 18 of the 19 previously unread per-rule keys are now read (cc469fd); this is the
19th (STATUS.md, known gaps).

- **What it means:** whether the fire road may run inside the road-side setback is not
  used, so the fire road is always the full ring (DECISIONS.md entry 19).
- **How the tool signals it:** the R-33-cl3 row stays "needs review".

## 6. Known false positive

With the front on Soi 39, the tile check also flags edge 1 (rear). It has not been
confirmed that a mapped public road is there (STATUS.md, known gaps). It can only move a
result to "needs review", never to "pass".

## 7. An open flaky browser test

The browser smoke test (e2e/smoke.mjs) failed on CI run 47295184443, commit 5150bd1: its first attempt and its re-run
(attempt 2) both reported "no result: Design A never appeared in the panel" and an empty design layer. It passed on
the next commits' runs (47297287453, 47298313649, 47299796580) with no change to the code it exercises. Locally it
failed once in five runs under software WebGL with the CPU slowed 4×, and never at normal speed. The cause is not
found. The smoke test now prints the page's state when it fails, so the next failure says what the page showed.

## 8. The stuck-plot report: two triggers not tried

Amogh saw a closed plot on the map while the page said "No plot yet" (live 0d2b7f2; AI-MISSES 55). It was not
reproduced, and a guard now adopts or clears any such shape (e2e/routes.mjs). Two of his suggested triggers were
not tried: finishing a plot by double-click, and scroll-zooming far in while drawing.

## 9. Undo and redo after a drag (the reviewer's U1 and U2, open)

After a drag, Undo does not bring the plot back (it stays a few metres away), and Redo is not available after
Undo (verdict-4, browser-4.md on review-findings-4). Undo and redo are switched off in this version because of two open faults: the
buttons are hidden and Ctrl/Cmd+Z and Ctrl/Cmd+Y do nothing (`UNDO_KEYS` in src/ui/UndoRedo.tsx). Neither fault is
fixed; the reviewer decides when they close. Method and limits lists both among the open issues.

## 10. The final builds have no hosted CI run

GitHub Actions stopped starting jobs at 14:55 on 4 Dec (billing). The final builds, up to and including the final
build 0bea3c7, were verified by a full local run of the same tests on a clean checkout, logged in
docs/evidence/local-ci-<hash>.log (DECISIONS 38), not by GitHub's runners. None of them has a hosted CI run.

## 11. No independent browser review of the new interface

The new interface in the final build 0bea3c7 (the Details tabs and cards, Choose this design with its plan and
downloads, the New plot fade, the intro's captions on arrival and lit road, the error messages,
the satellite start, the glossary and the toolbar hints) was tested by hand and by browser tests; it has had no
independent browser review.

## 12. Reviewer findings still open (verdict-5)

L2 (the limit sentence when no rule clearly limits the design) and W2 (one floor-area figure rounded two ways).
Neither makes a number wrong. In 3f4c4af the page and the copied summary both leave the engine's limit sentence out in
the L2 case; whether L2 is still reachable anywhere is for the reviewer to rule (docs/review-requests.md). The one-formatter change for W2 is uncommitted in .claude/worktrees/rounding, written
against the earlier interface; it was not merged on 4 Dec. U1 and U2 are closed as "feature removed" only while
undo stays switched off (verdict-5).

## 13. Reviewer finding N1: closed (final-5; confirmed by the reviewer on dba906d)

The reviewer found that on the Soi 39 example the walkthrough printed the floor-area limit as 11,978.80 m² when the
exact figure is 11,978.83 m² (docs/review/final-5.md). The live build dba906d works the sum from the exact plot area
and prints "1,497.354 m² × FAR 8 = 11,978.83 m²", which passes the reviewer's test narration-sums-5 (3949020)
unedited. The reviewer confirmed it fixed on dba906d (4 Dec, 19:08 to 19:11: narration-sums-5 4 of 4, no test
edited). N1 is off the open-issues list in 3f4c4af; the banner counts 2 (L2, W2).

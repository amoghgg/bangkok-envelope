# Document conflicts and stale lines

For Amogh to rule on. Found during the documentation pass of 3 Dec 2026 on 75a758d.
Nothing below has been changed in the documents named: this pass writes only the new
documents, and does not pick between two existing ones. Line numbers are at 75a758d.

"Current" means what the code or the latest ruling says. Where the code is the
evidence, the file is named.

## 1. Figures that have changed

### Lift overrun 1.5 m (current: 3 m, rules.json `overrun`, e508d3c)

| Where | Line | Says | Note |
|---|---|---|---|
| docs/RULES.md | 92 | "cases.json at 3 m is on branch cases-overrun-3m awaiting approval" | The cases are approved and in night-work (scripts/state.sh: cases-overrun-3m "in night-work: yes"). |
| docs/REVIEW-FIXES.md | 114 | "GEOMETRY.md's hand-worked cases are computed at a 1.5 m overrun" | GEOMETRY.md was rewritten at 3 m in 3802f6e. |
| docs/NIGHT-REPORT.md | 29, 82 | "The overrun default is still 1.5 m"; scenarios "overrun 1.5 m" | Historical record; the morning addendum in the same file records the change. |
| docs/EDGE-CASES-COVERAGE.md | 15 | T-ov-on and T-ov-off at 1.5 m | Not stale: those two threshold cases state their own overrun. Listed so it is not mistaken for one. |

### Overpass (current: no live API; road lines from tiles)

No stale line found. Every mention (CHALLENGE.md 93–97, 126; AI-MISSES.md 38, 85, 111;
LLD.md 232; SUBAGENTS.md 166) either records the change or says Overpass is not used.
research/regulations.md §7 and data/SOURCES.md use Overpass for offline data
preparation, which is still true.

### Hotel (current: out of scope, `use-out-of-scope`, f6636a5)

| Where | Line | Says |
|---|---|---|
| docs/HLD.md | 11 | "three uses (condo, office, hotel)" |
| docs/HLD.md | 55 | "User picks the use (condo, office, hotel)" |
| docs/LLD.md | 38 | `type Use = 'condo' \| 'office' \| 'hotel'` (the code keeps the same type, `src/engine/types.ts:15`, and refuses hotel at run time; so the type is not wrong, but the doc gives no sign that hotel is refused) |
| docs/EDGE-CASES.md | 18 | "hotel needs a room count or MANUAL REVIEW" |
| DECISIONS.md D2 (old version, 75a758d) | 27 | "The user picks a USE (condo, office, hotel)". Replaced by the new DECISIONS.md entry 21. |

### Corner plots "not supported" (current: computed conservatively, "needs review: clauses 45 and 46 may allow more", 1edbc8f, 2c4a496)

| Where | Line | Says |
|---|---|---|
| docs/EDGE-CASES.md | 32 | "Corner plot, two fronting roads: Clauses 45 and 46 not implemented: block, do not guess" |
| docs/HLD.md | 14 | "Out for now: corner-plot special clauses" (still true of the clauses; the plots themselves are computed) |
| docs/HLD.md | 94 | "Unsupported plot type: Clear 'not supported yet' message, no numbers" |
| docs/LLD.md | 261 | error state `unsupported-corner-plot` (nothing produces it, findings M5) |
| docs/PROMPTS.md | 114 | "a blocked corner plot" |
| docs/AI-MISSES.md | 48 | "Corner and two-road plots not modelled. Still true" |
| docs/STATUS.md | 150 | Open question 2, "DECISIONS.md D6 still says not supported yet". Resolved in df4602d. |
| docs/EDGE-CASES-COVERAGE.md | 36 | Note "DECISIONS.md D6 still says 'not supported yet', which is stale". D6 was updated in df4602d, so this note is now itself stale. |
| research/regulations.md | 285 | "implement single-road and corner cases; mark other cases unsupported" (a research-time call) |

### 30 m road

No stale line found in any document. The stale "30 m" was a code comment in
`src/engine/types.ts` (office road), corrected to 12 m in df4602d. The "ROW ≥30 m" rows
in research/regulations.md (lines 105, 107, 110, 120) are about other zones and are
correct.

### Test counts (current: 472 passed, 4 skipped, 71 files; run 3 Dec 2026 on 75a758d)

| Where | Line | Says | When it was true |
|---|---|---|---|
| docs/NIGHT-REPORT.md | 5, 539 | 186 passed, 1 skipped | night of 3 Dec |
| docs/review/findings.md | — | existing suite 193 pass, 1 skipped | at 29663d3 |
| docs/REVIEW-FIXES.md | 16 | 214 passed, 1 skipped; 332 passed, 2 skipped | at f535f9c / 2ba640d |
| docs/STATUS.md | 21 | 360 passed, 2 skipped | at about a9fa903 |

Each is a dated record, not an error. STATUS.md presents its count as the current state;
it is not.

## 2. Two documents that disagree

### Neighbour buildings without a height

| Source | Says |
|---|---|
| docs/STATUS.md (Pillar 2, not done) | "buildings without a mapped height are drawn at 6 m" |
| src/map/MapView.tsx:104 | `fill-extrusion-height: coalesce(render_height, 6)`: agrees with STATUS.md |
| src/data/heights.ts:39 | `DEFAULT_HEIGHT_M = 9` |
| docs/HLD.md §8, old DECISIONS.md D11, docs/PIPELINE.md 41 | a bundled height file is used for neighbours |

`src/data/heights.ts` and `data/heights.json` have no caller outside tests (searched
`src/`, 3 Dec). EDGE-CASES-COVERAGE.md also notes `heightFor()` has no caller outside
`src/data`. So the documents that say the bundled height file is used, and the 9 m
default, do not describe what the map draws. **Ruling needed:** wire the file in, or
correct HLD/PIPELINE.

### Share of OSM buildings with a height

| Source | Line | Figure |
|---|---|---|
| research/regulations.md | 255 | 11.5% have levels, 6.9% have a height (2,917 ways, small bbox) |
| docs/CHALLENGE.md | 85 | 11.5% levels, 6.9% heights |
| docs/AI-MISSES.md | 35, 47 | "about 11%" |
| docs/AI-MISSES.md | 136 (entry 34) | 10.9% levels, 1.5% height tag (wider bbox); 3 of 342 (0.9%) within 300 m of Soi 39 |
| data/SOURCES.md | — | 1,858 of 16,827 (11.0%) have a height from tags (height or levels) |
| docs/PIPELINE.md | 41 | "about 11%" |

These use different boxes and different definitions (levels, height tag, either).
AI-MISSES 34 says the research figures did not reproduce. The new docs cite
data/SOURCES.md only.

### What design A and B are

| Source | Line | Says |
|---|---|---|
| docs/HLD.md | 77 | "A = most floor area, B = most planted ground" |
| docs/GEOMETRY.md | 102 | A is the true maximum (first answered in 78e5e55, 3 Dec) (superseded 4 Dec by DECISIONS.md entry 33: the largest design this search found). Resolved 4 Dec: STATUS.md gives the current answer, this row the history. |
| Code and ruling | 83d3f42 | B is chosen only if it differs from A by 2+ floors, or 10%+ planted ground, or 10%+ plate |
| docs/STATUS.md | open question 1 | asks whether A should be the true maximum; first answered in 78e5e55 (3 Dec), superseded 4 Dec (DECISIONS.md entry 33). Resolved 4 Dec. |

### Engine speed

| Source | Line | Says |
|---|---|---|
| docs/HLD.md | 81 | "Engine round trip under 10 ms for a plot with up to 20 vertices" |
| docs/AI-MISSES.md | entry 41 | "now about 50 to 200 ms in Node" |

No later measurement of the round trip is in the repo.

### WebGL 2 missing

| Source | Line | Says |
|---|---|---|
| docs/HLD.md | 95 | "2D plan and section views only" |
| git log | fe23f28 | "WebGL 2 missing gets a sentence" (`src/ui/deadEnds.ts`, `webglNote`) |

### 3D pipeline

| Source | Line | Says | Code |
|---|---|---|---|
| docs/PIPELINE.md | 25 | "deck.gl SimpleMeshLayer through MapLibreOverlay" | `SolidPolygonLayer` via `@deck.gl/mapbox` (8377564, NIGHT-REPORT.md D) |
| docs/PIPELINE.md | 26 | "design floors: MapLibre fill-extrusion" | designs drawn in the deck.gl scene (ca7b700, `src/map/envelopeLayer.ts`) |
| docs/PIPELINE.md | 38 | "maplibre-gl-terradraw" | `terra-draw-maplibre-gl-adapter` (package.json) |
| docs/PIPELINE.md | 43, 46 | Turf.js; three.js fallback | neither is in package.json |
| docs/PIPELINE.md | 41 | heights from Overture, GHS-OBAT, hand entry | OSM only; Overture adds no height here (data/SOURCES.md) |

### Deploy source

| Source | Line | Says |
|---|---|---|
| docs/LIFECYCLE.md | 47 | "main deploys to the subdomain" |
| scripts/state.sh, 3 Dec | — | "production: 56ec086… from night-work"; main is a9afa2c |

### Station distance near Soi 39

| Source | Line | Says |
|---|---|---|
| docs/RULES.md | 18 | "Phrom Phong BTS is about 1.1 km from Soi 39" |
| docs/STATUS.md | browser checks | "nearest station 740 m" for the Soi 39 office case |

These may measure from different points (a Soi 39 point vs the drawn plot; a station node
vs the nearest platform, rules.json `stationDistanceTo`). Not resolved here.

### Review finding count

| Source | Says |
|---|---|
| docs/STATUS.md line 15 | "the 22 findings are fixed" |
| docs/review/findings.md | 16 rows in the findings table (P1 to P3 as one row) |

18 if P1, P2 and P3 are counted separately. How 22 was counted is not recorded.

### Estimated heights labelled

| Source | Line | Says |
|---|---|---|
| docs/DESIGN.md | 34, 106 | estimated neighbour heights are marked on the map and in the panel |
| docs/STATUS.md | Pillar 2 not done | "Estimated neighbour heights are not labelled" |

DESIGN.md is a design target; STATUS.md is the state. The README's "What is different"
does not claim this item.

## 3. Superseded documents that present themselves as current

| Where | Line | Says |
|---|---|---|
| README.md (root) | all | the Vite React template text |
| docs/README.md | 55 | "Nothing is built yet" |
| docs/REVIEW-FIXES.md | 7 | "Production serves b998677… None of the commits below is deployed" (a later section records the change) |
| docs/EDGE-CASES.md | 25 | "Plot outside the bundled zoning slice … Plot at Asok": Asok is inside the slice, zone พ.5, and gets "not assessed" (EDGE-CASES-COVERAGE.md) |

The root README and docs/README.md are replaced in this pass. The others are left as
they are and marked as records in docs/README.md.

## 4. Not a conflict, but worth knowing

- **BRIEF.md** is tracked in the repo and contains the applicant's email address. This
  pass may not edit it.
- **The GitHub repo is private.** Its link returns 404 to anyone not signed in, so the
  README's repo and CI-badge links will not work for an outside reviewer until access is
  given.

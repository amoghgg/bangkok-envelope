# Decision log

One entry per decision that shaped the tool. Rebuilt on 3 Dec 2026 from the
earlier decision log (D1 to D13, kept in git history at 75a758d), AI-MISSES.md,
REVIEW-FIXES.md, STATUS.md, NIGHT-REPORT.md and the git log. Every entry names
the commit or document that records it.

**Who decided** takes one of four values:

- **Amogh**: the project owner decided, or gave a ruling.
- **AI proposal, accepted**: an AI session proposed it and Amogh kept it.
- **AI proposal, overruled**: an AI session proposed something else and Amogh
  changed it. The AI-MISSES number says where.
- **Not recorded**: the repo does not say who decided.

Two numbering schemes appear in the sources: the night decisions (NIGHT-REPORT.md,
"decision 1" = overrun 3 m) and the review decisions (REVIEW-FIXES.md, "decision 1"
= corner plots). Entries below cite the commit so the two cannot be confused.

**Status**: Active, Superseded (by entry N), or Open.

## Index

| # | Title | Status |
|---|---|---|
| 1 | Rules as data | Active |
| 2 | No backend | Active |
| 3 | Engine separate from the interface, run in a worker | Active |
| 4 | Building class is an output, searched in two regimes | Active |
| 5 | Zone ย.10 and the Sukhumvit demo area | Active |
| 6 | The 2013 plan in force, not the 2027 draft | Active |
| 7 | Extra-large buildings in scope | Active |
| 8 | The sloped allowed space drawn as a mesh | Active |
| 9 | Surrounding buildings as extruded OSM boxes | Active |
| 10 | Bundled height file; unmapped neighbours estimated | Active |
| 11 | Bundle only a slice of the unlicensed zoning map | Active |
| 12 | Roads from the map tiles, not a live API | Active |
| 13 | Road width typed or confirmed by the user | Active |
| 14 | Height line: the lowest limit over every road | Active |
| 15 | Corner and two-road plots computed conservatively | Active (supersedes the "block" rule) |
| 16 | Frontage measured as a straight line | Active |
| 17 | Lift overrun 3 m, over the whole top floor | Active; MR 68 open |
| 18 | Parking on non-parking floor area, inside the building total | Active |
| 19 | Planted ground kept off the fire road, modelled as a ring | Active |
| 20 | Both designs come from the one checked search | Active |
| 21 | Hotels out of scope | Active |
| 22 | Four statuses; no pass label while any rule is off | Active |
| 23 | Design assumptions labelled "not law" | Active |
| 24 | Keep the first engine and prove its tests | Active |
| 25 | Guarded deploy | Active |
| 26 | Independent review in a fresh session | Active |
| 27 | Design A is never smaller than Design B | Active |
| 28 | A/B minimum difference thresholds | Active |
| 29 | Opening example on Soi 35 | Active |
| 30 | A mapped road through the plot blocks the result | Active |
| 31 | Soi 39 example moved south | Active |
| 32 | Deploy target: assignment.amoghbajpai.com on Vercel | Active |
| 33 | Design A is the largest design this search found, not a proven maximum | Active |
| 34 | CI runs the slow tests in parallel jobs | Active |
| 35 | Reviewer tests change only through docs/review-requests.md | Active |
| 36 | Speed: (a1) and (a2) only; the slow limit sentence stated | Active |

---

## 1. Rules as data

- **Date:** 2026-12-02
- **Context:** Rules come from four legal texts. Each number needs a source and a
  confidence. The panel has to show the same numbers the engine uses.
- **Options considered:** (a) legal numbers in code; (b) one JSON ledger read by
  the engine and the panel.
- **Decision:** (b). `src/rules/rules.json`, validated with Zod at load
  (`src/rules/schema.ts`).
- **Reasons:** each rule carries its source and status; the panel is generated from
  the same records (HLD.md §6). The 2027 plan can later be swapped in as data
  (research/regulations.md §8, call 10).
- **Consequences:** the review found legal numbers still typed into `src/` (findings
  P1 to P3). Fixed in 8197940 and fd46439; TRACEABILITY.md lists no orphan legal
  figure. AI sessions may not edit rules.json (CLAUDE.md); each edit was a one-time
  permission with its own commit.
- **Who decided:** AI proposal, accepted.
- **Status:** Active.

## 2. No backend

- **Date:** 2026-12-02
- **Context:** The tool must stay up while reviewers try to break it.
- **Options considered:** (a) a server for rules and data; (b) a static site with
  bundled data.
- **Decision:** (b). Vite static build; the only live calls are map tiles.
- **Reasons:** nothing to deploy or break; all data is public (HLD.md §6,
  PIPELINE.md).
- **Consequences:** data is limited to what fits in the bundle: one zoning slice,
  one height file, one station file (data/SOURCES.md).
- **Who decided:** AI proposal, accepted.
- **Status:** Active.

## 3. Engine separate from the interface, run in a worker

- **Date:** 2026-12-02
- **Context:** The engine must be testable against hand-worked numbers, and dragging
  a plot corner must not freeze the map.
- **Options considered:** (a) engine code inside the React components; (b) a pure
  engine module, run in a Web Worker.
- **Decision:** (b). `src/engine` imports nothing from `src/map` or `src/ui`
  (CLAUDE.md hard rule). `src/engine/worker.ts` runs it; `src/state/engineClient.ts`
  drops stale results by request id.
- **Reasons:** tests run in Node with no browser; the map stays responsive (HLD.md §6).
- **Consequences:** the engine was built and tested before the map (old D5, LIFECYCLE.md).
- **Who decided:** AI proposal, accepted.
- **Status:** Active.

## 4. Building class is an output, searched in two regimes

- **Date:** 2026-12-02
- **Context:** High-rise (23 m or taller) and extra-large (10,000 m² or more) trigger
  different rules. The first design documents made the class a user input.
- **Options considered:** (a) the user picks the class; (b) the class follows from
  each design's height and floor area.
- **Decision:** (b). The search runs a small regime (under 23 m and under 10,000 m²)
  and a large regime separately; each design reports its class (CLAUDE.md hard rule).
- **Reasons:** class is a legal consequence, not a choice. Iterating one regime makes
  designs flip class (EDGE-CASES.md §1, "class flip-flop").
- **Consequences:** the property test checks `d.cls == classify(d.height, d.gfa)` on
  every design (TESTING.md).
- **Who decided:** AI proposal, overruled (AI-MISSES 8).
- **Status:** Active.

## 5. Zone ย.10 and the Sukhumvit demo area

- **Date:** 2026-12-02
- **Context:** The brief asks for one zone done properly.
- **Options considered:** ย.10 (FAR 8, OSR 4%) or พ.5 (FAR 10, OSR 3%); both have no
  condo restriction (research/regulations.md §5).
- **Decision:** ย.10. Demo area: Sukhumvit Soi 31 to 39 and BTS Phrom Phong.
- **Reasons:** the cleanest condo rule; road width changes the result visibly at
  10 m and 18 m; easy to check by hand. Point-in-polygon checks put Soi 31, 33, 39
  and Phrom Phong in ย.10 (CHALLENGE.md A).
- **Consequences:** plots outside ย.10 or outside the bundled slice get no numbers
  (`src/state/store.ts`, zone tests).
- **Who decided:** AI proposal, accepted, after Amogh checked it against CP2556 and
  the map (CHALLENGE.md A).
- **Status:** Active.

## 6. The 2013 plan in force, not the 2027 draft

- **Date:** 2026-12-02
- **Context:** The fourth revision finished public posting on 9 Nov 2026 and is
  expected around mid-2027 (research/regulations.md §1).
- **Options considered:** (a) CP2556 (2013), in force; (b) the draft.
- **Decision:** (a). Draft values are never mixed into the 2013 table (RULES.md).
- **Reasons:** the draft is not law until published.
- **Consequences:** the tool will need the 2027 plan once it is published
  (ROADMAP.md).
- **Who decided:** AI proposal, accepted.
- **Status:** Active.

## 7. Extra-large buildings in scope

- **Date:** 2026-12-02
- **Context:** The first HLD listed extra-large as out of scope.
- **Options considered:** (a) out of scope; (b) in scope.
- **Decision:** (b).
- **Reasons:** in ย.10 any plot over 1,250 m² can pass 10,000 m² at FAR 8. On a soi
  under 10 m the law caps the building under 23 m and under 10,000 m², the
  interaction the tool exists to show (CHALLENGE.md C.6).
- **Consequences:** the 9,999 m² class cap and the 12 m frontage test drive most results.
- **Who decided:** AI proposal, overruled (AI-MISSES 6).
- **Status:** Active.

## 8. The sloped allowed space drawn as a mesh

- **Date:** 2026-12-02 (planned), 2026-12-03 (built, 8377564)
- **Context:** The 2:1 height line from the far side of the road gives a sloping top.
  MapLibre's fill-extrusion only draws flat tops.
- **Options considered:** (a) stacked flat extrusions; (b) a triangle mesh drawn with
  deck.gl; (c) a three.js layer (fallback).
- **Decision:** (b). The engine builds `envelopeMesh` (earcut); the map draws it with
  deck.gl `SolidPolygonLayer` in `METER_OFFSETS`.
- **Reasons:** a stack of boxes misstates the slope (PIPELINE.md, "Why a mesh").
- **Consequences:** the three.js fallback was not needed (NIGHT-REPORT.md D).
- **Who decided:** AI proposal, accepted.
- **Status:** Active.

## 9. Surrounding buildings as extruded OSM boxes

- **Date:** 2026-12-02
- **Context:** The plot must sit among real buildings.
- **Options considered:** (1) OSM boxes; (2) Google Photorealistic 3D Tiles; (3)
  boxes first, photoreal toggle if time allowed.
- **Decision:** (3), built as (1). The photoreal toggle was never built.
- **Reasons:** no API key or billing; the translucent allowed space reads clearly
  against grey boxes (old D1).
- **Consequences:** neighbour heights depend on OSM coverage (entry 10).
- **Who decided:** AI proposal, accepted.
- **Status:** Active.

## 10. Bundled height file; unmapped neighbours estimated

- **Date:** 2026-12-03
- **Context:** Few OSM buildings here carry a height. Measured figures differ between
  documents (see DOC-CONFLICTS.md); data/SOURCES.md gives 1,858 of 16,827 (11.0%).
- **Options considered:** Overture buildings; GHS-OBAT; OSM tags only.
- **Decision:** OSM tags only, bundled as `data/heights.json`. Overture was checked:
  all 254 of its heights in the area come from OSM (data/SOURCES.md).
- **Reasons:** Overture adds nothing here.
- **Consequences:** the file and its location join are built and tested, but at
  75a758d the map does not use them: it draws the tile's `render_height`, or 6 m
  (`src/map/MapView.tsx`). Estimated heights are not yet labelled in the 3D view
  (STATUS.md, Pillar 2 not done). See LIMITATIONS.md.
- **Who decided:** AI proposal, accepted (Agent 8a; AI-MISSES 34 corrected the
  research agent's figures).
- **Status:** Active.

## 11. Bundle only a slice of the unlicensed zoning map

- **Date:** 2026-12-02
- **Context:** The only machine-readable zoning map is a third-party extraction with
  no licence (KNS.MAP).
- **Options considered:** call the BMA service live (HTTP only, timed out); bundle the
  whole file; bundle a slice.
- **Decision:** bundle the 26 polygons that touch the demo area, and credit the source
  (data/SOURCES.md).
- **Reasons:** smallest copy that does the job; no live dependency.
- **Consequences:** the zoning file is for this demo only and must not be used for a
  real planning decision.
- **Who decided:** AI proposal, overruled in part: the licence gap was caught by
  Amogh (AI-MISSES 15).
- **Status:** Active.

## 12. Roads from the map tiles, not a live API

- **Date:** 2026-12-02
- **Context:** The first plan queried the Overpass API for road lines.
- **Options considered:** (a) Overpass live; (b) road lines from the vector tiles
  already on screen.
- **Decision:** (b).
- **Reasons:** a live API is a failure point while reviewers test the tool (old D10).
- **Consequences:** the tiles carry road class but not legal width (entry 13). Below
  zoom 15 small sois are missing from the tiles, so the road check waits
  (TRACEABILITY.md, tool limits).
- **Who decided:** AI proposal, overruled (AI-MISSES 14).
- **Status:** Active.

## 13. Road width typed or confirmed by the user

- **Date:** 2026-12-02
- **Context:** The law uses the right-of-way width. In the demo area only 8 of 884
  OSM road ways carry a `width` tag (research/regulations.md §7).
- **Options considered:** (a) estimate from lanes; (b) the user enters it.
- **Decision:** (b). The label asks for the full width between property lines.
- **Reasons:** no authoritative right-of-way dataset was found.
- **Consequences:** every result depends on a typed number. The bundled examples use
  assumed widths (8 m, 12 m). See LIMITATIONS.md.
- **Who decided:** AI proposal, accepted.
- **Status:** Active.

## 14. Height line: the lowest limit over every road

- **Date:** 2026-12-02 (rule), 2026-12-03 (app path, 1edbc8f)
- **Context:** MR 55 ข้อ 44 measures to the far side of the nearest public road, which
  may be a lane behind the plot. The first design used the fronting road only.
- **Options considered:** (a) the fronting road; (b) the nearest road; (c) the lowest
  limit over every road given.
- **Decision:** (c). Each marked road gives a plane; the engine takes the minimum. A
  mapped road near an unmarked edge raises a warning and sets the height check to
  "needs review" until the user marks it or clears it as "not a public road"
  (85ee153).
- **Reasons:** (c) is meant not to exceed the law's limit, on the tool's reading. It is
  stricter than the law where the nearest road is not the lowest (CHALLENGE.md F.25).
- **Consequences:** review finding F2 (a lane behind the plot never reached the height
  line through the app) was fixed by letting the user mark more roads.
- **Who decided:** AI proposal, overruled (AI-MISSES 12); the warning flow is Amogh's
  decision 1 of the review round.
- **Status:** Active.

## 15. Corner and two-road plots computed conservatively

- **Date:** 2026-12-03 (1edbc8f; ruling 2c4a496; D6 updated in df4602d)
- **Context:** MR 55 ข้อ 45 and 46 can allow more height on corner plots and plots
  between two roads. They are not modelled. The earlier rule was to block such plots.
- **Options considered:** (a) block with "not supported yet"; (b) compute with the
  lowest limit and mark the height check "needs review".
- **Decision:** (b). The height row reads "needs review: clauses 45 and 46 may allow more".
- **Reasons:** the lowest limit is meant not to exceed what the law allows, on the tool's
  reading, and the user still gets a result.
- **Consequences:** the review test M5 that expected a block was rewritten under the
  ruling (REVIEW-FIXES.md, rulings table).
- **Who decided:** Amogh (ruling 1, 3 Dec). The AI design and the review test had
  proposed a block.
- **Status:** Active. Supersedes the old D6 "not supported yet".

## 16. Frontage measured as a straight line

- **Date:** 2026-12-03 (caa26da)
- **Context:** MR 33 ข้อ 2 needs 12 m of frontage for the large class. The store
  grouped bent edges and summed their lengths; the engine used its own rule. A 15°
  zigzag passed 12.03 m on an 11.79 m road edge (finding F3), and a gently bent side
  read as zero (M3).
- **Options considered:** (a) sum of edge lengths; (b) the chord between the ends of
  the grouped edges, one function for store and engine.
- **Decision:** (b). `src/engine/frontage.ts`.
- **Reasons:** a chord is no longer than the plot's extent along the road line; one
  definition for store and engine.
- **Consequences:** a curved road has to be drawn as several near-straight edges
  (STATUS.md, EDGE-CASES rows left).
- **Who decided:** Amogh (decision 3 of the review round).
- **Status:** Active.

## 17. Lift overrun 3 m, over the whole top floor

- **Date:** 2026-12-03 (e508d3c; cases 188788a)
- **Context:** MR 55 ข้อ 44 ¶2 measures height to the highest part, so the lift
  overrun counts. MR 68 (2020) may exclude some rooftop structures; its text was not
  found. The first value was 1.5 m.
- **Options considered:** overrun 1.5 m or 3 m; placed over the whole top floor or
  over a set-back core (`overrunPosition`).
- **Decision:** 3 m, counted, over the whole top floor.
- **Reasons:** 3 m is conservative; at 1.5 m a 7-floor design reads 22.5 m and passes
  under 23 m, at 3 m it reads 24 m. Whole-top-floor is the simpler and stricter reading.
- **Consequences:** golden cases moved to 3 m (cases-overrun-3m); GEOMETRY.md
  rewritten (3802f6e). `overrunCounts` stays a parameter in case MR 68 is read.
- **Who decided:** Amogh (night decision 1) for the value. The placement is an assumed
  reading set by an AI session in 87274ad and kept.
- **Status:** Active; MR 68 open.

## 18. Parking on non-parking floor area, inside the building total

- **Date:** 2026-12-03 (parameters 206d22a; M7 fix 03e9640)
- **Context:** BMA 2544 ข้อ 84 asks for the greater of 1 space per 120 m² and the
  per-use rate. The base of "per 120 m²" is not defined. Parking floors count in
  floor area.
- **Options considered:** rate on total floor area or on non-parking floor area;
  2,000 m² "large building" line on total or on non-parking area.
- **Decision:** the rate on non-parking floor area (`parkingBasis = nonParkingGfa`);
  parking inside the building and counted in FAR and in the 10,000 m² line; the
  2,000 m² line on total floor area, labelled an assumed reading.
- **Reasons:** an explicit, checkable split: the largest whole F with
  F + 28 × ceil(F / 120) ≤ T (RULES.md).
- **Consequences:** about a quarter of floor area goes to parking. Parking can now fail
  (finding F1, 1f6b8fb). No basement is modelled.
- **Who decided:** Amogh (night decision 2, review decisions 5 and 6).
- **Status:** Active.

## 19. Planted ground kept off the fire road, modelled as a ring

- **Date:** 2026-12-03 (87274ad; fix 08100a4)
- **Context:** Open space, planted ground and the 6 m fire road claim the same ground.
- **Options considered:** `fireRoadGround`: a ring round the building, width × frontage,
  or none; `plantedMayOverlapFireRoad`: true or false.
- **Decision:** a 6 m ring round the ground-floor plate; planted ground may not overlap it.
- **Reasons:** conservative. MR 33 ข้อ 3 asks for a road round the building.
- **Consequences:** on a 40 × 60 m plot the ring takes about 940 m², against 240 m²
  before, so large designs moved to smaller, taller plates (NIGHT-REPORT.md). The ring
  failed on rotated plots until 08100a4 (AI-MISSES 48).
- **Who decided:** Amogh (night decision 3) for the ring;
  `plantedMayOverlapFireRoad = false` was an AI default, kept.
- **Status:** Active.

## 20. Both designs come from the one checked search

- **Date:** 2026-12-02
- **Context:** The first design A was built by filling floors up to FAR, and could fail
  open space.
- **Options considered:** (a) A by a shortcut, B by the search; (b) both from one search
  in which every candidate runs every check.
- **Decision:** (b).
- **Reasons:** nothing is offered that has not passed every check (old D8, LLD.md).
- **Consequences:** the property test asserts that no offered design has a failing row.
- **Who decided:** AI proposal, overruled (AI-MISSES 11).
- **Status:** Active.

## 21. Hotels out of scope

- **Date:** 2026-12-03 (e508d3c; f6636a5)
- **Context:** ย.10 restricts hotels over 80 rooms. Per-use parking rates for hotels
  were not verified.
- **Options considered:** model hotels with a room count; leave them out.
- **Decision:** leave them out. The engine returns `use-out-of-scope` and the screen
  says "Hotels are out of scope for this tool", never "no design passes".
- **Reasons:** a partial hotel model would mislead (finding M4).
- **Consequences:** uses offered are condo and office.
- **Who decided:** Amogh (night decision 4; review decision 7).
- **Status:** Active.

## 22. Four statuses; no pass label while any rule is off

- **Date:** 2026-12-03 (12b300f; 645248a; DESIGN.md)
- **Context:** Some rules cannot be evaluated; some can be switched off to show their
  effect.
- **Options considered:** pass/fail only; pass/fail plus "manual"; four statuses.
- **Decision:** pass, needs review, fail, off. Each has an icon, a word and a colour.
  A rule that cannot be evaluated returns "needs review", never "pass" (CLAUDE.md).
  A design checked with a rule off names it in its goal line and its card says
  "N rules switched off".
- **Reasons:** "off" and "not evaluated" must never read as "pass" (EDGE-CASES.md §1;
  finding M6).
- **Consequences:** a calculation failure disqualifies the candidate and is listed
  (`result.disqualified`, finding M10).
- **Who decided:** Amogh (night decision 7) and the review findings.
- **Status:** Active.

## 23. Design assumptions labelled "not law"

- **Date:** 2026-12-03 (bc3bbf6; 6a4acc5; 75ea119; 1c6791e)
- **Context:** Some limits are needed for sensible designs but are in no regulation: a
  50 m² lift core beside the roof deck, a 400 m² minimum floor plate, slenderness 8,
  a 20 m² minimum average flat size, and the A/B thresholds.
- **Options considered:** hide them in code; put them in rules.json marked as such.
- **Decision:** rules.json, status `DESIGN ASSUMPTION, NOT LAW`; a result that rests on
  one says so, for example "pass (assumes a 50 m² lift core)".
- **Reasons:** a reader must be able to tell law from the tool's own choices.
- **Consequences:** design cards say how many candidates an assumption set aside.
- **Who decided:** Amogh (night decision 5; rulings of 3 Dec).
- **Status:** Active.

## 24. Keep the first engine and prove its tests

- **Date:** 2026-12-03, about 02:00 IST
- **Context:** The engine was written in one commit (0338b3e) before Amogh's
  module-by-module rules arrived, without running tests red first (AI-MISSES 45).
- **Options considered:** (A) rebuild module by module; (B) keep it and prove each
  module's tests by breaking the code on purpose.
- **Decision:** (B).
- **Reasons:** recorded in AI-MISSES 45 as Amogh's choice; the reason is not recorded
  there.
- **Consequences:** 4 of 7 modules could be broken with one line and still pass every
  test. Missing tests were added; one real bug was found (the reflex-corner disc,
  AI-MISSES 47). See TESTING.md, "break-it proof".
- **Who decided:** Amogh.
- **Status:** Active.

## 25. Guarded deploy

- **Date:** 2026-12-03 (4bf8f2f, 8e3b6a0, ea84d33, c585873)
- **Context:** `vercel deploy` from the CLI uploads the working tree, so production
  served an unmerged branch while reports said "nothing merged" (AI-MISSES 50). Later
  8965a80 crashed on load in production (TESTING.md, outage).
- **Options considered:** deploy from the CLI; Vercel git integration; a script with
  gates.
- **Decision:** `scripts/deploy.sh` only: refuses uncommitted or unpushed work and
  commits without passing CI; builds from `git archive`; smoke-tests the build; deploys
  without switching; promotes; checks the live hash and smoke-tests production; rolls
  back automatically on failure. Every report opens with `scripts/state.sh`.
- **Reasons:** production must be a known, tested commit.
- **Consequences:** the rollback was drilled (docs/review-fixes/rollback-drill.md). The
  preview URL itself is not smoke-tested, because Vercel previews sit behind login
  (STATUS.md, deviation).
- **Who decided:** Amogh.
- **Status:** Active.

## 26. Independent review in a fresh session

- **Date:** 2026-12-03 (review on 29663d3; af30a39)
- **Context:** "The session that wrote the code does not grade it" (LIFECYCLE.md).
- **Options considered:** self-review; a fresh session that only adds tests and docs.
- **Decision:** a fresh session wrote a failing test for each finding on branch
  `review-findings`, changing nothing in `src/` or rules.json.
- **Reasons:** a reviewer anchored on the author's reasoning misses the same things.
- **Consequences:** 33 failing tests across 16 findings (docs/review/findings.md);
  all fixed or resolved by ruling (REVIEW-FIXES.md). A second reviewer pass is
  running (README.md placeholder).
- **Who decided:** Not recorded (planned in LIFECYCLE.md).
- **Status:** Active.

## 27. Design A is never smaller than Design B

- **Date:** 2026-12-03 (78e5e55)
- **Context:** The code picked "the lowest design within 2% of the most floor area".
  The label said "Most floor area". On 4 of 500 random plots B had more floor area
  than A, by up to 146 m² (STATUS.md, question 1).
- **Options considered:** keep the 2% band and change the label; make A the maximum.
- **Decision:** A is the largest design this search found and is never smaller than
  B; it is not a proven maximum (entry 33). Ties within 1 m² go to the lower building.
- **Reasons:** the label must be true.
- **Consequences:** the property test asserts A ≥ B − 1 m² on every plot.
- **Who decided:** Amogh (ruling). The 2% band was an AI choice, overruled.
- **Status:** Active.

## 28. A/B minimum difference thresholds

- **Date:** 2026-12-03 (1c6791e, 26f0faa, 83d3f42)
- **Context:** B was "the most planted design within 10% of A", which could be
  nearly the same building (STATUS.md, EDGE-CASES rows left).
- **Options considered:** no threshold; thresholds on floors, planted ground and plate.
- **Decision:** B only from candidates that differ from A by 2 or more floors, or 10%
  or more planted ground, or 10% or more largest floor plate (`bMinFloorsDiff`,
  `bMinPlantedDiff`, `bMinPlateDiff`, design assumptions). B's card says which. With
  none, A says that no meaningfully different design passes the rules.
- **Reasons:** two designs should show two real options.
- **Consequences:** some plots show one design. Tests cover each side of each threshold.
- **Who decided:** Amogh (ruling).
- **Status:** Active.

## 29. Opening example on Soi 35

- **Date:** 2026-12-03 (d924861)
- **Context:** The tool opened on a Soi 39 plot, which showed a road warning because
  the map has Soi Phrom Sak through it.
- **Options considered:** keep Soi 39; find a plot with no road near or through it.
- **Decision:** a 40 × 60 m plot on Soi 35, at 8 m and 12 m, found by a scripted
  search of the mapped roads (`scripts/findplot.test.ts`) and checked in the app.
  The smoke test fails if the opening example shows a road warning.
- **Reasons:** the first screen should show a clean result; hand figures are in PRESETS.md.
- **Consequences:** Soi 39 stays as a second example (entry 31).
- **Who decided:** Amogh set it in the pillar 3 work list; the plot came from an AI-run
  search.
- **Status:** Active.

## 30. A mapped road through the plot blocks the result

- **Date:** 2026-12-03 (f55307b; fix 6542c8b)
- **Context:** A plot drawn across a mapped public road is not one plot.
- **Options considered:** ignore it; warn; block until confirmed.
- **Decision:** block with a sentence naming the road, until the user answers "Not a
  public road". A line within 4 m of an edge counts as a neighbouring road, not one
  through the plot.
- **Reasons:** a result on such a plot would mislead.
- **Consequences:** the first version blocked the opening example; the smoke guard
  caught it before deploy (6542c8b; TESTING.md).
- **Who decided:** Amogh (pillar 1c work list).
- **Status:** Active.

## 31. Soi 39 example moved south

- **Date:** 2026-12-03 (6df91ac)
- **Context:** The Soi 39 plot drawn on the live site had Soi Phrom Sak running about
  10 m inside its north edge.
- **Options considered:** drop the example; move it.
- **Decision:** move it south so the soi runs 4 m off the north edge, not through it.
  Renamed "Soi 39, second road alongside". It opens with the road warning; nothing is
  marked or confirmed.
- **Reasons:** it shows the second-road warning on a plausible plot.
- **Consequences:** hand figures in PRESETS.md §3.
- **Who decided:** Amogh (ruling).
- **Status:** Active.

## 32. Deploy target: assignment.amoghbajpai.com on Vercel

- **Date:** 2026-12-02
- **Context:** The brief needs a public link.
- **Options considered:** not recorded.
- **Decision:** the existing Vercel project, at assignment.amoghbajpai.com.
- **Reasons:** amoghbajpai.com is already on Vercel DNS (CHALLENGE.md A).
- **Consequences:** deploys go through entry 25.
- **Who decided:** Not recorded.
- **Status:** Active.

## 33. Design A is the largest design this search found, not a proven maximum

- **Date:** 2026-12-04
- **Context:** Entry 27 called Design A the maximum floor area. A finer search
  showed the checked search can miss larger designs. Old decision D8 (both designs
  come from the checked search) carried the ruling.
- **Options considered:** keep calling A the maximum; say A is the largest design
  this search found.
- **Decision:** Design A is the largest design this search found, not a proven maximum
  (ruling of 4 Dec): on 172 random test plots measured against an extended finer search (seeds 900000 to 900198), 151 had a design; 132 matched it to within 0.01%; 16 were more than 2% smaller; the worst was 24.1% smaller, and that figure is a lower bound.
  Source: docs/review-fixes/finer-search-ext-900000.jsonl. (An earlier, coarser
  finer search over all 200 found 15 over 2% and a worst of 19.4%:
  docs/review-fixes/finer-search-200.jsonl.)
- **Reasons:** the label must be true; the finer search shows the search is not
  exhaustive.
- **Consequences:** entry 27 now says only that A is never smaller than B. The
  property test's per-batch time-out is 1,800 s (was 120 s) because every
  plot now also runs the limit test (about 13 extra searches); the plots and
  assertions are unchanged (4 Dec).
- **Who decided:** Amogh (ruling).
- **Status:** Active.

## 34. CI runs the slow tests in parallel jobs

- **Date:** 2026-12-04
- **Context:** The run on 5e7e8a7 took over 50 minutes in one job.
- **Options considered:** one long job; parallel jobs over the same plots.
- **Decision:** The slow tests now run in
  parallel jobs, every one required for green; the same plots and the same
  per-plot assertions, nothing dropped, sampled or skipped.
  - property.test.ts: 5 jobs of 100 seeds (1-100 ... 401-500). Original summary
    over 500: more than 125 plots with a design (at least 126) and more than one
    kind of outcome. Per job: more than 25 (at least 26, a fifth of 126 rounded
    up) and more than one kind of outcome.
  - limit.test.ts: 3 jobs of 100 plots (0-99, 100-199, 200-299). Original over
    300: more than 100 named (at least 101). Per job: at least 34 (a third of
    101 rounded up).
  - Everything else runs in the check job with typecheck, build and smoke.
- **Reasons:** same plots and the same per-plot assertions, in less wall time.
- **Consequences:** every job is required for green.
- **Who decided:** Amogh (ruling).
- **Status:** Active.

## 35. Reviewer tests change only through docs/review-requests.md

- **Date:** 2026-12-04
- **Context:** Rulings sometimes make a reviewer test out of date.
- **Options considered:** the builder edits the reviewer test; the builder asks the
  reviewer.
- **Decision:** The builder never edits a reviewer test, even after a ruling; it writes the
  needed change in docs/review-requests.md and the reviewer makes it.
- **Reasons:** the session that wrote the code does not grade it (entry 26).
- **Consequences:** pending test changes are listed in docs/review-requests.md.
- **Who decided:** Amogh (ruling).
- **Status:** Active.

## 36. Speed: (a1) and (a2) only; the slow limit sentence stated

- **Date:** 2026-12-04
- **Context:** Speed targets (ruling 4 Dec): every example's result under 1 s and result plus limit sentence under 2 s;
  95% of random test plots' results under 1 s; no result over 5 s. "None over 5 s" is the result, not the
  limit sentence (ruling 4 Dec).
- **Options considered:** (a1), (a2), (b), (c).
- **Decision:** Met with two commits, so (b) and (c) were not done:
  - **(a1):** the roof deck's pass or fail is one fit test; the exact square is worked out only for shown rows.
  - **(a2):** a per-request cache of plate measures.
- **Reasons:** Both were byte-identical on all 911 snapshot items: golden cases, presets and 900 random plots, with the
  limit result included.

  Quiet-window timing on this machine, before (night-work 5e7e8a7, B.1) and after (b35877e, 03:03-03:12):

  | | Before | After |
  |---|---|---|
  | Examples: result, worst | 0.51 s (Soi 35, 12 m; measured under load, no quiet figure) | 79 ms |
  | Examples: result + limit sentence, worst | 3.66 s (Soi 35, 12 m; under load) | 750 ms |
  | 500 random plots, result: median / 95th percentile / worst | 36 ms / 2.2 s / 24.1 s | 20 ms / 0.54 s / 1.9 s |
  | 500 random plots, result: under 1 s / over 5 s | 89.0% / 10 | 98.4% / 0 |
  | 300 limit plots, result + sentence: median / 95th / worst | 1.3 s / 16.3 s / 92.2 s | 0.54 s / 5.0 s / 13.6 s |
  | 300 limit plots: result + sentence over 5 s | 49 | 15 (the sentence alone: 13) |

- **Consequences:** The limit sentence is computed after the result. Until it arrives the headline says "Working out which rules
  limit this plot…"; the result and the designs can already be used, and changing the plot cancels the work
  (B.4). On a few long L-shaped plots the sentence can take up to about 13 s; the result itself does not wait
  for it. Raw timings: the timing files named in the night report.
- **Who decided:** Amogh (ruling).
- **Status:** Active.

## 37. CI: engine jobs only when an engine path changes; full run at the freeze and on main

- **Date:** 2026-12-04
- **Context:** Every push ran the whole suite (about 14 min wall, 9 jobs). Display-only pushes were waiting on
  engine runs that they cannot affect.
- **Decision:** (ruling, Amogh) In .github/workflows/ci.yml, a `changes` job decides whether the engine jobs run.
  The engine jobs are `engine-unit` (the test files that read only the engine, listed by scripts/ci-split.sh),
  `property` (500 seeds, 5 jobs) and `limit` (300 plots, 3 jobs). They run when the push touches
  `src/engine/` (including its tests and cases.json), `src/rules/` (including rules.json), `package.json`,
  `package-lock.json`, `vite.config.ts`, `tsconfig*.json`, `.github/` or `scripts/ci-split.sh`; on main; on a
  pull request; on a new branch; on "Run workflow"; and whenever the changed files cannot be worked out.
  Two jobs always run, in parallel: `ui` (typecheck and every other test file, including the engine-folder tests
  that read UI, state or map code) and `browser` (build and the eight browser tests). A new push to a branch cancels its run in progress (not on
  main). The Playwright browser is cached; npm was already cached.
- **Reasons:** UI-only pushes cannot change engine results: src/engine imports nothing outside src/engine and
  src/rules (a hard rule), and the engine test helpers import only engine types. A test file goes to the engine
  set only if it reads nothing outside the engine; in doubt it runs on every push. `ci-split.sh check` fails the
  run unless the two sets plus property and limit cover every test file exactly once, so nothing is dropped.
- **Consequences:** deploy.sh accepts any green run on the hash, including a UI-only run. At the freeze the final
  night-work commit gets a full run ("Run workflow") before the merge to main, and is deployed only from that
  fully green commit.
- **Who decided:** Amogh (ruling).
- **Status:** Active.

## 38. Final builds verified by a full local run (GitHub Actions stopped)

- **Date:** 2026-12-04
- **Context:** GitHub Actions stopped starting jobs at 14:55 on 4 Dec because the account's included minutes or
  spending limit ran out ("recent account payments have failed or your spending limit needs to be increased";
  run 47306250475). Billing will not be fixed today.
- **Decision:** (ruling, Amogh) The final builds were verified by a full local run, `scripts/local-ci.sh`, on a
  clean checkout of the commit: everything ci.yml runs on main (typecheck, the test-split check, all test files,
  500 property seeds, 300 limit plots, build, every browser test). Logs in docs/evidence/. `scripts/deploy.sh
  --local-ci <log>` deploys only if the log names HEAD and ends in an all-passed summary, the tree is clean and
  pushed; without the option it behaves as before. ci.yml runs on workflow_dispatch only, every job unchanged.
- **Reasons:** pushes were producing failed runs that never started, and the deploy guard needs passing tests.
- **Consequences:** the final builds have no hosted CI run (LIMITATIONS 10). Restore the push and pull_request
  triggers when billing is fixed.
- **Who decided:** Amogh (ruling).
- **Status:** Active.

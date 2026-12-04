# Ten subagents: who builds what

> Status 3 Dec 2026: this is the original build plan. The fixture files it mentions
> (fixtures/output.caseA.json, output.caseB.json, input.cases.json, scripts/make_fixtures.cjs)
> were deleted on 3 Dec (decision 6): the real engine is connected, so nothing works
> against fixtures any more.


Each subagent starts with no memory of this planning. So every
assignment names the documents to read, the files it owns, what it
hands over and how it is judged. No two agents may write the same file.

## How they fit together

| Wave | Agents running | Gate before the next wave |
|---|---|---|
| 0 | 1 | You read rules.json, types.ts and cases.json line by line |
| 1 | 2, 4, 6, 8, 9 in parallel | Each agent's own tests green; skeleton live on the subdomain |
| 2 | 3, 5, 7 in parallel | Engine passes every golden case; wedge matches Case A |
| 3 | 10, then owners fix what it finds | No open finding rated "false pass" |

Critical path: 1 -> 2 -> 3 -> 5. If time is short, protect those four.
Ten is the maximum split, not a requirement. Sensible merges for a
48-hour build: 2 with 3, 6 with 8, 7 with 9. Keep 1, 4, 5 and 10 separate.
Agents 6, 8 and 9 work against fixture files from Agent 1 until the
real engine lands, so nobody waits.

## Rules for every agent (prepend to each prompt)

    Read CLAUDE.md, then the documents named in your assignment, then
    tell me your plan in five lines before writing code.
    Write only inside the paths you own. If you need a change elsewhere,
    stop and write a request in handoff/<your-number>-request.md.
    Never edit src/rules/rules.json, src/engine/types.ts or
    src/engine/__tests__/cases.json unless you are Agent 1.
    Failing test first, then code. Paste the test output when done.
    If two documents disagree or the spec is ambiguous, stop and ask.
    Finish with a report: what you built, test results, every assumption
    not found in the docs, and what you did not do.

## Agent 1. Ledger and contracts

- Mission: turn the documents into the three files everyone else obeys.
- Owns: src/rules/, src/engine/types.ts, src/engine/__tests__/cases.json, fixtures/ (fixtures deleted 3 Dec)
- Reads: RULES.md, GEOMETRY.md, LLD.md sections 2 to 4, EDGE-CASES.md section 1
- Depends on: nothing. Runs first, alone.
- Hands over: rules.json with schema and selectRules(); types.ts; golden cases A to E plus both sides of every threshold; fixtures/output.caseA.json and output.caseB.json so UI and map agents can work before the engine exists (deleted 3 Dec, decision 6).
- Done when: the schema parses the ledger; every number is traced to a line in RULES.md; every expected value has its arithmetic written out.
- Watch: open legal questions become boolean parameters, not guesses. ASSUMED and MANUAL REVIEW statuses carry through.

    You are Agent 1. Build the rule ledger, the type contracts and the
    golden test cases exactly from docs/RULES.md, docs/GEOMETRY.md and
    docs/LLD.md sections 2 to 4. Copy numbers; invent none. Make "lift
    overrun counts toward height" and "planted ground may overlap the
    fire road" parameters. Produce two fixture Output files by hand
    arithmetic for Cases A and B. Print a table of every number with
    the document line it came from. Write no engine code.

## Agent 2. Geometry core

- Mission: turn a drawn polygon into a correct buildable footprint.
- Owns: src/engine/project.ts, edges.ts, setbacks.ts and their tests
- Reads: LLD.md section 4, EDGE-CASES.md sections 2 and 3
- Depends on: Agent 1
- Hands over: toLocal, toLngLat, classifyEdges, farSideLines, buildableFootprint
- Done when: Case A footprint is 28 x 48 m; a plot rotated 37 degrees gives the same areas to 0.01 m2; an L-shaped plot keeps the full distance at its inner corner; a consumed plot returns null with the setback that caused it.
- Watch: WGS84 series for the projection, not round constants. Discs at reflex corners. Snap to 1 mm before clipping and catch library errors. Far side comes from the road line, and every nearby road is returned, not only the fronting one.

    You are Agent 2. Implement the projection, edge classification, far
    side lines and buildable footprint from docs/LLD.md section 4.
    Handle every row of docs/EDGE-CASES.md sections 2 and 3 that touches
    these functions: test it or return a typed error. Pure functions in
    local metres. Use polygon-clipping for all boolean work.

## Agent 3. Envelope and capacity

- Mission: build the sloped solid exactly, and say how much it could hold.
- Owns: src/engine/envelope.ts, capacity.ts and their tests
- Reads: LLD.md section 4, GEOMETRY.md
- Depends on: Agent 1 for types, Agent 2 for a real footprint (start with a hand-made rectangle)
- Hands over: heightAt, envelopeMesh, floorSlices, capacity
- Done when: Case A front height is 36 m; Case B height at 2 m back is 20 m; a lane behind the plot lowers the rear; switching any shape rule on never increases the volume; mesh has no holes and under 5,000 triangles.
- Watch: the top is the minimum of several planes. Split the footprint into one piece per governing plane, then triangulate. No grids. Capacity is labelled an upper bound and capped by ground coverage.

    You are Agent 3. Implement heightAt, envelopeMesh, floorSlices and
    capacity from docs/LLD.md section 4. The top surface is the minimum
    of one plane per road segment plus the flat cap in the small regime.
    Partition the footprint by which plane is lowest, then triangulate
    each piece with earcut. Add the property test "turning a shape rule
    on never increases volume".

## Agent 4. Checks and classifier

- Mission: decide what class a design is and judge it against every rule.
- Owns: src/engine/classify.ts, checks.ts and their tests
- Reads: RULES.md, LLD.md sections 2 to 4, EDGE-CASES.md section 1
- Depends on: Agent 1 only. Can start in wave 1.
- Hands over: classify(), runChecks(), one pure function per rule kind
- Done when: threshold tests pass at 22.99 and 23.00 m, 9,999 and 10,000 m2, 30,000 and 30,001 m2, roads 5.99, 6, 9.99, 10, 20, 20.01; Cases C, D and E fail for the right rule.
- Watch: every check returns measured, limit, unit and source. Four statuses: pass, fail, off, manual. The open-space test switches denominator with the class. The fire road and the onward road connection return manual, never pass.

    You are Agent 4. Implement classify() and runChecks() for every rule
    kind in src/rules/rules.json. Class is derived from height and
    floor area; nothing may pass it in. Return measured value, limit,
    unit, source and one of pass, fail, off, manual for every check.
    Write the threshold tests first.

## Agent 5. Design search and engine assembly

- Mission: produce two designs that pass everything, and wire the engine into one call.
- Owns: src/engine/designs.ts, index.ts, worker.ts and their tests
- Reads: GEOMETRY.md "Two regimes" and "Design generator", LLD.md sections 4 and 5
- Depends on: Agents 2, 3 and 4
- Hands over: generateDesigns(), compute(input), the worker with a request counter
- Done when: no returned design has a failing check (property test over 500 random plots); Case B returns only small-regime designs; one-design and no-design situations return a reason; compute runs under 30 ms for a 20-vertex plot, measured.
- Watch: search each regime separately and never loop on class. Plates are clipped to the footprint. High-rise candidates need a 10 x 10 m top plate. Parking must fit. Coarse search while dragging, full search on release.

    You are Agent 5. Implement generateDesigns(), compute() and the Web
    Worker. Every candidate runs runChecks(); only zero-fail candidates
    survive. A is the most floor area; B is the most planted ground
    within 10% of A's area, preferring the other regime. Never fabricate
    a second design. Report measured timings.

## Agent 6. Map shell, store and deploy

- Mission: get a live, deployed page where drawing a plot calls the engine.
- Owns: src/map/MapView.tsx, draw.ts, src/state/, project config, CI, Vercel setup
- Reads: HLD.md, LLD.md sections 5 to 7, PIPELINE.md
- Depends on: Agent 1 (uses fixtures until Agent 5 lands)
- Hands over: Vite + React + TypeScript project; MapLibre with the OpenFreeMap style centred on Sukhumvit Soi 39; Terra Draw polygon drawing and editing; the store; worker wiring; CI running typecheck, tests and build; deployment to assignment.amoghbajpai.com
- Done when: the URL is live by the end of wave 1; drawing a plot shows fixture floors; stale results are dropped; a second style URL is ready as fallback.
- Watch: pin every dependency version. Reject self-intersecting plots at draw time. At most one compute per animation frame.

    You are Agent 6. Scaffold the app, the map, plot drawing, the store
    and the worker wiring, then deploy to Vercel on the subdomain.
    Until the real engine exists, load fixtures/output.caseA.json behind
    the same worker interface. Set up CI. Give me the live URL.

## Agent 7. 3D layers

- Mission: draw the allowed space, the designs and the neighbours.
- Owns: src/map/layers.ts and its tests
- Reads: LLD.md section 7, PIPELINE.md "Why a mesh"
- Depends on: Agent 6 for the map, Agent 3 for a real mesh (start from the fixture)
- Hands over: context buildings, plot fill, far-side line, footprint outline, design floors as extrusions, the sloped solid as a mesh layer, per-rule toggles
- Done when: Case A's solid reads 36 m at the front; turning the height rule off visibly changes it; buildings on the plot are hidden; layer order matches the table.
- Watch: check the installed deck.gl and MapLibre documentation before coding the overlay. If it is not working in 45 minutes, stop and switch to a three.js custom layer. Lift the solid a few centimetres to avoid flicker at ground level.

    You are Agent 7. Implement every layer in docs/LLD.md section 7.
    The sloped solid uses deck.gl through @deck.gl/maplibre in
    interleaved mode; read the installed versions' docs first and do
    not rely on memory for that API. Timebox the overlay to 45 minutes,
    then report and fall back to a three.js custom layer.

## Agent 8. Data adapters

- Mission: feed the engine real roads, zone and building heights without a live API.
- Owns: src/data/, data/ (bundled files), presets
- Reads: PIPELINE.md, LLD.md section 8, DECISIONS.md entries 10 to 12 (old D10 to D12), EDGE-CASES.md sections 2 and 5
- Depends on: Agent 6 for the map instance
- Hands over: roadsNear() from loaded tiles with tile-edge segments merged; the ย.10 zoning slice with a source credit; a heights file for the demo area joined to tile buildings; three preset plots
- Done when: the three presets load and compute; a plot outside or across the zone edge is blocked; buildings without a height are marked estimated; no network request beyond tiles.
- Watch: road width is never in the tiles; propose by road class, mark estimated, require confirmation. Measure and report what share of nearby buildings end up with a real height.

    You are Agent 8. Build the road, zoning and height adapters and the
    three preset plots. No Overpass or other live API. Bundle only the
    zoning slice for the demo area and credit its source. Report the
    share of buildings within 300 m of each preset that have a real
    height.

## Agent 9. Interface panels

- Mission: make the result readable and honest at a glance.
- Owns: src/ui/, styles
- Reads: HLD.md, LLD.md sections 2 and 11, EDGE-CASES.md sections 4 and 5
- Depends on: Agent 1 fixtures; Agent 6 for the store
- Hands over: RulesPanel, DesignCard, Checklist, road-width confirmation, error and empty states, the status strip
- Done when: every figure shows measured, limit and source; off and manual look different from pass; the overall green label appears only with no fail, off or manual; usable at 1366 x 768.
- Watch: class is displayed, never selected. "No legal design" and "only one design" have their own states. Label floor area as indicative.

    You are Agent 9. Build the panels against fixtures/output.caseA.json
    and output.caseB.json through the store. Show measured value, limit
    and source on every check. Give pass, fail, off and manual four
    distinct treatments. Design for a 1366 x 768 laptop and a client
    reading over someone's shoulder.

## Agent 10. Adversarial reviewer

- Mission: find every way the tool can say "pass" for a forbidden design.
- Owns: handoff/findings.md, src/**/__tests__/adversarial/ (new failing tests only)
- Reads: RULES.md, rules.json, EDGE-CASES.md, then all of src/
- Depends on: waves 1 and 2 complete. Fresh session; did not write any of the code.
- Hands over: ranked findings, each with the input, the rule broken, the file and line, and a failing test; a coverage table for every row of EDGE-CASES.md (tested, blocked with a message, or not handled)
- Done when: every threshold and every edge-case row has been tried; findings are filed to the owning agent; after fixes, its failing tests pass.
- Watch: it fixes nothing itself. Rank by how badly a client would be misled.

    You are Agent 10. You did not write this code. Find every input for
    which the tool reports pass, or shows a design, that docs/RULES.md
    forbids. Try each threshold from both sides and every row of
    docs/EDGE-CASES.md. For each finding give the input, the rule, the
    file and line, and a failing test. Fix nothing. Rank the findings.

## Handoffs

| From | To | What |
|---|---|---|
| 1 | everyone | types, ledger, golden cases, fixtures |
| 2 | 3, 5 | footprint, far-side lines |
| 3 | 5, 7 | mesh, slices, capacity |
| 4 | 5, 9 | check results, class |
| 5 | 6 | compute() behind the worker interface |
| 6 | 7, 8, 9 | map instance, store |
| 8 | 5 via the store | roads, zone, heights |
| 10 | owners | findings and failing tests |

## Your job as the lead
Approve Agent 1's three files. Merge one agent at a time and run the
full test suite after each merge. Answer stop-and-ask questions fast:
an idle agent costs more than an imperfect answer. Log every wrong
assumption an agent reports in AI-MISSES.md.

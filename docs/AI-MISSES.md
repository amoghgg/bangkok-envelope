# What the AI missed, and how it was caught

Caught by: Amogh, reading CP2556, MR 33, MR 55 and the zoning map
directly, on Wed 2 Dec. Full reasoning in docs/CHALLENGE.md.

## Rules the research missed
1. Roof deck. A high-rise needs a clear 10 x 10 m roof deck
   (MR 33 clause 29). Tapered designs fail at the top.
2. 2021 amendment. A 3 x 10 m fire-engine pad and an ambulance bay.
3. Height is measured to the highest part. The lift overrun counts and
   can tip a design over 23 m.
4. Open-air parking is open space but not planted ground. The AI
   tracked one number where the law needs two.
5. In ย.10, hotels over 80 rooms and offices over 10,000 m2 need a
   12 m road, not 10 m.

## Errors in the AI's design documents
6. Extra-large buildings were marked "out of scope". In ย.10 they are
   the normal case (any plot over 1,250 m2 at FAR 8). On a soi under
   10 m the law then caps the building under 23 m and under 10,000 m2:
   the classic 8-storey soi condo. The AI left out the most important
   rule interaction in the zone.
7. Hand-worked Case B was illegal: 14,400 m2 on an 8 m road. The tests
   would have passed a building the law forbids.
8. Building class was a user input. It follows from height and floor
   area, so it is an output.
9. Parking was left out. It is about 25% of the floor area.
10. 3.5 m floors are too tall for a condo and cost a floor under 23 m.
11. Design A filled slices up to FAR and could fail the open-space
    rule. Both designs must come from the search that runs every check.
12. The height line used the fronting road. The law uses the nearest
    road, which may be a lane behind the plot.

## Data
13. Only about 11% of nearby OSM buildings have a height or floor
    count. Most neighbours would show at a default height, in a
    district full of towers.
14. The live road API (Overpass) is a failure point during testing.
    The road lines are already in the map tiles.
15. The zoning map file has no licence. Bundle only the slice needed
    and credit the source.

## What the AI had flagged itself, before the check
- The "6 m fire lane" is a clear drivable road, not only a setback. Confirmed.
- Clause numbers came from an informal translation. Now checked.
- FAR and OSR per zone were unverified. Now checked for ย.10.
- OSM heights might be sparse. Confirmed: about 11%.
- Corner and two-road plots not modelled. Still true; see 12.

## Pattern worth stating in the write-up
The AI was reliable on individual rules it was asked about and
unreliable on how rules combine. Misses 6, 7, 8 and 11 are all the
same mistake: treating each rule as a separate cut instead of asking
which class a design lands in and what that class then triggers.

## Second review (an outside AI critique of the first-draft docs), 2 Dec late

Accepted, fixed in LLD.md
16. toLocal used round constants (111320, 110540). At Bangkok's
    latitude that is 9 cm out per 100 m. The AI had written "well under
    a centimetre". Replaced with the WGS84 series at lat0.
17. Strip-based setbacks left a notch at reflex corners of L-shaped
    plots. Added discs at reflex vertices.
18. "Subdivide to a 2 m grid, then earcut" could not work: earcut adds
    no interior points. Replaced with exact partition into planar pieces.
19. Envelope capacity ignored ground-coverage limits and read like a
    buildable figure. Now capped and labelled an upper bound.
20. A rectangle tower can leave a tapered plot. Plates are now clipped
    to the footprint.

Rejected, with reasons
- "Use UTM 47N": its grid scale here is about 0.99992, so it is 8 mm
  short per 100 m. Worse than the fix above.
- "Swap polygon-clipping for a Clipper offset": an offset takes one
  distance; front, side and rear distances differ.
- "Front setback for a high-rise is MR 55 only, because the public road
  serves as the fire road": contradicts Amogh's reading of MR 33 (6 m
  from every boundary). The critique also had the arithmetic backwards.
  Keep 6 m unless the Thai text says the road side is exempt.
- "The 2013 plan caps FAR by road width in commercial zones": no clause
  cited, zones not ours. Not adopted. ย.10's road conditions are in RULES.md.
- "Vanegas et al. 2012 formalises envelope clipping": those papers are
  about parcel subdivision and inverse procedural modelling. Not added.

Already fixed before this review: Overpass replaced by tile roads.
The reviewer was reading the first draft.

## Third review (independent adversarial audit PDF), 3 Dec

Accepted
21. MR 55 cl. 33 measures open space against the LARGEST FLOOR AREA.
    The AI wrote "of the plot" and cited the wrong clause; the plot-area
    test is MR 33 cl. 6 (and 10% for non-residential, not 30% for all).
22. MR 33 cl. 3 (fire road) and cl. 4 (6 m to other land and to the
    public road) are separate duties. A setback proves only cl. 4.
23. MR 55 cl. 41 branches by building category; the AI applied the
    6 m-from-centre rule to everything.
24. MR 55 cl. 50 is 2 m up to 9 m and 3 m above; solid walls differ.
25. MR 68 (2020) changed clause 44 on rooftop structures. Nobody had
    read it. It bears directly on miss 3 (lift overrun) and on whether
    an 8-storey building fits under 23 m.
26. "Every rule is a cut" was wrong framing. Only setbacks and the
    height line shape the space; FAR, open space and access do not.
27. MR 33 cl. 2 needs a continuous route to another qualifying road.
28. Research overreach: Building-GAN does not enforce FAR; CoMa was
    cited by its dataset name; Knowles is an analogy, not a source.
29. The page read like a compliance tool. Now labelled a teaching model.

Already fixed before this audit (it read the first draft)
- "Fit" ignoring road access; class as a toggle; 3.5 m floors;
  extra-large missing; Overpass; projection constants.

Settled by this audit
- The earlier reviewer's claim that a high-rise front setback follows
  MR 55 only is wrong: cl. 4 names the public road. 6 m stays.

Not adopted
- "No map, no zoning lookup, no worker": true, and expected. Nothing is
  built yet; the page is an explainer for the build.

## Fourth review (terminal session, against the repo docs), 3 Dec
30. Research page led with papers and gave the legal texts no entry.
    Primary texts now come first.
31. Case B claimed 9,996 m2 of flats on the soi and ignored parking.
    With parking inside the building and counted toward 9,999 m2, the
    flats come to roughly 8,000 m2. Marked RECHECK.
32. The road-setback rule text was simplified. Now gives both branches.
33. Bangkok needs 30% of the plot open even for smaller housing. The
    audit's "largest floor" reading of MR 55 is right nationally; the
    BMA ordinance is stricter. The model takes the stricter one.
Note: the repo docs are now ahead of this artifact on the station
exemption, office and hotel parking, and side and rear distances.
The repo is the source of truth.

## Data pass (Agent 8a), 3 Dec about 01:00 IST
34. The research agent's coverage figures (11.5% levels, 6.9% height) do not reproduce.
    Re-measured over the wider demo bbox: 10.9% have levels and 1.5% have a height tag.
    Within 300 m of Soi 39, only 3 of 342 buildings (0.9%) have any height.
    Overture adds no heights here: all 254 Overture heights come from OSM.
35. Map-tile building ids are not OSM ids. OpenFreeMap merges every building with the same
    render_height into one MultiPolygon, so heights are joined by location, not by id.

## Skeleton review (Amogh, in the browser), 3 Dec about 01:30 IST
36. The skeleton showed green passes for inputs it never evaluated. The stub worker
    echoed the hand-made Case A fixture, re-anchored at whatever plot was drawn. The
    side panel listed that fixture's checks (pass, pass, ...) for a plot no rule had
    been run on, and the map drew Case A's 40 x 60 m floors whatever shape was drawn.
    The agent's report called this "stubbed", but nobody flagged that a stub must
    never look like a verdict. Caught by Amogh drawing a real plot.
    Fix: the stub now returns no designs, no checks and no footprint. The panel shows
    "Engine not connected yet. Nothing is computed from your plot" until the real
    engine replaces it (ENGINE_IS_STUB in src/state/store.ts).
37. Designs were not clipped to the plot. Nothing stopped a design from being drawn
    outside the buildable footprint. Fix: a render-time guard in MapView clips every
    floor to output.footprint, and draws nothing when there is no footprint. This
    holds whatever the engine returns.
38. Clicking one edge of a near-straight frontage picked only that segment. A real
    frontage drawn with an extra vertex is one road side. Fix: edges within 15
    degrees of the clicked edge are grouped (as LLD classifyEdges says) and the whole
    group is highlighted. The road line runs end to end along the group.

## Connecting the real engine, 3 Dec about 02:00 IST
39. The skeleton store sent the clicked plot edge as `Road.line`, but types.ts says
    the road CENTRELINE. Unfixed, every height line would have been 2 x (w/2) = w
    metres too low. Fixed in store.ts: the frontage chord moved out by half the width.
40. Station distance was never wired: `nearestStationM` stayed null, so an office
    over 10,000 m2 on a 10 m road read "manual", never "fail". The bundled stations
    now feed the input (nearest platform, ข้อ 37).
41. All 81 new engine tests passed on the first run. Looking at the real output
    anyway found two things no test covered: 1.2 to 1.6 s per compute (too slow for
    live dragging; now about 50 to 200 ms in Node by ranking cheap area estimates and
    clipping only the best), and a design B that was a 33 to 35 floor pencil tower.
42. Floating point at a cap: candidates sized to exactly 10,000 m2 came back about
    0.0003 m2 over after exact clipping and silently failed the office condition, so
    the lower, better design was never offered. Fixed with a 0.05 m2 margin under
    every floor-area cap.
43. The spec's design B ("most planted ground within 10% of A's area") picks a
    35-floor, 286 m2-plate office tower when the site caps offices at 10,000 m2. It is
    legal under every rule we model, but no real building. No document sets a minimum
    plate or slenderness. Open question for Amogh, not fixed.
44. A first test plot of 1,157 m2 cannot exceed 10,000 m2 at FAR 8, so the "office
    over 10,000 m2" check could not even arise on it. The scenario needs a plot over
    1,250 m2.

## The one-commit engine, and the proof night (3 Dec, about 02:00 to 05:00 IST)
45. The engine was written and shipped in ONE commit (0338b3e) before Amogh's
    module-by-module rules arrived, and before he answered the 5 open decisions.
    The agent took its own recommendations as defaults, never ran the tests red
    first, and did not stop after "checks". Tests passing first time was read as
    a good sign; it was the warning sign. Amogh chose "keep it, prove it" (option B).
46. Mutation proof found that 4 of 7 modules could be broken with one line and
    still pass every test: footprint (no reflex-corner test), floor slices (no
    capacity test), checks (no test of which distance a row measures), compute (no
    test of where the result lands on the map). The design search's first
    mutation was a no-op: the search only evaluates near-top candidates, so the
    tie-break band it widened never mattered. Missing tests were added each time.
47. The new footprint test exposed a real bug present since the first commit: the
    disc cut at a reflex corner was an INSCRIBED 16-gon, so the footprint came
    within 2.94 m of a 3 m line (5.88 of 6). Every L-plot design failed its own
    clearance check and L-plots got "no legal design". Fixed (circumscribed).
48. The fire ring (decision 3) failed on the first real plot drawn on the live
    site: polygon-clipping throws "Unable to complete output ring" when the
    ring's outer edge lies exactly on the plot boundary (a building at exactly
    6 m), which is the normal case for an optimised design. The check fell back
    to "manual" as specified, and the search then offered that design as A.
    Rectangles aligned to the axes did not trigger it, so the synthetic tests
    missed it; only a rotated real plot did. Fixed; regression test uses the plot
    drawn on Soi 39.
49. Two of the agent's own new tests were wrong before the code was: a binding
    assertion (10,080 > 9,999 binds "class", not "envelope") and "B has at least
    A's planted ground" (B is the most planted OTHER design). Both were caught by
    running them against hand arithmetic, and corrected in the test, not the code.
50. The golden cases at the 3 m overrun (commit 188788a, branch cases-overrun-3m,
    "AWAITING APPROVAL, do not merge") were reported to Amogh as unmerged for a
    whole day while they were inside night-work and served by production
    (b998677). The agent made its next commit (859db5e) with the cases branch
    checked out, so night-work grew from the unapproved commit. Every report
    checked only "is it merged into main", never "is it an ancestor of the branch
    I am on and of what production serves". Found only when Amogh asked for the
    diff of the branch against night-work and it was empty. Fix: every report
    now opens with a state block (scripts/state.sh): production hash and branch,
    each branch's head and whether it is contained in night-work and in main,
    CI on the branch head, and uncommitted or unpushed work.

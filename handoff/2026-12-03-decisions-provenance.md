# Decision provenance, from the session transcript

Source: transcript 63c41d0d (timestamps are UTC as stored; IST = UTC + 5:30), repo
~/Projects/gm-assignment (night-work, origin/review-findings), and
~/Projects/bangkok-envelope-docs (docs-pass). "Owner" = the project owner's own
messages. "Builder" = assistant messages of this session (including its subagents'
work only where an assistant message states it). Quotes are verbatim, under 25 words.

Note on the artifact: D1 to D13 were not written in this session. The owner's artifact
was read at 18:17:35 (D2 and D4 "Pending"; D7 to D13 absent) and again at 19:03:14 after
the owner said "read this artifact again. it is updated now" (19:02:59), by which time
D2, D4 and D7 to D13 existed. Where the artifact holds a choice the builder proposed
earlier in this transcript, the artifact text is taken as the owner's ruling.

Note on docs-pass: bangkok-envelope-docs rewrote DECISIONS.md as 32 entries with a
"Who decided" field. Where that field disagrees with the transcript it is flagged
("docs-pass says ...").

## Table

| # | Where recorded | Decision (short) | Attribution | Evidence |
|---|---|---|---|---|
| 1 | DECISIONS D1; docs-pass 9 | 3D surroundings: option 3 (OSM boxes, photoreal toggle if time), built as option 1 | proposed by the builder, overruled by me. Proposed: OSM boxes only. Chosen: option 3 built as 1 | Proposal 17:42:24 (AskUserQuestion): "OSM boxes (Recommended)"; option 3 offered as "add a photoreal toggle only if time is left on Friday". Owner rejected the question 18:15:49. Ruling: artifact at 18:17:35, "Decision: option 3, built as option 1 until Friday afternoon." docs-pass says "AI proposal, accepted". |
| 2 | DECISIONS D2; docs-pass 4 | Building class is an output, never picked | proposed by the builder, accepted by me | Proposal 18:20:36: "Building class shouldn't be a user input... so it's an output." (miss 8). Ruling: artifact D2 at 19:03:14, "Class is never picked". D2's "(Changed after Amogh's check, miss 8)" is contradicted: miss 8 first appears in the builder's message. docs-pass says "AI proposal, overruled". |
| 3 | DECISIONS D2 (uses) | Uses offered: condo, office, hotel | proposed by the builder, overruled by me. Proposed: condo only (17:42), then condo + hotel (18:20). Chosen: condo, office, hotel | 17:42:24: "Condo only, deep (Recommended)"; 18:20:41: "Condo + hotel (Recommended)". Ruling: artifact D2 19:03:14, "The user picks a USE (condo, office, hotel)." Later superseded by row 21. |
| 4 | DECISIONS D3; docs-pass 6 | Use the 2013 plan in force; note the mid-2027 revision | NOT FOUND IN THIS SESSION | Already in the artifact at 18:17:35. No assistant message proposes it; the builder only listed "which Comprehensive Plan is in force" as a research question (17:42:20). docs-pass says "AI proposal, accepted". |
| 5 | DECISIONS D4; docs-pass 5 | Zone ย.10; demo area Soi 31/33/39 and BTS Phrom Phong | proposed by the builder, accepted by me | D4 was "Pending the research agent's recommendation" at 18:17:35. Proposal 18:20:36: "Demo area: Soi 31, 33, 39 and BTS Phrom Phong all fall in ย.10". Ruling: artifact D4 filled in (19:03:14). The recommendation originates in research/regulations.md §5 (builder's research subagent). |
| 6 | DECISIONS D5; docs-pass 3 (consequence) | Engine before map | proposed by the builder, accepted by me | Proposal 17:42:20: "Thu: The geometry engine ... tested against hand-worked numbers. Then the map and 3D." Ruling: artifact D5 at 18:17:35, same reasoning ("the reviewers will test it"). Acceptance is only via the artifact. |
| 7 | DECISIONS D6 (original) | Corner/two-road plots: "not supported yet" | NOT FOUND IN THIS SESSION | Already in the artifact at 18:17:35; no builder proposal before it. |
| 8 | DECISIONS D6 (updated); docs-pass 15; review decision 1; commits 1edbc8f, 2c4a496, df4602d | Corner/two-road plots computed conservatively, height check "needs review" | decided by me | 22:25:12: "Corner and two-road plots are no longer blocked: compute conservatively". No prior builder proposal (20:21:48 listed "no corner plots" under Not done). The D6 text edit itself: builder 09:11:23 "May I update it?", owner 09:26:20 "Yes: update DECISIONS.md D6". |
| 9 | DECISIONS D7; docs-pass 7 | Extra-large buildings in scope | proposed by the builder, accepted by me | Proposal 18:20:36: "Buildings of 10,000 m² or more are marked 'out of scope', but in ย.10 they're the normal case." Ruling: artifact D7 (19:03:14). docs-pass says "AI proposal, overruled (AI-MISSES 6)": the overruled AI was the research, and the fix came from this builder. |
| 10 | DECISIONS D8; docs-pass 20 | Both designs from the one checked search | proposed by the builder, accepted by me | Proposal 18:20:36: "Both designs should come from the search that runs every check." Ruling: artifact D8 (19:03:14). docs-pass says "overruled (AI-MISSES 11)". |
| 11 | DECISIONS D9 | Parking and planted ground modelled as two numbers | proposed by the builder, accepted by me | Proposal 18:20:36 misses 4 and 9 ("Parking is left out, but it's about 25% of the floor area"); 18:20:41 "Yes, all of them (Recommended)". Ruling: artifact D9 (19:03:14). |
| 12 | DECISIONS D10; docs-pass 12 | Roads from map tiles, not live Overpass | proposed by the builder, accepted by me | Proposal 18:20:36: "Don't depend on the live road API (Overpass) ... The road lines are already in the map tiles." Ruling: artifact D10. docs-pass says "overruled (AI-MISSES 14)". |
| 13 | DECISIONS D11; docs-pass 10 | Bundle a height file; mark estimated buildings | proposed by the builder, overruled by me. Proposed: try Google 3D first. Chosen: OSM heights bundled, estimates marked | 18:20:41: "Try Google 3D, fall back (Recommended)". Ruling: artifact D11 (19:03:14), "Bundle a small height file for the demo area". docs-pass says "AI proposal, accepted". |
| 14 | DECISIONS D12; docs-pass 11 | Bundle only the zoning slice, credit the source | proposed by the builder, accepted by me | Proposal 18:20:36: "The zoning map file has no licence. Bundle only the slice we need and credit the source." Ruling: artifact D12. docs-pass says the licence gap "was caught by Amogh": contradicted. |
| 15 | DECISIONS D13; docs-pass 32 | Deploy at assignment.amoghbajpai.com on Vercel | decided by me | 18:17:23: "deploy on assignment.amoghbajpai.com." No earlier builder proposal. docs-pass says "Not recorded". |
| 16 | AI-MISSES 45; NIGHT-REPORT; docs-pass 24 | Keep the first engine and prove it (option B) | proposed by the builder, overruled by me. Proposed: option A (rebuild module by module). Chosen: B with proof | 20:25:20: "Option A is what I'd do: Keep it as a draft and redo it under your rules." Ruling 20:31:09: "Decision: option B with proof. Do not rebuild the engine." |
| 17 | Night decision 1; rules.json overrun note ("decided by Amogh"); e508d3c; docs-pass 17 | Lift overrun 3 m | proposed by the builder, overruled by me. Proposed: 1.5 m. Chosen: 3 m | 19:22:19: "Lift overrun: 1.5 m or 3 m? ... [1.5 m, as a visible setting]". Ruling 20:31:09: "1. Overrun 3 m." |
| 18 | Night decision 2; review decision 6; rules.json parkingBasis note; docs-pass 18 | Parking rate on non-parking floor area | proposed by the builder, overruled by me. Proposed: total floor area. Chosen: non-parking floor area | 19:22:19: "[total floor area: it's stricter and matches your Case A]"; 20:25:20 "I had recommended total." Rulings 20:31:09: "2. Parking on non-parking floor area, status ASSUMED."; 22:25:12 "6. Parking basis is non-parking floor area everywhere". |
| 19 | Night decision 3; rules.json plantedMayOverlapFireRoad; docs-pass 19 | Planted ground may not overlap the fire road | proposed by the builder, accepted by me | 19:22:19: "[No overlap. A fire road must be a hard, drivable surface]". Ruling 20:31:09: "3. Planted ground may not overlap the fire road." docs-pass calls this "an AI default, kept": the owner ruled it explicitly. |
| 20 | Night decision 3; rules.json fireRoadGround; 206d22a, 87274ad | Fire-road ground is a 6 m ring round the building | proposed by the builder, overruled by me. Proposed: widthTimesFrontage. Chosen: ringRoundBuilding | 20:25:20 proposed line: "fireRoadGround" ... "value": "widthTimesFrontage". Ruling 20:31:09: "with fireRoadGround 'ringRoundBuilding'". |
| 21 | Night decision 4; review decision 7; rules.json Z10-USE-HOTEL note; docs-pass 21 | Hotels out of scope | proposed by the builder, overruled by me. Proposed: keep hotels at 30% open space. Chosen: remove hotels | 19:22:19: "Hotel open space: treated like housing (30%) ... [Keep 30%; it's the conservative choice]". Ruling 20:31:09: "4. Hotel: remove it from the Use menu and the search." |
| 22 | Night decision 5 | Keep blocking plots outside the area or across zones | proposed by the builder, accepted by me | 19:22:19: "Two missing errors: 'plot outside the demo area' and 'plot straddles two zones' ... [Add them]". Ruling 20:31:09: "5. Keep blocking plots outside the area or across zones." |
| 23 | rules.json (206d22a), NIGHT-REPORT | The six legal-reading parameter lines | proposed by the builder, accepted by me (fireRoadGround value changed, row 20) | 20:25:20: "Lines to add inside 'parameters'". Ruling 20:31:09: "rules.json: add exactly your six parameter lines". |
| 24 | rules.json overrunPosition; review decision 2 (first half); docs-pass 17 | Overrun placed over the whole top floor | proposed by the builder, accepted by me | 20:25:20 proposed: "overrunPosition" ... "value": "wholeTopFloor". Ruling 22:25:12: "2. Overrun stays over the whole top floor for the height check." docs-pass says "set by an AI session in 87274ad and kept": the owner ruled it explicitly. |
| 25 | 188788a ("AWAITING APPROVAL"); NIGHT-REPORT | 3 m golden cases on branch cases-overrun-3m, not merged | decided by me | 20:31:09: "put the changes for decision 1 on a branch 'cases-overrun-3m' ... Do not merge it." |
| 26 | docs-pass 8; NIGHT-REPORT D | Sloped allowed space with deck.gl, three.js fallback after 90 min | decided by me | 20:31:09: "Read the installed deck.gl docs first. Timebox 90 minutes, then fall back to a three.js custom layer." (deck.gl was already named in the artifact's PIPELINE.md.) |
| 27 | e508d3c; NIGHT-REPORT addendum | rules.json overrun value 1.5 to 3 | proposed by the builder, accepted by me | 20:51:17: "Overrun default ... The fix is one line (overrun value to 3)". Ruling 21:18:44: "2. Permitted: set the overrun default in rules.json to 3." |
| 28 | e508d3c; rules.json Z10-USE-HOTEL note | Hotel "out of scope" note text | proposed by the builder, accepted by me | 20:51:17: "Hotel: add a note line to Z10-USE-HOTEL marking it out of scope." Ruling 21:18:44: "3. Permitted: add the out-of-scope note line". |
| 29 | Night "decision 4" in a4a9c72; NIGHT-REPORT Q1 | Slice height includes the overrun (keep the code) | decided by me | Builder asked without choosing, 20:51:17: "Slice height ... Which is right?" (NIGHT-REPORT: "I changed neither"). Ruling 21:18:44: "4. Slice height: keep the code". |
| 30 | Night "decision 5" (0d83518); rules.json minFloorPlate/maxSlenderness notes; docs-pass 23 | Min floor plate 400 m², max slenderness 8:1, labelled DESIGN ASSUMPTION, NOT LAW | decided by me | Builder only asked, 20:51:17: "Do you want a minimum floor plate or slenderness rule?" (no values). Ruling 21:18:44: "minimum floor plate 400 m2, maximum height to narrowest plate width 8:1". |
| 31 | Night "decision 6" (b31ad09) | Delete the two unused output fixtures | decided by me | Builder asked, 20:51:17: "Update them or delete them?" Ruling 21:18:44: "6. Delete the two unused fixture files." |
| 32 | Night "decision 7" (12b300f); docs-pass 22 | Two kinds of manual: needs review vs disqualified | decided by me | Builder asked, 20:51:17: "should a design whose planted ground couldn't be calculated be allowed to become A or B?" Ruling 21:18:44: "Manual because a calculation failed or threw: the candidate is disqualified". |
| 33 | NIGHT-REPORT addendum (d) | Unit-count input for condos (later replaced, row 36) | decided by me | 21:18:44: "d. Add a unit-count input for condos so parking is computed". |
| 34 | 4bf8f2f; docs-pass 25 (part) | Deploy only a committed, pushed commit; print its hash | decided by me | 21:35:04: "never deploy a working tree. Deploy only a committed, pushed commit". The builder had disclosed the working-tree deploy at 21:28:47 but proposed no rule. |
| 35 | Block 2 commits | Class line: strictly under 10,000 on the unrounded value; displays rounded so never shown over a limit | decided by me | 21:35:04: "the legal test is total floor area strictly under 10,000 on the unrounded value". |
| 36 | Block 3; REVIEW-FIXES ruling 4 | "Average flat size" replaces "Number of flats" | decided by me | 21:35:04: "Replace 'Number of flats' with 'Average flat size (m2)'." Builder had only flagged (21:28:47) "The same count applies to designs A and B". |
| 37 | b998677 | Delete make_fixtures.cjs, input.cases.json, parseOutputJson | proposed by the builder, accepted by me | 21:28:47: "Nothing uses them now; delete them as well?" Ruling 21:35:04: "5. Housekeeping. Delete scripts/make_fixtures.cjs". |
| 38 | b998677; rules.json overrun note | Overrun note: 3 m decided 3 Dec, MR 68 open | proposed by the builder, accepted by me | 21:28:47: "The parameter's old note ... is now out of date". Ruling 21:35:04: "Permitted: update the overrun parameter's note in rules.json to say 3 m". |
| 39 | b998677 | Disqualified candidates shown as a count with reasons | decided by me | Builder listed it as not done, 21:28:47: "Disqualified candidates are logged, not shown in the panel." Ruling 21:35:04: "Show disqualified candidates in the panel as a count with reasons." |
| 40 | docs-pass 22 | Four status treatments: pass, fail, needs review, off | decided by me | 21:35:04: "four distinct treatments for pass, fail, needs review and off". |
| 41 | 8e3b6a0, 29663d3 | CI triggers include night-work and pull requests; work through blocks without stopping | decided by me | 21:56:26: "its triggers include night-work and pull requests, not only main." |
| 42 | Review decision 1 (1edbc8f); docs-pass 14 | Height line = lowest over every public road; mark several road edges; warn on an unmarked mapped road | decided by me | 22:25:12: "Height line: the lowest limit over every public road touching or near the plot." The builder's own call had been narrower (CHALLENGE.md C.13: "model the chosen frontage road. If OSM shows a nearer public road, warn."). |
| 43 | Review decision 2 (008963c) | Roof deck must fit beside a lift core; core size a design-assumption parameter | decided by me | 22:25:12: "a clear 10 x 10 m square must fit inside the top floor plate as well as a lift core." |
| 44 | Review decision 3 (caa26da); docs-pass 16 | Frontage = straight line between the group's ends, one shared function | decided by me | 22:25:12: "Frontage length: straight-line distance between the two ends of the grouped frontage." |
| 45 | Review decision 4 | Planted share = half of the OSR requirement, value made explicit | decided by me | 22:25:12: "Planted share: half of the OSR requirement (4% of floor area)." |
| 46 | Review decision 5 (03e9640); docs-pass 18 | 2,000 m² parking line on total building area, ASSUMED | decided by me | 22:25:12: "The 2,000 m2 parking threshold is measured on total building area, status ASSUMED." |
| 47 | Review decision 7 (f6636a5) | Hotel screen says "out of scope", never "no design passes" | decided by me | 22:25:12: "Hotels: the screen says 'out of scope', never 'no design passes'." |
| 48 | REVIEW-FIXES ("no ratchet; deployed from green CI") | No test ratchet; CI fully green before any deploy | proposed by the builder, overruled by me. Proposed: ratchet on a checked-in failing list. Chosen: fully green CI | 06:18:41: "I wrote a ratchet: CI passes only if the failing tests exactly match a checked-in list." Ruling 06:39:08: "No ratchet: discard test-ratchet.mjs and still-red.txt." |
| 49 | REVIEW-FIXES ruling 1 (2c4a496) | M5 test asserts decision 1 | decided by me | Builder asked, 06:18:41: "Which wins?" Ruling 06:39:08: "M5: decision 1 wins." |
| 50 | REVIEW-FIXES ruling 2 (10db9cc) | F2 app-path test asserts warning, needs review, no pass label | decided by me | 06:39:08: "assert that when the map tiles show a road near an unmarked edge, the app warns". |
| 51 | REVIEW-FIXES ruling 3 (a37bc7f) | F1 (400 flats): less parking provided than required fails | decided by me | 06:39:08: "(a) a design with less parking provided than required fails". |
| 52 | REVIEW-FIXES ruling 4(b) (f687d40) | F1 (150 flats): parking provided equals required | proposed by the builder, accepted by me | 06:46:58: "or (b) becomes 'with an average flat size, parking provided always equals parking required'". Ruling 06:58:00: "Take option (b), plus an input bound." |
| 53 | rules.json minAvgFlatSize note; 6a4acc5 | Average flat size at least 20 m², DESIGN ASSUMPTION, NOT LAW | proposed by the builder, overruled by me. Proposed: a legal minimum "say 60 m²". Chosen: 20 m², design assumption | 06:46:58: "a smallest legal flat size, say 60 m², below which the engine refuses". Ruling 06:58:00: "minAvgFlatSize = 20, status 'DESIGN ASSUMPTION, NOT LAW'". |
| 54 | REVIEW-FIXES ruling 5 (4f5ab47) | M10 test asserts nothing is dropped at 17 degrees | decided by me | Builder stated a fact only, 06:18:41: "M10 assumes candidates are dropped at 17°. After M1, none are." Ruling 06:39:08: "M10: replace with an assertion that no candidate is dropped at 17 degrees." |
| 55 | REVIEW-FIXES ruling 6; rules.json liftCoreArea note (bc3bbf6) | liftCoreArea 50 m² | proposed by the builder, overruled by me. Proposed: 40 m² (placeholder). Chosen: 50 m² | 06:18:41: "40 is a placeholder, so pick your own value." Ruling 06:39:08: "Roof deck: liftCoreArea is 50 m2." |
| 56 | bc3bbf6; REVIEW-FIXES | plantedShareBasis renamed halfOfOsrRequirement | proposed by the builder, accepted by me | REVIEW-FIXES (5c2707e): "A value such as 'halfOfOsrRequirement' ... cannot be read two ways"; 06:18:41 "I suggested a clearer value". Ruling 06:39:08: "rename plantedShareBasis's value to 'halfOfOsrRequirement'". |
| 57 | bc3bbf6; rules.json parkingBasis note | Correct the stale parkingBasis note | proposed by the builder, accepted by me | 06:18:41: "The parkingBasis note is stale". Ruling 06:39:08: "correct the stale parkingBasis note." |
| 58 | STATUS.md ("18 of 19 per-rule keys are read") | Read the unread per-rule keys; remove none | decided by me | Builder offered both, 06:18:41: "Read or remove each one." Ruling 06:39:08: "make the engine read them instead of hard-coding ... Remove none." |
| 59 | STATUS.md; REVIEW-FIXES ruling 2 | 3 m golden cases approved as they stand | proposed by the builder, accepted by me | 06:46:58: "Do you approve the cases as they stand?" Ruling 06:58:00: "Cases. Approved as they stand in night-work". |
| 60 | REVIEW-FIXES ruling 2(a) | T-ov-8 swap: restore only if its intent is uncovered | decided by me | 06:58:00: "If T-ov-8's intent is no longer covered, restore that coverage." The builder then concluded "I restored nothing" (07:14:52); the owner never addressed that conclusion. |
| 61 | REVIEW-FIXES ruling 2(b) (c0b7f03) | Case D redesigned to fail only the office road rule | decided by me | Builder only flagged the flaw, 06:46:58: "Case D's 33 m design would breach its 32 m height line". Ruling 06:58:00: "change Case D's design so it satisfies every rule except the 12 m road condition". |
| 62 | 75ea119; docs-pass 23 | A result resting on a design assumption says so on its row | decided by me | 06:58:00: "Any row that passes because of a design assumption shows it on the row". |
| 63 | 4c51f77 (scripts/state.sh); docs-pass 25 | Every report starts with a state block | decided by me | 06:58:00: "Every report from now on starts with a state block". |
| 64 | 7f1c8ce, 4f8f3e8; STATUS.md | Cases C-height and E get smaller plates; planted ground kept in the test | proposed by the builder, accepted by me | 07:14:52: "The fix is to give both designs a smaller plate ... May I edit the C-height and E designs". Ruling 07:54:32: "Give each a smaller plate ... Keep planted ground in that test." |
| 65 | ea84d33; STATUS.md; docs-pass 25 | Deploy guard: smoke test, preview first, automatic rollback | decided by me | 07:54:32: "deploy to a preview URL first, run the smoke test against it ... roll back ... automatically". The builder had only noted (07:14:52) a Playwright run "would have caught it". |
| 66 | 85ee153; STATUS.md | Road warnings only for public-road classes; "Not a public road" control | decided by me | 07:54:32: "Only classes that can be a public road should trigger the warning". (The class list itself was the builder's, 09:11:23.) |
| 67 | 78e5e55; STATUS question 1; docs-pass 27 | Design A is the true maximum; ties within 1 m² go to the lower | proposed by the builder, overruled by me. Proposed: lowest design within 2% of the most floor area. Chosen: true maximum | 20:21:48 assumption 11: "Design A is the lowest building within 2% of the most floor area." Ruling 09:26:20: "Design A is the true maximum floor area." |

Note (4 Dec): row 67's "true maximum" was wrong. Design A is the largest design this search found; on 172 random test plots measured against an extended finer search the worst was 24.1% smaller (AI-MISSES 51, DECISIONS D8). The quotes above are left as they were said.

| 68 | df4602d; STATUS "Not done" | Fix the types.ts "30 m road" comment; delete throwaway/render-loop-proof | proposed by the builder, accepted by me | 09:11:23: "The comment in types.ts still says the office rule needs a '30 m road'"; "Say if you want it deleted." Ruling 09:26:20: "fix the '30 m road' comment in types.ts, delete throwaway/render-loop-proof." |
| 69 | d924861; STATUS Pillar 1; docs-pass 29 | Opening example is a clean plot with no road warning (became Soi 35) | decided by me | 09:26:20: "Find a plot in the demo area, inside zone ย.10, fronting a soi under 10 m, with no other mapped road". The Soi 35 location came from the builder's search (10:29:53); the owner did not rule on the location itself. |
| 70 | f55307b, 6542c8b; docs-pass 30 | A mapped road through the plot blocks the result until confirmed | proposed by the builder, accepted by me (implicitly) | 10:12:45: "A mapped road through the plot blocks the result until you confirm it is not a public road." Ruling 10:37:39 keeps the block and moves the plot "without being crossed by it". No explicit owner yes. docs-pass says "Amogh (pillar 1c work list)". |
| 71 | 6df91ac; PRESETS.md; docs-pass 31 | Soi 39 example moved south, renamed "second road alongside" | proposed by the builder, accepted by me | 10:12:45: "(a) move it south so it only borders Phrom Sak". Ruling 10:37:39: "Soi 39: move the plot south so it borders Soi Phrom Sak without being crossed by it." docs-pass says "Amogh (ruling)". |
| 72 | 1c6791e, 26f0faa; rules.json bMin* notes; docs-pass 28 | A/B minimum difference: 2 floors, 10% planted, 10% plate | decided by me | Builder asked without proposing, 10:29:53: "The A/B minimum difference ... still needs a threshold from you." Ruling 10:37:39: "Design B is shown only if it differs from A in at least one of". |
| 73 | 6df91ac | Each example says its road width is assumed, not surveyed | decided by me | 10:37:39: "Each example's description says its road width is assumed for the example, not surveyed." |
| 74 | docs-pass 1 | Rules as data (rules.json, Zod) | NOT FOUND IN THIS SESSION | In the artifact HLD/LLD at 18:17:35; no builder proposal or owner ruling in the transcript. |
| 75 | docs-pass 2 | No backend; static build | NOT FOUND IN THIS SESSION | Same as row 74. |
| 76 | docs-pass 3 | Engine separate from the UI, run in a Web Worker | NOT FOUND IN THIS SESSION | Same as row 74. |
| 77 | docs-pass 13 | Road width typed or confirmed by the user | NOT FOUND IN THIS SESSION | Same as row 74 (D10 adds "the user confirms the width", also artifact text). |
| 78 | docs-pass 26 | Independent review in a fresh session | NOT FOUND IN THIS SESSION | Planned in the artifact's LIFECYCLE.md. The reviewer session is not in this transcript; the owner only announced its result (22:25:12: "The independent review is on branch review-findings"). |

## Recorded builder choices the owner never ruled on

None of the four categories fits these. They are recorded in the repo, but the owner
never accepted or rejected them in the transcript. They are not counted below.

| Where recorded | Choice | Evidence |
|---|---|---|
| STATUS.md "Deviation from the ruling" | deploy.sh tests a clean build, not the preview URL | Builder 09:11:23: "it can't test the preview URL itself, because Vercel puts those behind a login." Not addressed in 09:26:20 or later. |
| STATUS.md known gaps | R-33-cl3 mayUseRoadSideSetback left unread | Builder 06:46:58: "stays unread ... which is a legal reading." No ruling. |
| docs-pass 29 | The specific Soi 35 plot | Builder 10:29:53; no owner comment on the location. |
| Builder report 09:11 (moment 1) | The unconstrained block drawn at 136 m | 09:11:23: "That height is a display choice of mine, not a rule." No ruling. |

## Counts (rows 1 to 78)

- decided by me: 35
- proposed by the builder, accepted by me: 24 (row 70 implicitly)
- proposed by the builder, overruled by me: 12 (rows 1, 3, 13, 16, 17, 18, 20, 21, 48, 53, 55, 67)
- NOT FOUND IN THIS SESSION: 7 (rows 4, 7, 74, 75, 76, 77, 78)
- Unruled builder choices (separate table): 4

## Claims in the repo that the transcript contradicts

- DECISIONS D2 "(Changed after Amogh's check, miss 8)", the AI-MISSES 1-15 header
  "Caught by: Amogh, reading CP2556, MR 33, MR 55 and the zoning map directly", and
  docs-pass AI-WORKFLOW "Amogh read CP2556, MR 33 and MR 55 himself": in the transcript
  the builder downloaded and read those texts (18:18:23 onward), wrote CHALLENGE.md
  (18:20:15) and reported misses 1-15 (18:20:36: "I've checked the research against the
  Thai legal texts myself"). No owner message reports reading them.
- docs-pass entries 7, 10 (D11), 12, 20 say "AI proposal, overruled": the fix was proposed
  by this builder and accepted by the owner; only the earlier research AI was overruled.
- docs-pass 18, 21 credit Amogh alone: correct as rulings, but each overruled an explicit
  builder recommendation (total floor area; keep hotels at 30%).
- docs-pass 31 and 30 credit Amogh: the builder proposed both; the owner accepted.
- docs-pass 32 says "Not recorded": the owner set it at 18:17:23.

# AI-MISSES.md: who caught each miss

Source file: docs/AI-MISSES.md on night-work (223 lines). The docs-pass copy in
~/Projects/bangkok-envelope-docs is byte-identical (`diff` shows no difference), but
docs-pass docs/AI-WORKFLOW.md has its own "Caught by" table. Where it disagrees with
the transcript, that is noted below.

Timestamps are UTC as stored in transcript 63c41d0d (IST = UTC + 5:30).

No AI-MISSES row matches a finding on origin/review-findings (docs/review/findings.md:
F1-F3, F5, M1-M10, R1, P1-P3). Those findings are recorded in REVIEW-FIXES.md, not in
AI-MISSES.md. No other review branch exists on origin.

## Table

| Miss | Caught by | Evidence |
|---|---|---|
| 1 Roof deck 10 x 10 m (MR 33 cl. 29) | the builder session, on its own check | Builder fetched and read MR 33/MR 55/CP2556 from 18:18:23 and wrote CHALLENGE.md (Write at 18:20:15, commit e06f04e). 18:20:36: "A high-rise needs a clear 10 × 10 m roof deck (MR33 ข้อ 29)." The owner had asked (18:17:23) to "challenge the research", but no owner message reports finding it. The header crediting Amogh is contradicted. |
| 2 2021 amendment (fire-engine pad, ambulance bay) | the builder session, on its own check | 18:20:36: "The 2021 amendment requires a 3 × 10 m fire-engine pad and an ambulance bay." |
| 3 Height to the highest part; overrun counts | the builder session, on its own check | 18:20:36: "Height is measured to the highest part of the building, so the lift overrun counts." |
| 4 Open-air parking is open space, not planted | the builder session, on its own check | 18:20:36: "Open-air parking counts as open space but not as planted ground". |
| 5 ย.10 hotels/offices need a 12 m road | the builder session, on its own check | 18:20:36: "hotels over 80 rooms and offices over 10,000 m² need a road at least 12 m wide". |
| 6 Extra-large marked out of scope | the builder session, on its own check | 18:20:36: "Buildings of 10,000 m² or more are marked 'out of scope', but in ย.10 they're the normal case." |
| 7 Hand-worked Case B illegal | the builder session, on its own check | 18:20:36: "The hand-worked Case B in GEOMETRY.md is illegal. It allows 14,400 m² on an 8 m road." |
| 8 Class was a user input | the builder session, on its own check | 18:20:36: "Building class shouldn't be a user input." |
| 9 Parking left out | the builder session, on its own check | 18:20:36: "Parking is left out, but it's about 25% of the floor area." |
| 10 3.5 m floors too tall | the builder session, on its own check | 18:20:36: "3.5 m floors are too tall for a condo". |
| 11 Design A filled slices to FAR | the builder session, on its own check | 18:20:36: "Design A as written can fail the open-space rule." |
| 12 Height line used the fronting road | the builder session, on its own check | 18:20:36: "The height line uses the nearest road, which may be a lane behind the plot". |
| 13 Only about 11% of OSM buildings have a height | the builder session, on its own check | 18:20:36: "Only about 11% of nearby buildings in OpenStreetMap have a height or floor count". |
| 14 Live Overpass is a failure point | the builder session, on its own check | 18:20:36: "Don't depend on the live road API (Overpass) during their testing." |
| 15 Zoning map has no licence | the builder session, on its own check | 18:20:36: "The zoning map file has no licence." |
| 16 toLocal round constants (9 cm per 100 m) | TO CONFIRM | Header: "an outside AI critique of the first-draft docs, 2 Dec late". The item first appears in the owner's updated artifact (read 19:03:14). Nothing in the transcript shows who ran the critique or that the owner commissioned it. |
| 17 Notch at reflex corners | TO CONFIRM | Same source as 16. |
| 18 "2 m grid, then earcut" could not work | TO CONFIRM | Same source as 16. |
| 19 Capacity ignored coverage limits | TO CONFIRM | Same source as 16. |
| 20 Rectangle tower leaves a tapered plot | TO CONFIRM | Same source as 16. |
| 21 MR 55 cl. 33 measures the largest floor | TO CONFIRM | Header: "independent adversarial audit PDF, 3 Dec". Arrived via the artifact (19:03:14); no transcript evidence of who produced or commissioned it. |
| 22 MR 33 cl. 3 and cl. 4 are separate duties | TO CONFIRM | Same source as 21. |
| 23 MR 55 cl. 41 branches by category | TO CONFIRM | Same source as 21. |
| 24 MR 55 cl. 50 is 2 m / 3 m | TO CONFIRM | Same source as 21. |
| 25 MR 68 (2020) unread | TO CONFIRM | Same source as 21. (The builder separately flagged MR 68 as unverified at 19:08:23, after the artifact update.) |
| 26 "Every rule is a cut" framing wrong | TO CONFIRM | Same source as 21. |
| 27 MR 33 cl. 2 continuous route | TO CONFIRM | Same source as 21. |
| 28 Research overreach (Building-GAN, CoMa, Knowles) | TO CONFIRM | Same source as 21. docs-pass AI-WORKFLOW credits "Independent audit". |
| 29 Page read like a compliance tool | TO CONFIRM | Same source as 21. |
| 30 Research page led with papers | the builder session, on its own check | "Fourth review (terminal session)" = this builder. 19:09:25: "The research page doesn't cite the legal texts the tool rests on." The owner logged it as 30-33 at 19:12:42. |
| 31 Case B 9,996 m² ignored parking | the builder session, on its own check | 19:09:25: "Hand-worked Case B overstates the soi scheme." |
| 32 Road-setback text simplified | the builder session, on its own check | 19:09:25: "The explainer's road-setback text is simplified." |
| 33 Bangkok 30%-of-plot open space | the builder session, on its own check | 19:08:23: "The Bangkok ordinance's open-space rule had dropped out (residential keeps 30% of the plot open". |
| 34 Coverage figures did not reproduce | the builder session, on its own check | Builder's data subagent (Agent 8a); builder's report 19:19:10: "The research's 11.5% / 6.9% coverage figures didn't hold up when re-measured." Commit 6d6d145. |
| 35 Tile building ids are not OSM ids | the builder session, on its own check | Same report, 19:19:10: "...ids, which a naive join would have missed." Commit 6d6d145. |
| 36 Stub showed green passes for unevaluated input | me, by reading the source or testing by hand | The doc credits Amogh ("Caught by Amogh drawing a real plot"). The transcript confirms it: the owner drew plots in the browser (19:28:24 screenshots; 19:48:17 "if i draw something in 2d view..."), then raised the defect first at 19:58:16: "the skeleton showed green passes for inputs it never evaluated." The builder had called it "the stand-in engine" (19:28:49) without flagging it. |
| 37 Designs not clipped to the plot | me, by reading the source or testing by hand | Same section credit ("Skeleton review (Amogh, in the browser)"). Owner 19:58:16: "Never draw a design that isn't clipped to the plot's buildable footprint." No earlier builder mention. |
| 38 Clicking one edge picked one segment | me, by reading the source or testing by hand | Same credit. Owner 19:58:16: "Group near-collinear edges into one frontage when an edge is clicked". No earlier builder mention. |
| 39 Plot edge sent as the road centreline | the builder session, on its own check | 20:21:48: "Sends the road centreline. It was sending the plot edge". Commit a9afa2c. |
| 40 Station distance never wired | the builder session, on its own check | 20:21:48: "without it scenario 3 reads 'manual', not 'fail'." Commit a9afa2c. |
| 41 Too slow; pencil-tower B | the builder session, on its own check | 20:21:48: "about 50–200 ms per compute in Node, down from 1.2–1.6 s." Commit a9afa2c. |
| 42 Floating point at the 10,000 m² cap | the builder session, on its own check | 20:21:48: "a 0.05 m² floating-point margin under every cap." Commit a9afa2c. |
| 43 Design B picks a 35-floor office tower | the builder session, on its own check | 20:21:48: "picks a 35-floor tower with 286 m² floors." Commit a9afa2c. |
| 44 First test plot too small for the office case | the builder session, on its own check | 20:21:48: "the test plot too small for scenario 3." Commit a9afa2c. |
| 45 Engine shipped in one commit, never run red | the builder session, on its own check | The owner's 20:24:02 message assumed no engine existed yet ("Pause before writing engine code"). The builder disclosed it, 20:25:20: "I can't pause before writing the engine code, because it's already written." docs-pass AI-WORKFLOW credits Amogh: contradicted. |
| 46 4 of 7 modules could be broken undetected | the builder session, on its own check | The owner ordered the proof (20:31:09); the builder ran it and found the gaps. 20:51:17: "In 4 of the 7 ... the one-line break passed every test." One commit per module. |
| 47 Reflex-corner disc inscribed, not circumscribed | the builder session, on its own check | 20:51:17: "The new footprint test exposed a real bug from the first engine commit". Commit 054a87b. |
| 48 Fire ring crashed on a rotated real plot | the builder session, on its own check | 20:51:17: "A bug found during E: on the drawn plot, the fire-ring calculation crashed." Commit 08100a4. |
| 49 Two of the builder's own tests wrong | the builder session, on its own check | 20:39:24: "My binding assertion was wrong: 10,080 is above the 9,999 class cap". |
| 50 Cases reported unmerged while inside night-work and live | the builder session, on its own check | Surfaced while doing the owner's request (06:39:08 "Show me the diff of cases-overrun-3m against night-work"). The builder found and reported it first, 06:46:58: "The diff ... is empty, because the branch is already inside night-work ... That was my mistake." The owner then asked for the entry (06:58:00). Commit 4c51f77. The doc's "Found only when Amogh asked for the diff" is accurate about the trigger, not the finder. |

Not scored: the five "What the AI had flagged itself, before the check" bullets. They
are not misses, and they were self-flagged by the research AI in the artifact before
this session (artifact AI-MISSES "Open at the end of Wednesday", read 18:17:35).

## Counts (50 rows)

- me, by reading the source or testing by hand: 3 (36, 37, 38)
- the builder session, on its own check: 33 (1-15, 30-35, 39-50)
- the independent reviewer session: 0
- an outside review I commissioned: 0
- TO CONFIRM: 14 (16-29)

## TO CONFIRM

1. Miss 16 (toLocal constants): did you commission the outside AI critique that found it? (yes/no)
2. Miss 17 (reflex-corner notch): same critique, commissioned by you? (yes/no)
3. Miss 18 (grid then earcut): same critique, commissioned by you? (yes/no)
4. Miss 19 (capacity ignored coverage): same critique, commissioned by you? (yes/no)
5. Miss 20 (rectangle tower, tapered plot): same critique, commissioned by you? (yes/no)
6. Miss 21 (MR 55 cl. 33 largest floor): did you commission the audit PDF that found it? (yes/no)
7. Miss 22 (MR 33 cl. 3 vs cl. 4): same audit PDF, commissioned by you? (yes/no)
8. Miss 23 (MR 55 cl. 41 by category): same audit PDF, commissioned by you? (yes/no)
9. Miss 24 (MR 55 cl. 50 2 m/3 m): same audit PDF, commissioned by you? (yes/no)
10. Miss 25 (MR 68 unread): same audit PDF, commissioned by you? (yes/no)
11. Miss 26 ("every rule is a cut"): same audit PDF, commissioned by you? (yes/no)
12. Miss 27 (MR 33 cl. 2 continuous route): same audit PDF, commissioned by you? (yes/no)
13. Miss 28 (research overreach): same audit PDF, commissioned by you? (yes/no)
14. Miss 29 (read like a compliance tool): same audit PDF, commissioned by you? (yes/no)

# Bangkok Envelope Tool

A browser tool. You draw a plot on a map of Bangkok, pick the road it faces
and a building type. It shows:

1. the rules that apply, each with its source;
2. the 3D space a building may fill, which changes visibly with each rule;
3. at least two designs, each with a pass/fail checklist.

Everything updates live, sits among the real surrounding buildings, runs
smoothly on a laptop and looks ready for a client.

## Documents

| File          | What it holds                                              |
|---------------|------------------------------------------------------------|
| PIPELINE.md   | Final pipeline and the open-source resources used          |
| HLD.md        | High-level design: components, data flow, decisions        |
| LLD.md        | Low-level design: types, functions, layers, tests          |
| EDGE-CASES.md | Cases that need a test or a block message                  |
| LIFECYCLE.md  | Phases, gates and schedule for the build                   |
| PROMPTS.md    | One prompt per build session                               |
| SUBAGENTS.md  | Assignment, files owned and prompt for each of ten subagents |
| RULES.md      | Every rule as data: formula, source, confidence, open issues |
| GEOMETRY.md   | How plot + rules become the allowed space; hand-worked tests |
| DECISIONS.md  | Each call we made, the options, and why                    |
| RESEARCH.md   | Ten papers, four routes, which one we took                 |
| PLAN.md       | The 48-hour schedule                                       |
| AI-MISSES.md  | What the AI got wrong or left unverified, and who caught it |
| WRITEUP.md    | Skeleton for the Friday write-up                           |

## Pipeline

    plot + road + type
      -> rules that apply          (RULES.md)
      -> setbacks shrink footprint
      -> height line slices the top
      -> allowed space (3D solid)  (GEOMETRY.md)
      -> candidate designs
      -> checklist per design

## Suggested layout

    src/rules/      rule records (JSON) + selector by zone and building class
    src/engine/     pure functions: setbacks, envelope, designs, checks
    src/engine/__tests__/   hand-worked numbers from GEOMETRY.md
    src/map/        MapLibre map, plot drawing, road picking, OSM buildings
    src/ui/         rules panel, checklist, design cards

The engine has no map or UI imports, so it can be tested on its own.

## Status

Rules checked against the Thai text on 2 Dec (zone ย.10, MR 33, MR 55).
Design documents revised after that check. Nothing is built yet.
See AI-MISSES.md for what changed and why.
